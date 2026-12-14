# Phone companion interfaces

The web app runs in the Even app. All loopback addresses refer to that phone. The manifest lists the endpoints, but a particular WebView may block cleartext HTTP, WebSockets, CORS preflight or private network access. Test inside the installed package. A successful desktop simulation proves only the client logic.

## ROB-CO Link media bridge

RADIO is off by default. Pair the current 12-character ROB-CO Link code in **INV → UTILS**, enable its Android Notification access, and start its foreground service. Pip-Link connects to `ws://127.0.0.1:8082/` offering `robco.<pairing-code>` and `robco.v1`. The server checks the code and selects `robco.v1`. The service binds only to `127.0.0.1` and rejects missing or incorrect pairing codes. Stop the service to close the media socket.

The companion selects an active playing Android media session first, otherwise the first active session. It registers callbacks for metadata and playback state, unregisters them when sessions disappear, and clears state when listener access disconnects. Android notification access is broad; the app uses it to query active media sessions and, with separate opt-in, read Google Maps navigation text and does not forward unrelated notifications or artwork. Media access is owner-authorized in Android settings.

Commands are UTF-8 JSON text: `{ "type": "ui_visible" }`, `{ "type": "ui_hidden" }`, `{ "type": "play_pause" }`, `{ "type": "next" }`, `{ "type": "prev" }`, `{ "type": "seek", "seconds": 10 }`, and `{ "type": "volume", "delta": -1 }`. Seek requests are bounded to ±300 seconds. A media action is dispatched only if supported by the active controller. Volume adjusts the music stream by one step.

Snapshots identify the source as `app: "robco-link", version: 1` and include `title`, `artist`, `isPlaying`, `position` and `duration` (milliseconds), plus optional `speed` (playback rate), `volume` and `sourceApp`. Version 3.7 also sends an optional `sourceLabel` for the current Android session when available. Known player and browser packages take precedence. Do not treat a successful WebSocket connection as confirmation that a player is active or a command succeeded; check later snapshots.

The media listener follows active session changes while the bridge runs. The phone and glasses advance progress using the reported playback rate. An unsupported control produces an error frame and leaves the connection open. FORGET closes the media connection and disables RADIO.

## ROB-CO Link utilities (protocol v2)

The [Android helper](../android-torchbridge/README.md) binds to `http://127.0.0.1:8081`. Start it explicitly and pair with the 12-character code. Each request except OPTIONS carries the code in the `X-Pip-Key` header. The code is stored in the helper’s private preferences and the Even bridge save. FORGET removes only the Even copy. Stop the helper to end access. Clearing helper app data resets the code.

| Request | Expected result |
| --- | --- |
| GET /status | JSON with `app` equal to `robco-link` (legacy `torchbridge` is accepted for utilities), `version` equal to 2, and boolean `torch` and `on` fields. |
| POST /torch?on=1 or POST /torch?on=0 | Same status after requesting an explicit LED state. |
| POST /ring | `{"ring":true}` when alarm playback was requested. The optional loud mode temporarily requests maximum alarm volume and DND suspension where permitted. |
| POST /heading | Optional `heading` in magnetic degrees from the phone rotation vector. Sampling stops after four seconds without requests. |
| POST /navigate | A paired request with URL-encoded JSON in `X-Pip-Route` supplies destination and mode. A user-tapped Android notification targets Google Maps when installed and otherwise opens the directions URL via Android. |
| POST /preview | Adds precise lat/lng to the same header. With a session key, the companion requests Google Routes over HTTPS. Returns route and step polylines, instructions, distances, durations and warnings or a status message. No automatic route polling. |
| POST /map | Same as /heading plus optional `directions` from ongoing Google Maps navigation with explicit sharing enabled. |
| POST /capture | Paired binary upload from the visible Even viewfinder. Accepts JPEG, MP4 or WebM with a known length up to 32 MiB. The helper checks file signatures, chooses a local name and acknowledges after writing. |
| POST /camera/open, /camera/photo, /camera/video, /camera/stop, /camera/flip | Returns a status `message`. The visible Android camera owns capture. Version 3.6 supports switching lenses while idle. Media stays on the phone. |
| POST /speech | Start one on-device recognition request. Returns a session UUID in `session` or an error. |
| GET /speech/{uuid} | Poll for `ready` until the final `text` and `uncertain` flag or an `error` arrives. |

The uncertain flag describes transcript confidence. Routine grammar matches can proceed, while risky actions and ambiguous edits remain guarded. Both speech routes require pairing. Enable offline voice in the foreground first. Android 12+ must provide an on-device recognizer. Recognition times out after 12 seconds. The helper discards the result after delivery or five seconds. No audio crosses this interface. The phone editor shows the transcript and saves the effects of accepted commands, such as new quest names. Older v2 helpers support the utilities but lack speech.

A non-success response, invalid code, or timeout indicates an unavailable operation. The helper uses local HTTP and allows cross-origin requests. The code deters accidental access but cannot authenticate the server or protect against a malicious local app occupying the port. Speech keys and microphone recordings stay out of this local interface. User-requested route previews send coordinates and destination to the helper for Google routing. Viewfinder photos and silent clips go to the local helper for storage. The WebView camera path is attempted first for flashlight control.

## Bluetooth and discovery

The Even SDK exposes G2 status and device events. A second battery reading does not identify the device model. Generic Bluetooth and LAN discovery are absent. On Android 12+, listing paired devices requires runtime BLUETOOTH_CONNECT and scanning requires BLUETOOTH_SCAN. Older Android versions can require location for discovery. No such permissions are requested here. Pairing alone supplies no generic connection protocol. See [Android Bluetooth permissions](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions).
