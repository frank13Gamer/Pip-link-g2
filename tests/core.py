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
    beeper = []
    page.on("request", lambda request: beeper.append(request.url) if "/beeper/" in request.url else None)
    page.goto(url)
    page.set_default_timeout(4000)

    def select(nav, label):
        page.locator(nav).get_by_role("button", name=label, exact=True).click()

    def command(text):
        page.click("#voiceShortcut")
        page.fill("#voiceCmd", text)
        page.click("#voiceRun")

    expect(page.locator("#deviceState")).to_have_text("BROWSER ONLY")
    # Exercise the production drawing function on a real 288x144 Chromium canvas.
    import subprocess
    bundle = subprocess.check_output([
        str(DIST.parent / "node_modules/.bin/esbuild"), str(DIST.parent / "src/schematic.ts"),
        "--bundle", "--global-name=diagram", "--format=iife"
    ], text=True)
    page.add_script_tag(content=bundle)
    assert page.evaluate("""() => {
        const canvas = document.createElement('canvas')
        canvas.width=288
        canvas.height=144
        const c = canvas.getContext('2d')
        diagram.drawRoute(c, {ys:Array(16).fill(80),cursor:{x:136,y:80},arrived:false})
        const pixel = (x,y) => c.getImageData(x,y,1,1).data[3]
        return pixel(136,71) > 0 && pixel(100,80) > 0 && pixel(268,51) > 0 && !pixel(17,55) && canvas.toDataURL().startsWith('data:image/png')
    }""")
    select("#tabs", "DATA")
    select("#sections", "FIELD")
    first = page.locator("#trips li").first
    expect(first).to_contain_text("35% supply chance")
    first.get_by_text("REVIEW").click()
    expect(first).to_contain_text("Rolled Repair Kit")
    first.get_by_text("CANCEL").click()
    first.get_by_text("REVIEW").click()
    first.get_by_text("CONFIRM").click()
    expect(page.locator("#aidHistory")).to_contain_text("Found Repair Kit")
    page.reload()
    select("#tabs", "DATA")
    select("#sections", "FIELD")
    expect(page.locator("#aidHistory li")).to_have_count(1)
    page.close()
    page = browser.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: beeper.append(request.url) if "/beeper/" in request.url else None)
    page.goto(url)
    page.set_default_timeout(4000)
    expect(page.locator("#pair")).to_be_disabled()
    expect(page.locator("#voiceTalk")).to_be_disabled()
    expect(page.locator("#emptyQuests")).to_be_visible()
    page.fill("#questIn", "Prepare for the trail")
    page.check("#questMain")
    page.click("#questAdd")
    # An unrelated save should neither populate hidden panels nor contact the helper.
    expect(page.locator("#supplies li,#library button,#mailList button,#aidCategories button")).to_have_count(0)
    assert not beeper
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
    select("#sections", "OBJECTIVES")
    page.fill("#perkIn", "Walk")
    page.click("#perkAdd")
    command("Complete walk")
    select("#tabs", "STAT")
    expect(page.locator("#condition")).to_contain_text("FOCUS +5")
    expect(page.locator("#metrics")).to_contain_text("LEVEL / GAIN  1 / +0")
    expect(page.locator(".conditionPanel")).not_to_contain_text("GAME STATUS")
    portrait = page.locator("#scout")
    portrait.evaluate("img => img.decode()")
    assert portrait.evaluate("img => [img.naturalWidth, img.naturalHeight]") == [384, 384]
    assert (DIST / "condition.png").read_bytes() == (DIST.parent / "public/condition.png").read_bytes()
    for width in [320, 390, 960]:
        page.set_viewport_size({"width": width, "height": 800})
        text = page.locator("#statHP").bounding_box()
        image = page.locator("#scout").bounding_box()
        assert image["width"] == image["height"] > 0
        assert text["x"] + text["width"] <= image["x"]
        assert image["x"] + image["width"] <= page.locator("#statOpen").bounding_box()["x"] <= width
    expect(page.locator("#effects")).to_contain_text("FOCUS NOW  20 XP / 15 CAPS")
    expect(page.locator("#habitRewards li")).to_have_count(0)
    expect(page.locator("#caps")).to_have_text("30 CAPS")
    select("#tabs", "DATA")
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

    # Phone quest editor: title, task text, and due date/time are editable.
    command("Add quest Editable mission")
    select("#tabs","DATA")
    select("#sections","QUESTS")
    editable = page.locator("#questList > li").filter(has_text="Editable mission")
    editable.get_by_role("button", name="EDIT TITLE", exact=True).click()
    page.fill("#recordText","Edited mission title")
    page.click('#recordEdit [value="save"]')
    expect(page.locator("#questList")).to_contain_text("Edited mission title")
    editable = page.locator("#questList > li").filter(has_text="Edited mission title")
    task_input = editable.locator('input[placeholder="Add task"]')
    task_input.fill("Check the relay")
    task_input.press("Enter")
    editable = page.locator("#questList > li").filter(has_text="Edited mission title")
    editable.get_by_role("button", name="EDIT", exact=True).click()
    page.fill("#recordText","Inspect the relay")
    page.click('#recordEdit [value="save"]')
    expect(editable).to_contain_text("Inspect the relay")
    due_input = editable.locator('input[type="datetime-local"]')
    due_input.fill("2030-06-15T14:30")
    due_input.blur()
    expect(editable).to_contain_text("due")
    editable.get_by_role("button", name="CLEAR DATE").click()
    expect(due_input).to_have_value("")
    page.reload()
    expect(editable).to_contain_text("Inspect the relay")
    expect(due_input).to_have_value("")
    editable.locator(":scope > button[aria-label=Delete]").click()

    command("Open quests")
    expect(page.locator("#questList")).to_be_visible()
    command("Show my status")
    expect(page.locator("#condition")).to_be_visible()
    command("Add quest Check map")
    command("Add quest Check radio")
    command("How many quests do I have?")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("OPEN QUESTS: 3")
    command("Complete quest check")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("MULTIPLE")
    expect(page.locator("#questCount")).to_have_text("3 OPEN")
    command("Complete quest check map")
    expect(page.locator("#questCount")).to_have_text("2 OPEN")
    command("Reset timer")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("TIMER RESET")
    command("Delete all quests")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("BLOCKED")
    command("Delete quest Check")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("NO EXACT MATCH")
    command("Delete quest check radio")
    expect(page.locator("#questCount")).to_have_text("1 OPEN")
    for kind in ["note", "objective", "event", "list"]:
        command(f"Add {kind} Sunset")
        if kind == "list":
            command("Add item Boots to list Sunset")
            command("Delete list Sunset")
            expect(page.locator("#voiceMsgPhone")).to_contain_text("HAS ITEMS")
        command(f"Complete {kind} Sunset")
        expect(page.locator("#voiceMsgPhone")).to_contain_text("COMPLETED")
        if kind == "list":
            command("Delete item Boots")
        command(f"Delete {kind} Sunset")
        expect(page.locator("#voiceMsgPhone")).to_contain_text("DELETED")
    command("Add gear camping mat")
    command("Mark gear camping mat")
    command("Mark gear camping mat")
    expect(page.locator("#gearList .done")).to_contain_text("camping mat")
    select("#tabs","INV")
    select("#sections","GEAR")
    assert page.locator("#nextApparel").bounding_box()["y"] < page.locator("#unpackAll").bounding_box()["y"]
    page.click("#unpackAll")
    expect(page.locator("#gearList .done")).to_have_count(0)
    page.click("#nextApparel")
    expect(page.locator("#wxRefresh")).to_be_visible()
    command("Add aid stretch")
    command("Mark aid stretch")
    command("Mark aid stretch")
    expect(page.locator("#aidList")).to_contain_text("stretch · 1/1")
    command("Open holo clock")
    expect(page.locator('[data-label="UTILS"]')).to_be_visible()
    expect(page.locator("#elapsed")).to_be_visible()
    command("Open notes")
    expect(page.locator("#noteList")).to_be_attached()
    command("Walk to central station")
    assert page.get_attribute("#directions","href") is None
    expect(page.locator("[data-travel=walking]")).to_have_attribute("aria-pressed","true")
    page.click("[data-travel=driving]")
    assert page.get_attribute("#directions","href") is None
    select("#sections","MARKERS")
    expect(page.locator("#wpName")).to_be_visible()
    expect(page.locator("#destination")).to_be_hidden()
    select("#sections","NAVIGATOR")
    expect(page.locator("#destination")).to_have_value("central station")
    page.click("#favorite")
    expect(page.locator("#favorites")).to_contain_text("central station")
    command("Open map markers")
    expect(page.locator("#wpName")).to_be_visible()
    command("Use favorite central station")
    expect(page.locator("#destination")).to_have_value("central station")
    command("Show 3D map")
    expect(page.locator("#projection")).to_have_value("3d")
    expect(page.locator("#speakPlace")).to_be_disabled()
    expect(page.locator("#speed")).to_have_text("-- MPH")
    expect(page.locator("#connectRoad")).to_be_disabled()
    page.select_option("#projection","3d")
    expect(page.locator("#providerShortcut")).to_contain_text("Google Maps")
    expect(page.locator("#searchState")).to_contain_text("Google Maps")
    page.click("#returnPlace")
    expect(page.locator("#favorites")).to_be_visible()
    select("#sections","MARKERS")
    for coord in ("43.7384,7.4246","43.739,7.427"):
        page.fill("#wpName","Port")
        page.fill("#wpCoords",coord)
        page.click("#wpAdd")
    ids = set()
    for coord in ("43.7384,7.4246","43.739,7.427"):
        page.locator("#wpList li").filter(has_text=coord).get_by_text("PREVIEW").click()
        expect(page.locator("#destination")).to_have_value(coord)
        expect(page.locator("#chosen")).to_have_text("Port")
        marker_id = page.get_attribute("#chosen","data-place")
        ids.add(marker_id)
        for mode in ("walking", "driving"):
            page.click(f"[data-travel={mode}]")
            expect(page.locator("#chosen")).to_have_attribute("data-place", marker_id)
            expect(page.locator("#returnPlace")).to_be_visible()
            expect(page.locator("#directions")).to_be_visible()
            link = page.get_attribute("#directions","href")
            assert "destination=" + coord.replace(",", "%2C") in link
            assert "travelmode=" + mode in link
            expect(page.locator("#turn")).to_have_text("Port")
            expect(page.locator("#searchState")).to_be_empty()
            expect(page.locator("#startRoute")).to_be_disabled()
        expect(page.locator("#routeRadio")).to_be_hidden()
        page.click("#returnPlace")
        expect(page.locator("#wpList")).to_be_visible()
    assert len(ids)==2
    select("#sections","NAVIGATOR")
    page.click("#providerShortcut")
    expect(page.locator('#provider,#atlas,#boxToken')).to_have_count(0)
    page.click('#toNavigator')
    page.fill("#destination","Union Station")
    expect(page.locator("#turn")).not_to_contain_text("Port")
    expect(page.locator("#directions")).to_be_hidden()
    assert page.get_attribute("#directions","href") is None
    expect(page.locator("#matches li")).to_have_count(0)
    expect(page.locator('#searchState')).to_contain_text('Google Maps')
    page.reload()
    select("#tabs","MAP")
    expect(page.locator("#projection")).to_have_value("3d")
    expect(page.locator("#favorites")).to_contain_text("central station")
    expect(page.locator("#road")).to_be_hidden()
    expect(page.locator("#roadScale")).to_be_hidden()
    expect(page.locator("#routeRadio")).to_be_hidden()
    page.click("#mapSetup")
    expect(page.locator("#mapsKey")).to_be_visible()
    expect(page.locator("#integrationList")).to_contain_text("Beeper")
    page.click("#checkHelper")
    expect(page.locator("#helperTest")).to_contain_text("Pair in Even")
    command("Complete quest")
    expect(page.locator("#voiceMsgPhone")).to_contain_text("INCOMPLETE")
    expect(page.locator("#transcript")).to_contain_text("Complete quest")

    page.click("#caps")
    expect(page.locator("#balance")).to_contain_text("120 CAPS")
    def inspect(name):
        page.locator("#supplies li").filter(has_text=name).get_by_text("INFO").click()

    select("#tabs","DATA")
    select("#sections","FIELD")
    expect(page.locator("#fieldStatus")).to_contain_text("HP 100/100")
    page.locator("#trips li").filter(has_text="Explore the ruins").get_by_text("REVIEW").click()
    select("#trips","CONFIRM")
    expect(page.locator("#fieldStatus")).to_contain_text("HP 80/100 · RAD 30/100")
    page.reload()
    select("#tabs","STAT")
    expect(page.locator("#statHP")).to_have_text("80/100")
    expect(page.locator("#statRAD")).to_have_text("30/100")
    expect(page.locator("#statG2")).to_have_text("--")
    page.click("#caps")
    inspect("Buffout")
    # Exhaust actual Chromium origin storage, then retry after freeing it.
    def fill_storage():
        page.evaluate("""() => {
          for(let n=2**20;n>=1;n>>=1) {
            try {while(true) localStorage.setItem('fill'+localStorage.length,'a'.repeat(n))}
            catch(e) {if(e.name!=='QuotaExceededError') throw e}
          }
        }""")
    fill_storage()
    select("#supplies", "CONFIRM BUY")
    expect(page.locator("#receipt")).to_contain_text("SAVE FAILED")
    expect(page.locator("#caps")).to_have_text("120 CAPS")
    page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fill')).forEach(k=>localStorage.removeItem(k))")
    inspect("Buffout")
    page.get_by_role("button",name="CONFIRM BUY").evaluate("b=>{b.click();b.click()}")
    expect(page.locator("#caps")).to_have_text("20 CAPS")
    page.reload()
    page.click("#caps")
    select("#shelves","LEDGER")
    expect(page.locator("#supplies")).to_contain_text("Buffout −100 → 20")
    select("#shelves","PACK")
    inspect("Buffout")
    fill_storage()
    select("#supplies","CONFIRM USE")
    expect(page.locator("#receipt")).to_contain_text("SAVE FAILED")
    expect(page.locator("#boosts")).not_to_contain_text("+2 STR")
    page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fill')).forEach(k=>localStorage.removeItem(k))")
    select("#tabs","INV")
    select("#sections","AID")
    select("#aidCategories","SURVIVAL TRACKERS")
    counters = page.locator("#aidList").text_content()
    select("#aidCategories","CHEMS")
    select("#aidOwned","REVIEW")
    page.locator("#aidOwned").get_by_text("CONFIRM USE").evaluate("b=>{b.click();b.click()}")
    expect(page.locator("#aidStatus")).to_contain_text("+2 STR")
    expect(page.locator("#aidHistory li").filter(has_text="Used Buffout")).to_have_count(1)
    assert page.locator("#aidList").text_content() == counters
    page.click("#caps")
    expect(page.locator("#boosts")).to_contain_text("+2 STR")
    select("#shelves","EXCHANGE")
    expect(page.locator("#supplies li")).to_have_count(6)
    page.reload()
    page.click("#caps")
    expect(page.locator("#boosts")).to_contain_text("+2 STR")
    select("#shelves","PACK")
    expect(page.locator("#supplies")).to_contain_text("Pack empty")
    select("#shelves","QUARTERMASTER")

    for width in [320, 390, 960]:
        page.set_viewport_size({"width": width, "height": 800})
        for tab in page.locator("#tabs button").all():
            tab.click()
            for section in page.locator("#sections button").all():
                section.click()
                assert page.evaluate("document.documentElement.scrollWidth") <= width, section.inner_text()
            assert page.evaluate("document.documentElement.scrollWidth") <= width, tab.inner_text()
    select("#tabs","MSG")
    expect(page.locator("#mailNote")).to_contain_text("Open in Even")
    expect(page.locator("#mailCompose")).to_be_hidden()
    select("#mailList","OPEN INBOX")
    expect(page.locator("#mailList")).to_contain_text("REFRESH INBOX")
    select("#tabs","DATA")
    expect(page.locator("#mailList")).to_be_empty()
    select("#tabs","MSG")
    expect(page.locator("#mailList")).to_have_text("OPEN INBOX")
    assert not beeper
    page.click("#mailPage summary")
    page.select_option("#privacy","OFF")
    page.fill("#quickText","Thanks!\nOn my way")
    page.click("#saveMail")
    page.reload()
    select("#tabs","MSG")
    expect(page.locator("#privacy")).to_have_value("OFF")
    expect(page.locator("#quickText")).to_have_value("Thanks!\nOn my way")
    expect(page.locator("#mailReview")).to_be_empty()
    select("#tabs","SYSTEM")
    select("#sections","POWER MANAGEMENT")
    expect(page.locator("#powerProfile")).to_have_value("STANDARD")
    for value in ["POWER SAVER","MAX PERFORMANCE","STANDARD"]:
        page.select_option("#powerProfile",value)
        page.reload()
        select("#tabs","SYSTEM")
        select("#sections","POWER MANAGEMENT")
        expect(page.locator("#powerProfile")).to_have_value(value)
    expect(page.locator("#overseer")).to_have_count(0)
    expect(page.locator("#viewfinder,#cameraMode,#utilPerm,#terrain")).to_have_count(0)
    select("#sections","API MANAGER")
    for provider in ("maps", "openai", "groq"):
        for field in ("Key", "Save", "Remove"):
            expect(page.locator("#"+provider+field)).to_be_disabled()
    expect(page.locator("[data-camera=open]")).to_be_disabled()
    for action in ("photo", "video", "stop", "flip"):
        expect(page.locator(f"#cameraControls [data-camera={action}]")).to_be_disabled()
        expect(page.locator(f"[data-camera={action}]")).to_have_count(1)
    page.click("#caps")
    select("#shelves","QUARTERMASTER")
    for title in ["Survey ridge", "Visit tower", "Return home", "Write report"]:
        select("#tabs","DATA")
        select("#sections","QUESTS")
        page.fill("#questIn",title)
        page.check("#questMain")
        page.click("#questAdd")
        command("Complete " + title)
    page.click("#caps")
    outfits = ["NCR Ranger","Power Armor","NCR Grunt","Regulator"]
    for suit in outfits:
        inspect(suit)
        select("#supplies","CONFIRM BUY")
    expect(page.locator("#caps")).to_have_text("20 CAPS")
    select("#tabs","STAT")
    select("#sections","STATUS")
    frames=set()
    for suit in outfits:
        select("#wardrobe",suit)
        page.wait_for_function("document.querySelector('#suit').dataset.loaded===document.querySelector('#suit').dataset.outfit")
        frames.add(page.locator("#suit").evaluate("c=>c.toDataURL()"))
    assert len(frames)==4
    page.reload()
    select("#tabs","STAT")
    expect(page.locator("#wardrobe [aria-pressed=true]")).to_have_text("Regulator")
    # Restore a saved injury over an equipped outfit and recover without spending Caps.
    page.evaluate("""() => {
      const data=JSON.parse(localStorage.getItem('piplink.browser.v1'))
      data.economy.condition.injury='Both legs'
      data.recentPlaces=['43.739,7.427']
      localStorage.setItem('piplink.browser.v1',JSON.stringify(data))
    }""")
    page.reload()
    select("#tabs","STAT")
    expect(page.locator("#suit")).to_have_attribute("data-loaded","Both legs")
    select("#tabs","DATA")
    select("#sections","FIELD")
    expect(page.locator("#questHazards")).not_to_be_checked()
    page.check("#questHazards")
    page.locator("#trips li").filter(has_text="Safe rest").get_by_text("REVIEW").click()
    select("#trips","CONFIRM")
    expect(page.locator("#suit")).to_have_attribute("data-loaded","post")
    page.reload()
    expect(page.locator("#questHazards")).to_be_checked()
    expect(page.locator("#suit")).to_have_attribute("data-loaded","post")
    select("#tabs","MAP")
    page.locator("#recentPlaces").get_by_text("USE").click()
    expect(page.locator("#destination")).to_have_value("43.739,7.427")
    expect(page.locator("#returnPlace")).to_contain_text("RECENT")
    expect(page.locator("#routeRadio")).to_be_hidden()
    select("#tabs","STAT")
    select("#wardrobe","Standard")
    expect(page.locator("#suit")).to_have_attribute("data-outfit","")
    # Verify migrations and that unreadable saves stay byte-for-byte intact.
    page.evaluate("""() => {
      const data=JSON.parse(localStorage.getItem('piplink.browser.v1'))
      delete data.economy
      localStorage.setItem('piplink.browser.v1',JSON.stringify(data))
    }""")
    page.reload()
    expect(page.locator("#caps")).to_have_text("20 CAPS")
    select("#tabs","STAT")
    expect(page.locator("#catalog")).to_contain_text("ACTIVE")
    # Upgrade both populated and deliberately empty pre-DATA records twice.
    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('piplink.browser.v1'))")

    for populated in [False, True]:
        old = saved()
        old.pop("recordsVersion")
        old.pop("aidVersion")
        old["lists"] = []
        old["notes"] = []
        if populated:
            old["lists"] = [{"id": 801, "name": "Supplies", "items": [
                {"id": 802+i, "text": name, "state": state}
                for i, (name,state) in enumerate(zip(["Tent","Oats","Soap"],["missing","bought","open"]))]}]
            old["notes"] = [{"id":810,"text":"Ready","done":True},{"id":811,"text":"Pack","done":False}]
        old["nextId"] = 900
        page.evaluate("s=>localStorage.setItem('piplink.browser.v1',JSON.stringify(s))",old)
        for _ in range(2):
            page.reload()
            expect(page.locator("#caps")).to_have_text("20 CAPS")
            assert saved()["recordsVersion"] == 1
            assert saved()["aidVersion"] == 1
            for key in ["lists","notes","nextId","aid"]:
                assert saved()[key] == old[key]

    command("Open list")
    expect(page.locator('#sections')).to_have_attribute('data-tab','DATA')
    page.locator("#shopLists li").first.get_by_text("EDIT").click()
    page.fill("#recordText","Blue tent")
    select("#recordEdit","SAVE")
    command("Open notes")
    page.locator("#noteList li").first.get_by_text("EDIT").click()
    page.fill("#recordText","Pack tonight")
    select("#recordEdit","SAVE")
    page.reload()
    expect(page.locator("#caps")).to_have_text("20 CAPS")
    assert saved()["lists"][0]["items"][0] == {"id":802,"text":"Blue tent","state":"missing"}
    assert saved()["notes"][1]["text"] == "Pack tonight"
    page.fill("#questIn","Fund library")
    page.check("#questMain")
    page.click("#questAdd")
    command("Complete Fund library")
    before = saved()["caps"]
    select("#tabs","INV")
    expect(page.locator("#sections")).not_to_contain_text("LISTS")
    expect(page.locator("#sections")).not_to_contain_text("NOTES")
    select("#sections","HOLO")
    page.locator('#library [data-icon=N]').click()
    select("#library","QUARTERMASTER")
    select("#supplies","CONFIRM BUY")
    expect(page.locator("#caps")).to_have_text(f"{before-25} CAPS")
    page.reload()
    select("#tabs","INV")
    select("#sections","HOLO")
    page.locator('#library [data-icon=N]').click()
    expect(page.locator("#library")).to_contain_text("Embassy Report")
    select("#library","LIBRARY")
    page.locator('#library [data-icon=S]').click()
    page.locator("#library button").filter(has_text="LOCAL").click()
    select("#library","SWEEP DUDS")
    for _ in range(4):
        page.locator("#library button").last.click()
        if saved()["economy"]["rounds"]:
            break
    expect(page.locator("#library")).to_contain_text("SAVED")
    assert saved()["caps"] == before-25
    page.reload()
    expect(page.locator("#caps")).to_have_text(f"{before-25} CAPS")
    assert saved()["economy"]["scores"]["LOCAL"]["played"] == 1
    page.evaluate("localStorage.setItem('piplink.browser.v1','{bad')")
    page.reload()
    page.fill("#questIn","Must not overwrite")
    page.click("#questAdd")
    assert page.evaluate("localStorage.getItem('piplink.browser.v1')") == "{bad"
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
