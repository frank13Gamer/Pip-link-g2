"""Run after npm run build. Uses the bundled SDK with a simulated Even host."""
import io
import shutil
import wave
from email import policy
from email.parser import BytesParser
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
HOST = """
window.calls = []
window.allowMic = true
window.flutter_inappwebview = {
  async callHandler(_, raw) {
    const {method, data} = JSON.parse(raw)
    if (method === 'audioControl') {
      calls.push(data)
      return !data.isOpen || allowMic
    }
    if (method === 'rebuildPageContainer') window.booted = true
    return 0
  }
}
window.emit = (type, jsonData) => window._listenEvenAppMessage({
  type: 'listen_even_app_data', method: 'evenHubEvent', data: {type, jsonData}
})
window.speak = (source, audioPcm) => emit('audioEvent', {source, audioPcm})
"""


def run(browser):
    page = browser.new_page()
    errors, uploads = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(HOST)
    page.route_web_socket("**/*", lambda socket: None)

    def respond(route):
        request = route.request
        url = urlparse(request.url)
        if url.hostname == "localhost":
            path = DIST / (url.path.lstrip("/") or "index.html")
            if path.is_file():
                return route.fulfill(path=path)
            return route.fulfill(status=404)
        if url.hostname not in ("api.openai.com", "api.groq.com"):
            return route.abort()
        header = "Content-Type: " + request.headers["content-type"] + "\r\n\r\n"
        message = BytesParser(policy=policy.default).parsebytes(header.encode() + request.post_data_buffer)
        fields = {part.get_param("name", header="content-disposition"): part.get_payload(decode=True)
                  for part in message.iter_parts()}
        with wave.open(io.BytesIO(fields["file"])) as wav:
            assert wav.getnchannels() == 1 and wav.getsampwidth() == 2
            pcm = wav.readframes(wav.getnframes())
            assert pcm == samples
            uploads.append((request.url, request.headers["authorization"], fields["model"], wav.getframerate()))
        route.fulfill(status=status, json={"text": transcript})

    page.route("**/*", respond)
    page.goto("http://localhost/")
    page.wait_for_function("() => !!window.booted", timeout=10000)
    page.fill("#questIn", "Laundry")
    page.click("#questAdd")
    page.get_by_role("button", name="OBJECTIVES", exact=True).click()
    page.fill("#perkIn", "Stretch")
    page.click("#perkAdd")
    page.click("#voiceShortcut")
    message = page.locator("#voiceMsgPhone")
    page.check("#cloudOptIn")
    page.click("#voiceSave")
    listen = page.locator("#voiceTalk")
    listen.click()
    expect(message).to_contain_text("ADD A SPEECH KEY")
    assert page.evaluate("calls.length") == 0
    page.click("#voiceSetup")
    page.fill("#openaiKey", "test-openai")
    page.click("#openaiSave")
    page.click("#voiceShortcut")
    samples = b"\x00\x04" * 3200
    status, transcript = 200, "Add a quest finish the report."
    page.evaluate("emit('menuItemClickEvent', {itemID: 6})")
    expect(message).to_contain_text("LISTENING")
    page.evaluate("pcm => speak('glasses', pcm)", list(samples))
    expect(message).to_contain_text("QUEST ADDED")
    expect(page.locator("#questList")).to_contain_text("Finish the report")
    assert uploads == [("https://api.openai.com/v1/audio/transcriptions", "Bearer test-openai", b"whisper-1", 16000)]
    assert page.evaluate("calls.map(c => c.isOpen)") == [True, False]

    page.select_option("#voiceProv", "groq")
    page.select_option("#voiceSrc", "phone")
    page.fill("#voiceRate", "24000")
    page.click("#voiceSave")
    listen.click()
    expect(message).to_contain_text("ADD A SPEECH KEY")
    page.click("#voiceSetup")
    page.fill("#groqKey", "test-groq")
    page.click("#groqSave")
    page.click("#voiceShortcut")
    page.evaluate("allowMic = false")
    listen.click()
    expect(message).to_contain_text("MICROPHONE UNAVAILABLE")
    page.evaluate("allowMic = true")
    listen.click()
    expect(message).to_contain_text("NO MIC AUDIO", timeout=12000)
    assert len(uploads) == 1

    for status, expected in [(401, "CHECK PROVIDER"), (200, "TIMER START 10 MIN")]:
        transcript = "Start a timer for ten minutes."
        listen.click()
        expect(message).to_contain_text("LISTENING")
        page.evaluate("pcm => speak('phone', pcm)", list(samples))
        expect(message).to_contain_text(expected)
        assert uploads[-1] == ("https://api.groq.com/openai/v1/audio/transcriptions",
                               "Bearer test-groq", b"whisper-large-v3-turbo", 24000)
    assert page.evaluate("calls.at(-2).source") == "phone"
    assert len(uploads) == 3
    page.evaluate("""() => { window.SpeechRecognition = class {
      start() { setTimeout(() => this.onresult({results: [[{transcript: 'Complete laundry.'}]]}), 10) }
    } }""")
    page.locator("summary").filter(has_text="Optional WebView speech").click()
    page.click("#voiceWeb")
    expect(message).to_contain_text("QUEST DONE: LAUNDRY")
    expect(listen).to_be_enabled()
    page.fill("#voiceCmd", "Complete stretch")
    page.click("#voiceRun")
    expect(message).to_contain_text("OBJECTIVE DONE: STRETCH")
    assert len(uploads) == 3
    assert not errors, errors
    print("Voice smoke test passed")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        run(playwright.chromium.launch(executable_path=shutil.which("chromium")))
