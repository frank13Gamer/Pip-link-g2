# Phone companion interfaces

The web app runs in the Even app. All loopback addresses refer to that phone. The manifest lists the endpoints, but a particular WebView may block cleartext HTTP, WebSockets, CORS preflight or private network access. Test inside the installed package. A successful desktop simulation proves only the client logic.

## RADIO and Glance Companion

Turn on RADIO in SYSTEM or in the phone’s RADIO section. The client opens `ws://127.0.0.1:8080/` and retries after a failed connection while enabled. Turning it off closes the socket, stops retries and clears the last snapshot.

The current contract uses one UTF-8 text message per command.

| Direction | Message |
| --- | --- |
| To phone | `ui_visible` requests an updated snapshot. `ui_hidden` signals that the HUD is hidden. |
| To phone | `play_pause`, `next`, `prev`, `vol_up`, `vol_down`, `seek_forward:10`, `seek_backward:10`. The suffix is seconds. |
| To glasses | A JSON object with `title`, `artist`, `isPlaying`, `position` and `duration` in milliseconds. Optional fields include `volume`, `sourceApp`, `phoneBattery` and `companionVersion`. |

A connected socket does not confirm playback. Check the player and next snapshot. The socket is local and unauthenticated. Another app listening on that port could see commands or supply false metadata. Only use a trusted companion. Android notification access is broad and must be enabled for Glance separately.

### Independent Android player design

Keep Glance as the runtime dependency until a G2 test confirms bidirectional messages and reconnection after screen lock. A future native service can use a user-enabled [NotificationListenerService](https://developer.android.com/reference/android/service/notification/NotificationListenerService) with [MediaSessionManager.getActiveSessions](https://developer.android.com/reference/android/media/session/MediaSessionManager). Select a playing session, register a MediaController callback for metadata and playback, and gate each transport control on supported actions. Report no session or revoked access explicitly. Use MediaController volume methods only for adjustable sessions. Release callbacks on disconnect. Never forward unrelated notification content. Require a paired, versioned channel before exposing new controls.

## Optional TorchBridge 2.1 (protocol v2)

The [Android helper](../android-torchbridge/README.md) binds to `http://127.0.0.1:8081`. Start it explicitly and pair with the 12-character code. Each request except OPTIONS carries the code in the `X-Pip-Key` header. The code is stored in the helper’s private preferences and the Even bridge save. FORGET removes only the Even copy. Stop the helper to end access. Clearing helper app data resets the code.

| Request | Expected result |
| --- | --- |
| GET /status | JSON with `app` equal to `torchbridge`, `version` equal to 2, and boolean `torch` and `on` fields. |
| POST /torch?on=1 or POST /torch?on=0 | Same status after requesting an explicit LED state. |
| POST /ring | `{"ring":true}` when notification sound playback was requested. Silence, audio routing and Do Not Disturb can prevent audible output. |
| POST /speech | Start one on-device recognition request. Returns a session UUID in `session` or an error. |
| GET /speech/{uuid} | Poll for `ready` until the final `text` and `uncertain` flag or an `error` arrives. |

Both speech routes require pairing. Enable offline voice in the foreground first. Android 12+ must provide an on-device recognizer. Recognition times out after 12 seconds. The helper discards the result after delivery or five seconds. No audio crosses this interface. The phone editor shows the transcript and saves the effects of accepted commands, such as new quest names. Older v2 helpers support the utilities but lack speech.

A non-success response, invalid code, or three-second timeout indicates an unavailable operation. The helper uses local HTTP and allows cross-origin requests. The code deters accidental access but cannot authenticate the server or protect against a malicious local app occupying the port. No speech key, recording, coordinates or media metadata are sent to this helper. The WebView camera path is attempted first for flashlight control.

## Bluetooth and discovery

The Even SDK exposes G2 status and device events. A second battery reading does not identify the device model. Generic Bluetooth and LAN discovery are absent. On Android 12+, listing paired devices requires runtime BLUETOOTH_CONNECT and scanning requires BLUETOOTH_SCAN. Older Android versions can require location for discovery. No such permissions are requested here. Pairing alone supplies no generic connection protocol. See [Android Bluetooth permissions](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions).
