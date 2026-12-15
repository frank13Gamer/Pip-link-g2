# SYSTEM · API Manager audit

[Requested sequence and device criteria](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7746035111)

## Dependencies and boundaries

| Feature | Destination or permission | Credentials and limits |
| --- | --- | --- |
| Mapbox phone navigation | api.mapbox.com, events.mapbox.com | Restricted public pk. token for GL JS 3.15.0 streets, styles, search and Directions. Session or passphrase-encrypted. No secret tokens. |
| Google road map and guidance | maps.googleapis.com, maps.gstatic.com, mapsresources-pa.googleapis.com, mapsjs.googleapis.com, routes.googleapis.com, Google fonts and www.google.com | Restricted browser key for Maps JavaScript and Routes. Google app handoff uses no key. No independent Places credential. |
| Local streets and directions | OSM-derived highway GeoJSON, loopback HTTP 5000 car and 5001 foot | No key. Supply a licensed extract and matching OSRM servers. No public tile or Overpass calls. Keep OSM attribution. |
| TomTom and MapTiler | No client or endpoint | Unavailable. No keys collected. |
| Forecast | api.open-meteo.com | No key. Rounded position leaves the phone on request. |
| Cloud transcription | api.openai.com/v1 or api.groq.com/openai/v1 | Separate private client credentials. Only the selected service receives audio. Prefer offline speech. Never enter a server credential. |
| ROB-CO Link | HTTP 8081 and WebSocket 8082 on loopback | Local pairing code in INV → UTILS. Android bridge preferences and Even save hold pairing material. No vendor keys sent to the helper. Loopback does not authenticate the server. |
| Android integrations | com.beeper.api READ and SEND, notification listener for media and optional Google cues, local speech recognizer | Grant independently in Android. No API key. Phone microphone for offline speech. |
| Platform | Even location, network, phone and G2 microphones, camera | Helper declares internet, camera, record audio, audio settings, notification policy and posting, foreground service with microphone and special use. Pairing and Bluetooth stay with Even. |

## Migration order

Keep existing fields readable. Normalize legacy speech only to its original provider. Keep existing Mapbox ciphertext. Never silently discard a working key. Offer explicit encryption and verify decryption before removing the legacy copy. Check a restart and recovery with each provider on the phone before retiring legacy reads. Keep credentials out of exports. The Even SDK storage contract provides strings, without a documented native keystore operation. Do not forward secrets through the current loopback bridge. Native protected storage requires an authenticated handoff and a migration test on Android. No helper is required for direct cloud calls.

## Display path

Pip-Link already projects local roads and OSRM geometry in Canvas. Its G2 layout uses a 288 × 144 PNG within 576 × 288. The existing serialized sender coalesces updates and keeps text separate. Inspect the PNG and attribution in Chromium, then measure actual latency, contrast and reconnection on G2. No external renderer code was imported. See [MAP](navigation.md) for source restrictions and [hardware checks](device-checks.md).
