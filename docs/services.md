# SYSTEM · API Manager audit

[Requested sequence and device criteria](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7746035111)

## Dependencies and boundaries

| Feature | Destination or permission | Credentials and limits |
| --- | --- | --- |
| Google Maps | places.googleapis.com, maps.googleapis.com, maps.gstatic.com, mapsresources-pa.googleapis.com, mapsjs.googleapis.com, routes.googleapis.com, Google fonts and www.google.com | Restricted key for Places API (New), Maps JavaScript and Routes. [Setup](navigation.md). |
| Forecast | api.open-meteo.com | No key. Rounded position leaves the phone on request. |
| Cloud transcription | api.openai.com/v1 or api.groq.com/openai/v1 | Separate private client credentials. Only the selected service receives audio. Prefer offline speech. Never enter a server credential. |
| ROB-CO Link | HTTP 8081 and WebSocket 8082 on loopback | Local pairing code in INV → UTILS. Android bridge preferences and Even save hold pairing material. No vendor keys sent to the helper. Loopback does not authenticate the server. |
| Android integrations | com.beeper.api READ and SEND, notification listener for media and optional Google cues, local speech recognizer | Grant independently in Android. No API key. Phone microphone for offline speech. |
| Platform | Even location, network, phone and G2 microphones, camera | Helper declares internet, camera, record audio, audio settings, notification policy and posting, foreground service with microphone and special use. Pairing and Bluetooth stay with Even. |

## Migration order

Existing speech keys stay with their original service. The app ignores retired mapping credentials. REMOVE ALL API KEYS also clears the legacy encrypted token.

## Display path

The [phone map and G2 turn diagram](navigation.md) use a separate text update path so the image queue can drain independently.

## Using the manager

Open **SYSTEM → API MANAGER** on the phone. MAPS and VOICE link here. Stop active guidance before changing the key.

- **Google Maps, OpenAI and Groq** require Even. For a new key, fill the provider field, enter a passphrase of at least 12 characters above Google Maps, then select SAVE beside that provider. For an existing LEGACY key, enter the passphrase and choose ENCRYPT. Verify SAVED before restarting. On restart, enter the same passphrase and choose UNLOCK per provider. Each action clears the passphrase input. Store passphrases separately. If lost, replace the key.
- The app uses Web Crypto AES-GCM with PBKDF2, individual salts and random IVs. Unlocked values are available to the running WebView. Android Keystore integration remains pending. Older builds cannot read these new encrypted entries. Keep a recovery copy in your password manager before upgrading.
- **TEST** requests a fixed walking route in Monaco or speech model metadata. Network charges may apply. These checks send no current location or audio.
- **REMOVE** forgets one entry. **REMOVE ALL API KEYS** asks before clearing credentials. Check storage status. Removing locally does not revoke vendor access. Android pairing and permissions are separate.
