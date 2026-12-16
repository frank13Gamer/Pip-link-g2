"""Opt-in integration check. Requires a Monaco GeoJSON extract and real local OSRM servers."""
import shutil
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


def run(browser, url, extract):
    page = browser.new_page(viewport={"width": 390, "height": 890})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.set_default_timeout(6000)

    def button(name):
        page.get_by_role("button", name=name, exact=True).click()

    button("SYSTEM")
    button("MAPS")
    expect(page.locator("#provider")).to_have_value("mapbox")
    expect(page.locator("#osmConfig")).to_be_hidden()
    requests = []
    page.on("request", lambda r: requests.append(r.url) if "/route/v1/" in r.url else None)
    button("OPEN NAVIGATOR")
    expect(page.locator("#mapMode")).to_be_hidden()
    expect(page.locator("#sourceLimit")).to_contain_text("phone only")
    page.fill("#manualOrigin", "43.7384,7.4246")
    page.fill("#destination", "43.739,7.427")
    button("PREVIEW")
    expect(page.locator("#routeStatus")).to_contain_text("token")
    assert not requests
    page.click("#providerShortcut")
    page.check("#useAtlas")
    page.set_input_files("#atlas", extract)
    expect(page.locator("#atlasProof")).to_be_visible()
    assert page.locator("#atlasSample").evaluate("""c=>{
        const p=c.getContext('2d').getImageData(0,0,288,115).data
        return c.toDataURL().startsWith('data:image/png') && p.some((v,i)=> i%4===3 && v>0)
    }""")
    assert not requests
    page.select_option("#provider", "osm")
    page.set_input_files("#atlas", extract)
    expect(page.locator("#atlasState")).to_contain_text("local roads loaded")
    button("OPEN NAVIGATOR")
    page.fill("#manualOrigin", "43.7384,7.4246")
    page.fill("#destination", "43.739,7.427")
    page.click("#favorite")
    with page.expect_response(lambda r: ":5000/route/" in r.url) as car:
        page.locator("#favorites button").first.click()
    assert car.value.ok
    expect(page.locator("#routeStatus")).to_contain_text("PREVIEW")
    expect(page.locator("#localRoad")).to_be_visible()
    # Check the selected OSM view itself, excluding the attribution bar.
    canvas = page.locator("#localRoad")
    page.wait_for_function("""() => {
        const c = document.querySelector('#localRoad')
        const px = c.getContext('2d').getImageData(0,0,c.width,c.height-32).data
        const colors = new Set()
        for(let i=0;i<px.length;i+=4) if(px[i+3]>200) colors.add(px[i])
        return colors.has(255) && (colors.has(102)||colors.has(153))
    }""", timeout=5000)
    image = canvas.evaluate("c=>c.toDataURL()")
    page.click("#highways")
    page.wait_for_function("img => document.querySelector('#localRoad').toDataURL() !== img", arg=image, timeout=5000)
    page.click("#cityRoads")
    expect(page.locator("#speed")).to_have_text("-- MPH")
    expect(page.locator("#startRoute")).to_be_disabled()
    assert len(car.value.json()["routes"]) > 1
    page.locator("#alternatives button").last.click()
    expect(page.locator("#alternatives button").last).to_have_attribute("aria-pressed", "true")
    page.click("[data-travel=walking]")
    with page.expect_response(lambda r: ":5001/route/" in r.url) as foot:
        button("PREVIEW")
    assert foot.value.ok
    expect(page.locator("#routeStatus")).to_contain_text("PREVIEW")
    assert car.value.json()["routes"][0]["distance"] != foot.value.json()["routes"][0]["distance"]
    expect(page.locator("#routeRadio")).to_be_hidden()
    button("STOP")
    page.click("#providerShortcut")
    page.select_option("#provider", "google")
    button("OPEN NAVIGATOR")
    expect(page.locator("#localRoad")).to_be_hidden()
    expect(page.locator("#alternatives button")).to_have_count(0)
    if "--overpass" in sys.argv:
        online = browser.new_page(viewport={"width": 390, "height": 890})
        online.set_default_timeout(10000)
        fetches = []
        online.on("request", lambda r: fetches.append(r.url) if "/api/interpreter" in r.url else None)
        online.on("pageerror", lambda e: errors.append(str(e)))
        online.goto(url)
        online.click("#tabs button:text-is('SYSTEM')")
        online.click("#sections button:text-is('MAPS')")
        online.select_option("#provider", "osm")
        expect(online.locator("#roadSource")).to_have_value("auto")
        online.select_option("#roadHost", "http://127.0.0.1:5002")
        assert not fetches
        online.check("#roadConsent")
        online.click("#toNavigator")
        online.fill("#manualOrigin", "43.7384,7.4246")
        online.fill("#destination", "43.739,7.427")
        online.click("#routePreview")
        expect(online.locator("#nearbyState")).to_contain_text("LIVE", timeout=25000)
        expect(online.locator("#localRoad")).to_be_visible()
        online.click("#highways")
        online.click("#cityRoads")
        online.click("#providerShortcut")
        expect(online.locator("#atlasState")).to_contain_text("nearby roads")
        assert online.locator("#atlasSample").evaluate("""c=>{
            const p=c.getContext('2d').getImageData(0,0,288,115).data
            return c.width===288 && c.height===144 && c.toDataURL().startsWith('data:image/png')
                && p.some((v,i)=>i%4===0 && (v===102 || v===153))
        }""")
        online.click("#clearRoads")
        expect(online.locator("#atlasProof")).to_be_hidden()
        expect(online.locator("#roadConsent")).not_to_be_checked()
        assert fetches == ["http://127.0.0.1:5002/api/interpreter"]
        online.close()
        print("Real local Overpass, cached zoom, attributed G2-format PNG and unload passed")
    assert not errors, errors
    print("Monaco OSRM car and foot previews, alternatives and provider isolation passed")


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            run(playwright.chromium.launch(executable_path=shutil.which("chromium")),
                f"http://127.0.0.1:{server.server_port}/", sys.argv[1])
        finally:
            server.shutdown()
