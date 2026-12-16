# SYSTEM · API Manager audit

[Requested sequence and device criteria](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7746035111)

## Dependencies and boundaries

| Feature | Destination or permission | Credentials and limits |
| --- | --- | --- |
| Mapbox phone navigation | api.mapbox.com, events.mapbox.com | Restricted public pk. token for GL JS 3.15.0 streets, styles, search and Directions. Session or passphrase-encrypted. No secret tokens. |
| Google road map and guidance | maps.googleapis.com, maps.gstatic.com, mapsresources-pa.googleapis.com, mapsjs.googleapis.com, routes.googleapis.com, Google fonts and www.google.com | Restricted browser key for Maps JavaScript and Routes. Google app handoff uses no key. No independent Places credential. |
| Local streets and directions | OSM-derived highway GeoJSON, loopback HTTP 5000 car and 5001 foot | No key. Optional [Overpass](navigation.md#automatic-streets) sends location bounds to overpass-api.de, overpass.private.coffee or loopback port 5002. Offline import avoids online road requests. Routes require matching OSRM servers. Keep OSM attribution. |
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

## Using the manager in 0.24.0

Open **SYSTEM → API MANAGER** on the phone. MAPS and VOICE link here. The provider selector stays in MAPS. Changing keys during active use may require stopping guidance or speech first.

- **Mapbox** accepts a public token. APPLY without a passphrase keeps it for the session. To encrypt it, enter a passphrase before applying.
- **Google Maps, OpenAI and Groq** require Even. For a new key, fill the provider field, enter a passphrase of at least 12 characters above Google Maps, then select SAVE beside that provider. For an existing LEGACY key, enter the passphrase and choose ENCRYPT. Verify SAVED before restarting. On restart, enter the same passphrase and choose UNLOCK per provider. Each action clears the passphrase input. Store passphrases separately. If lost, replace the key.
- The app uses Web Crypto AES-GCM with PBKDF2, individual salts and random IVs. Unlocked values are available to the running WebView. Android Keystore integration remains pending. Older builds cannot read these new encrypted entries. Keep a recovery copy in your password manager before upgrading.
- **TEST** asks before contacting a provider. The check covers one Mapbox style, a Google walking route in Monaco, or access to the configured speech model metadata. Charges or quotas may apply. Success applies only to that operation. Model metadata access can fail even if transcription is allowed. No recording or current position is submitted by these checks. Test results last for the session.
- **REMOVE** forgets one entry. **REMOVE ALL API KEYS** asks before clearing all four. Check storage status. Removing locally does not revoke access at the vendor. Pairing codes and Android permissions are managed separately. Use **CHECK BEEPER ACCESS** after pairing to read permission status without querying chats.
