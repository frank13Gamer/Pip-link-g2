# ROB-CO Link 3.7 for Android

[Download the test APK](ROB-CO-Link-3.7-test.apk) · [Checksums and device checks](../docs/device-checks.md)

ROB-CO Link brings the active Android player to Pip-Link’s RADIO tab. It also provides the phone finder, rear flashlight and optional offline speech. One service runs on the same phone as Even. Glance Companion is no longer required.

## Install and connect

1. Install the test APK on Android 6 or newer. The app keeps the original TorchBridge application ID and test signing certificate for upgrades from this repository’s 2.1 test build. Keep the existing installation and its pairing code when updating. If you tried the separate 3.0 debug APK from the upload archive, stop its bridge first. Two services cannot share the same ports.
2. Open **ROB-CO Link**. Allow notifications to see the running service. For RADIO, tap **Enable media access** and grant ROB-CO Link Notification access in Android settings. This separate permission is broad. The app uses the Android media session API and shares Google Maps navigation text only if you enable the separate checkbox. You can skip this step for utilities alone.
3. Tap **Start ROB-CO Link**. Check for **LISTENING** and start a song or podcast. Confirm the Android panel shows its title, artist and progress. If it stays empty, check media access and the player's Android media controls.
4. Open Pip-Link in Even on the same phone. Under **INV → UTILS**, enter the private 12-character code and tap **PAIR** if you have not already paired. Enable **RADIO** on the phone or in SYSTEM on G2.
5. Use play/pause, previous, next, ±10 seconds or volume. Availability depends on the player. Live streams can have no duration or seek support. Volume changes the music stream by one step. With multiple sessions, a playing session gets priority.

**FORGET** disconnects RADIO and removes the Pip-Link copy of the code. **Stop bridge** closes both local listeners and releases the media callbacks. Revoke Notification access in Android settings to remove the permission itself. Keep codes out of screenshots and logs.

## Phone utilities

- **FIND PHONE** uses alarm audio for up to eight seconds. **Loud finder** requests maximum alarm volume. Grant Do Not Disturb access separately to allow temporary interruption of quiet mode. The helper attempts to restore unchanged settings on stop. System policy, routing or process termination can prevent playback or restoration. Check settings after use.
- **Native camera** requires camera permission. Tap **Open remote camera** or tap the requested notification and unlock the phone. Keep the preview visible for glasses or ring controls. Photos and silent video (up to five minutes) go to the gallery on Android 10+ and app files on older devices. Leaving the preview stops capture.
- **MAP** uses the phone rotation sensor when available. For turn text grant Notification access and check **Share Google Maps navigation notification text**. This can expose route information on the glasses. Disable it when finished.
- **Flashlight** uses the rear LED when available. The service requests automatic shutoff after two minutes and turns off its light on stop. Use the Android flashlight switch if shutoff cannot be confirmed.
- **Offline speech** requires Android 12+ and the on-device US English speech pack. With the app visible, tap **Enable offline voice** and grant microphone access. Use **SYSTEM → VOICE → LISTEN NOW** in Even. Each paired request starts one utterance. Enable voice again after restarting the bridge.

## Build from source

Open this folder in Android Studio with JDK 17, Gradle 8.7 and Android SDK 34. Build the debug APK with `gradle :app:assembleDebug`. Locally signed builds require a matching certificate to update an existing installation. The historical folder and package names preserve compatibility. See the [protocol notes](../docs/companion.md) for pairing and privacy details.

## Camera options

**EVEN VIEWFINDER** keeps the Even phone app in front. Allow camera permission for Even. The paired bridge saves a JPEG or a silent MP4/WebM clip from the visible viewfinder via local HTTP. It does not forward captures to an external service. Wait for the gallery or app files confirmation. See the [phone and ring steps](../README.md#field-tools-and-device-status).

**NATIVE** uses the separate ROB-CO Link camera. Select this mode in Pip-Link before switching apps. Grant camera permission to ROB-CO Link, open its remote camera manually and keep it visible. A request while closed can offer a notification to open the camera. The notification itself never takes a photo. Use the capture controls after the preview appears. Native recording supports up to five minutes. Choose **FLIP CAMERA** in the open viewfinder or on the G2 camera page to switch front and rear cameras. Stop recording before switching. Close the native camera on Android.

## Player names

The helper reports the current media session package and its Android label when available. The display recognizes popular player packages even when Android limits label lookup. Recognized browser sessions appear as RADIO BROADCAST. No browsing history or page URL is needed.

## Google Maps

Start the bridge, pair with Even and allow notifications. Choose a destination in Pip-Link MAP, tap OPEN GOOGLE MAPS and tap the Android notification. The helper targets Google Maps when installed and otherwise uses the system URL handler. This handoff needs no API key.

For an optional route preview, enable Google Routes API in a billing-enabled Google Cloud project. Restrict a dedicated key to Routes API and set a quota. Enter it in ROB-CO Link and tap **Use key for this session**. The key stays in process memory. **Clear Maps key**, stopping the bridge or process exit clears it. Never put a key in GitHub, screenshots or an issue.

Tap **PREVIEW** with a GPS fix to send the precise origin and destination to Google over HTTPS. Charges may apply. The key stays out of the Even save. The route preview stays in memory. [START / RECALCULATE](../docs/navigation.md) uses route steps for turn text. Notification sharing is optional. Check warnings and local walking conditions. Set up directions before moving.
