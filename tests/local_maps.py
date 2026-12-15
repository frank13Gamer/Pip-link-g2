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
    page.set_input_files("#atlas", extract)
    expect(page.locator("#atlasState")).to_contain_text("local roads loaded")
    button("OPEN NAVIGATOR")
    page.fill("#manualOrigin","43.7384,7.4246")
    page.fill("#destination","Monaco")
    button("PREVIEW G2 ROUTE")
    expect(page.locator("#plotStatus")).to_contain_text("marker or coordinates")
    page.fill("#destination","43.739,7.427")
    with page.expect_response(lambda r: ":5000/route/" in r.url) as local:
        button("PREVIEW G2 ROUTE")
    assert local.value.ok
    expect(page.locator("#plotPreview")).to_be_visible()
    expect(page.locator("#providerShortcut")).to_contain_text("Mapbox")
    # Inspect the actual local canvas, excluding the attribution bar.
    canvas = page.locator("#plotPreview")
    assert canvas.evaluate("""c=>{
        const px=c.getContext('2d').getImageData(0,0,288,120).data
        const colors = new Set()
        for(let i=0;i<px.length;i+=4) if(px[i+3]>200) colors.add(px[i])
        return colors.has(255) && (colors.has(102)||colors.has(153))
    }""")
    image = canvas.evaluate("c=>c.toDataURL()")
    page.click("#highways")
    assert image != canvas.evaluate("c=>c.toDataURL()")
    page.click("#cityRoads")
    page.click("#providerShortcut")
    page.select_option("#provider", "osm")
    expect(canvas).to_be_hidden()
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
