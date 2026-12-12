# TorchBridge v2 for Android

Optional phone helper for **INV → HOLO → UTILITIES**. The G2 package runs without it. Use this helper for the phone finder or if the Even WebView cannot operate the rear flashlight. Version 1 lacks pairing and is incompatible with this client.

## Install and pair

1. Use the separate test APK, or open this folder in Android Studio with JDK 17, Gradle 8.7 and Android SDK 34. Sync and run on Android 6 or later.
2. Open TorchBridge. Allow notifications so the foreground service is visible. Tap **Start bridge**, then test the flashlight and phone finder locally.
3. On the phone in Pip-Link, open **INV → UTILS**, enter the 12-character code from TorchBridge and tap **PAIR**. Keep the code private.
4. Try **FIND PHONE** from the glasses. Android plays its default notification sound and stops it after at most eight seconds. It respects volume, routing and Do Not Disturb.
5. Switch the flashlight on and off. Check that **Stop bridge** turns off a helper-controlled light. The helper also requests automatic shutoff after two minutes. Use Android’s flashlight control if a stop cannot be confirmed.

The helper uses a foreground service, notifications and loopback sockets. It does not read notifications, capture images or use the microphone. Phones without a rear LED can still try the chime. Camera contention, Android background policies or local network restrictions may prevent operation. The helper is experimental and awaits hardware validation.

See the [protocol and privacy notes](../docs/companion.md) for request formats and pairing limits.
