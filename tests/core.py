"""Exercise the actual browser editor, without a native bridge or network fixtures."""
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"


def run(browser, url):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.set_default_timeout(4000)

    def select(nav, label):
        page.locator(nav).get_by_role("button", name=label, exact=True).click()

    def command(text):
        page.click("#voiceShortcut")
        page.fill("#voiceCmd", text)
        page.click("#voiceRun")

    expect(page.locator("#deviceState")).to_have_text("BROWSER ONLY")
    expect(page.locator("#pair")).to_be_disabled()
    expect(page.locator("#voiceTalk")).to_be_disabled()
    expect(page.locator("#emptyQuests")).to_be_visible()
    page.fill("#questIn", "Prepare for the trail")
    page.check("#questMain")
    page.click("#questAdd")
    for name in ["Pack lunch", "Fill water bottle", "Check the route"]:
        page.fill(".sub-tasks input", name)
        page.press(".sub-tasks input", "Enter")
        expect(page.locator(".sub-tasks")).to_contain_text(name)
        expect(page.locator(".sub-tasks input")).to_have_value("")
    page.locator(".sub-tasks button").first.click()
    expect(page.locator("#questList")).to_contain_text("33%")
    page.reload()
    expect(page.locator("#questList")).to_contain_text("33%")
    command("Complete fill water bottle")
    command("Complete check the route")
    expect(page.locator("#caps")).to_have_text("25 CAPS")
    select("#tabs", "DATA")
    select("#sections", "PERKS")
    page.fill("#perkIn", "Walk")
    page.click("#perkAdd")
    command("Complete walk")
    select("#tabs", "STAT")
    expect(page.locator("#condition")).to_contain_text("FOCUS +5")
    expect(page.locator("#metrics")).to_contain_text("LEVEL / GAIN  1 / +0")
    expect(page.locator(".conditionPanel")).not_to_contain_text("GAME STATUS")
    portrait = page.locator("#scout")
    portrait.evaluate("img => img.decode()")
    assert portrait.evaluate("img => [img.naturalWidth, img.naturalHeight]") == [2048, 2048]
    assert (DIST / "condition.png").read_bytes() == (DIST.parent / "public/condition.png").read_bytes()
    for width in [320, 390, 960]:
        page.set_viewport_size({"width": width, "height": 800})
        text = page.locator("#condition").bounding_box()
        image = page.locator("#scout").bounding_box()
        assert image["width"] == image["height"] > 0
        assert text["x"] + text["width"] <= image["x"]
        assert image["x"] + image["width"] <= width
    expect(page.locator("#effects")).to_contain_text("FOCUS NOW  20 XP / 15 CAPS")
    expect(page.locator("#habitRewards li")).to_have_count(0)
    expect(page.locator("#caps")).to_have_text("30 CAPS")
    select("#tabs", "INV")
    select("#sections", "LISTS")
    page.fill("#shopLists input", "Oats")
    page.press("#shopLists input", "Enter")
    expect(page.locator("#shopLists")).to_contain_text("Oats")
    command("Bought oats")
    expect(page.locator("#shopLists")).to_contain_text("BOUGHT")

    for title in ["Fill flask", "Charge light", "Pack tent"]:
        select("#tabs", "DATA")
        select("#sections", "QUESTS")
        page.fill("#questIn", title)
        page.check("#questMain")
        page.click("#questAdd")
        command("Complete " + title)
    select("#tabs", "STAT")
    expect(page.locator("#level")).to_have_text("LVL 2")
    page.locator("#catalog button").first.click()
    page.reload()
    select("#tabs", "STAT")
    expect(page.locator("#catalog")).to_contain_text("ACTIVE")
    command("Add quest clean boots")
    command("Complete clean boots")
    expect(page.locator("#xpText")).to_have_text("20/100")
    select("#tabs", "DATA")
    page.locator("#questList > li").filter(has_text="Clean boots").get_by_text("UNDO").click()
    expect(page.locator("#xpText")).to_have_text("5/100")

    command("Open quests")
    expect(page.locator("#questList")).to_be_visible()
    command("Show my status")
    expect(page.locator("#condition")).to_be_visible()
    command("Add quest Check map")
    command("Add quest Check radio")
    command("How many quests do I have?")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("OPEN QUESTS: 3")
    command("Complete quest check")
    expect(page.locator("#confirmVoice")).to_contain_text("Confirm on phone")
    expect(page.locator("#questCount")).to_have_text("3 OPEN")
    page.locator("#confirmVoice").get_by_text("QUEST · Check map").click()
    expect(page.locator("#questCount")).to_have_text("2 OPEN")
    command("Reset timer")
    page.locator("#confirmVoice").get_by_text("CANCEL").click()
    command("Complete quest")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("INCOMPLETE")
    expect(page.locator("#transcript")).to_contain_text("Complete quest")

    for width in [320, 390, 960]:
        page.set_viewport_size({"width": width, "height": 800})
        for tab in page.locator("#tabs button").all():
            tab.click()
            for section in page.locator("#sections button").all():
                section.click()
                assert page.evaluate("document.documentElement.scrollWidth") <= width, section.inner_text()
            assert page.evaluate("document.documentElement.scrollWidth") <= width, tab.inner_text()
    assert not errors, errors
    print("Browser storage, tasks, lists, command entry, progression and layouts passed")


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=str(DIST))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            run(playwright.chromium.launch(executable_path=shutil.which("chromium")),
                f"http://127.0.0.1:{server.server_port}/")
        finally:
            server.shutdown()
