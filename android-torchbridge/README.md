# ROB-CO Link 3.1 for Android

[Download the test APK](ROB-CO-Link-3.1-test.apk) · [Checksums and device checks](../docs/device-checks.md)

ROB-CO Link brings the active Android player to Pip-Link’s RADIO tab. It also provides the phone finder, rear flashlight and optional offline speech. One service runs on the same phone as Even. Glance Companion is no longer required.

## Install and connect

1. Install the test APK on Android 6 or newer. The app keeps the original TorchBridge application ID and test signing certificate for upgrades from this repository’s 2.1 test build. Keep the existing installation and its pairing code when updating. If you tried the separate 3.0 debug APK from the upload archive, stop its bridge first. Two services cannot share the same ports.
2. Open **ROB-CO Link**. Allow notifications to see the running service. For RADIO, tap **Enable media access** and grant ROB-CO Link Notification access in Android settings. This separate permission is broad. The app uses the Android media session API and does not forward notification contents. You can skip this step for utilities alone.
3. Tap **Start ROB-CO Link**. Check for **LISTENING** and start a song or podcast. Confirm the Android panel shows its title, artist and progress. If it stays empty, check media access and the player's Android media controls.
4. Open Pip-Link in Even on the same phone. Under **INV → UTILS**, enter the private 12-character code and tap **PAIR** if you have not already paired. Enable **RADIO** on the phone or in SYSTEM on G2.
5. Use play/pause, previous, next, ±10 seconds or volume. Availability depends on the player. Live streams can have no duration or seek support. Volume changes the music stream by one step. With multiple sessions, a playing session gets priority.

**FORGET** disconnects RADIO and removes the Pip-Link copy of the code. **Stop bridge** closes both local listeners and releases the media callbacks. Revoke Notification access in Android settings to remove the permission itself. Keep codes out of screenshots and logs.

## Phone utilities

- **FIND PHONE** plays the default notification sound for up to eight seconds. Android volume, routing and Do Not Disturb apply.
- **Flashlight** uses the rear LED when available. The service requests automatic shutoff after two minutes and turns off its light on stop. Use the Android flashlight switch if shutoff cannot be confirmed.
- **Offline speech** requires Android 12+ and the on-device US English speech pack. With the app visible, tap **Enable offline voice** and grant microphone access. Use **SYSTEM → VOICE → LISTEN NOW** in Even. Each paired request starts one utterance. Enable voice again after restarting the bridge.

## Build from source

Open this folder in Android Studio with JDK 17, Gradle 8.7 and Android SDK 34. Build the debug APK with `gradle :app:assembleDebug`. Locally signed builds require a matching certificate to update an existing installation. The historical folder and package names preserve compatibility. See the [protocol notes](../docs/companion.md) for pairing and privacy details.
