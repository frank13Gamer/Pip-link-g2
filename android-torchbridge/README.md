# TorchBridge (optional helper for the Pip-Boy plugin)

A very small Android app that turns the phone's rear LED on and off for the Pip-Boy plugin's
INV > HOLO > UTILITIES > FLASHLIGHT. Use it when Even's built-in WebView cannot control the camera torch.

It uses `CameraManager.setTorchMode`, which needs no camera permission and no WebView support.
It serves `GET /status` and `GET /torch?on=1|0|toggle` on `http://127.0.0.1:8081` (this phone only).

## Build
1. Open this folder in Android Studio (Hedgehog or newer). Let Gradle sync; accept any plugin upgrade it suggests.
2. Plug in your phone (USB debugging on) and press Run, or use Build > Build APK(s).
3. Open TorchBridge, allow notifications, tap **Start bridge**, then **Test flashlight** to check the LED.
4. In the Pip-Boy plugin, press **REQUEST UTILITY PERMISSIONS** on the phone page: it reports whether the helper is running.

Tip: exempt TorchBridge from battery optimisation so Android keeps the bridge alive in the background.

Not compiled or tested by the author of this project. Treat it as a starting point.
