# G2 test sheet · Pip-Link 0.11.0

**Status** — v0.11.0 G2 package built and awaiting physical checks. [Download the G2 package](../pipboy-task-io.ehpk) using GitHub’s Download raw file action. Use the owner’s Even Hub test or beta installation workflow with that file. No local compilation is needed. The separate Android helper is optional.

Record the Even app version, G2 firmware, phone model and OS, input device, package hash, and any failing steps. Never include keys, pairing codes, raw saves or precise coordinates in issue reports.

## 1 · Startup and controls

- [ ] Confirm the startup screen reaches STAT and SYSTEM reports 0.11.0. Repeat with a press during boot.
- [ ] Try swipes, press, double press and long press from the temple and ring if available. While hidden, swipes and single presses should do nothing. Double press should restore the same tab.
- [ ] Check long quest names, dates, media titles, menus and the overlay for clipping. Note delays or dropped inputs, especially during quick tab switches.
- [ ] Cycle all six tabs. Confirm every label stays visible without scrolling, the selection moves and the right-hand date and clock fit.
- [ ] Follow the [SYSTEM guide](system.md). Hide with a running timer and a due quest, toggle overlay and retry. Outdoors check GPS FIX, MOVE and changing course while walking and turning. Pause for 30 seconds and compare GPS and heading freshness.
- [ ] Install the [ROB-CO Link 3.1 test APK](../android-torchbridge/ROB-CO-Link-3.1-test.apk) and US English speech pack on Android 12+. Pair and enable offline voice. Disable mobile data and Wi-Fi, keep Bluetooth on and leave cloud off. Test LISTEN NOW and the G2 VOICE menu using the phone mic. Try the [command list](../README.md#offline-push-to-talk), verify phone and HUD results and restart to check persistence.
- [ ] Try overlapping quest names and cancel a choice. Test silence, denied mic permission and a stopped helper. Check that the microphone releases, manual entry still works and cloud stays off.
- [ ] Only if opting in with a live provider, check both microphones and key clearing when switching providers. Remove the key and verify offline mode after restart.

## 2 · Core workflows and restart

- [ ] In STAT change a S.P.E.C.I.A.L. score. In INV check gear, a shopping item and a note. Verify each change on the phone.
- [ ] In DATA add a quest and two tasks, check one off on the glasses, then finish it on the phone. Check the final reward, completion and undo. Browse a calendar event, import an ICS file and verify its date.
- [ ] Toggle compass and overlay in SYSTEM and confirm both phone controls follow. Try MAP with location denied, grant access, move outdoors and save a marker. Confirm distance and heading after moving. Verify GPS stops when the HUD is hidden.
- [ ] Start a timer, wait for SAVED, restart the app and verify the timer, marker tracking and quest progress. Test a paused countdown too. Try empty lists.
- [ ] Start a focus timer and close the app. Reopen after expiry. Confirm one reward and no duplicate after a second restart. Background alerts are not guaranteed.

## 3 · Progression

- [ ] Swipe from STAT to CONDITION. Compare the figure with [the original](https://github.com/frank13Gamer/Pip-link-g2/issues/13#issuecomment-7665807842). Check the face, both hands and feet on the phone and monochrome G2. Verify the figure stays square beside all five lines with no overlap, including offline after a cold start. Navigate away, hide and restore, then return. Check for leftover images or missing text.
- [ ] Compare PROGRESS with the phone statistics before and after crossing a level threshold, undo and restart. Check level gain, unlocks, focus completions and saved markers.

- [ ] Compare STAT → ACTIVE EFFECTS on the glasses and phone. Check the focus preview before and after both daily goals, then undo one. Compare projected rewards with an actual check-in on day three.
- [ ] Swipe through the STAT pages. Verify check-ins on consecutive days, the third-day bonus, undo, and daily progress across local midnight.
- [ ] At 100 XP pick one perk on the phone. Verify its bonus on the next eligible completion. Undo a completion that drops you below the required level and check the paused state. Regain the level and verify the same choice returns.
- [ ] Verify milestone and seven-day counts after restart, including a completed task, new marker and habit.

## 4 · Optional Android integrations

- [ ] Install [ROB-CO Link 3.1](../android-torchbridge/ROB-CO-Link-3.1-test.apk). If upgrading from the 2.1 test build, verify the code survives and the launcher shows the new name. Stop any separately installed 3.0 bridge.
- [ ] Start without Notification access. Verify utilities work independently. Grant media access, start music, pair in INV → UTILS and enable RADIO. Compare title, artist, progress and duration across Android, Even and G2.
- [ ] Test pause/resume, next/previous, ±10 seconds, a faster podcast and both volume buttons. Try an unsupported control and verify RADIO stays connected. Switch players, stop playback, lock and wake the phone.
- [ ] Revoke media access and verify old metadata clears. Try FORGET and verify RADIO disconnects. Pair again and stop the bridge to check shutdown.
- [ ] Follow the [ROB-CO Link instructions](../android-torchbridge/README.md). Test a wrong code, correct code and FORGET. Check the notification chime at normal volume and on silent. Test both the WebView torch and helper fallback where supported.
- [ ] Verify manual off, two-minute shutoff and stopping the Android helper while its LED is on. Check behavior with the camera busy and with the helper absent.

## 5 · Release gate

- [ ] Review microphone, location, camera and notification prompts and data flows against the [companion notes](companion.md). Verify key removal across restart and confirm no unrequested audio upload.
- [ ] Compare battery use over equal periods with GPS and RADIO enabled and disabled. Check reconnection after phone sleep and Bluetooth loss.
- [ ] Resolve or document failures. Record the tested commit and hash. Publish a release only after the owner accepts the exact tested package.

### Local build record

Clean npm install, TypeScript, Vite, progression, command and header tests and Chromium editor checks passed. Fourteen Node tests passed, including level gain and undo. The browser layout checks covered 320, 390 and 960 px widths. Two EvenHub CLI 0.3.1 builds matched byte for byte. The registry lookup failed, so the CLI used its bundled SDK 0.0.16 mapping to Even app 2.2.10. Recheck compatibility online before release. The packaged portrait matches the original PNG in the browser build. ROB-CO Link compiled against Android SDK 34. APK signatures v1, v2 and v3 verified. The signing certificate matches the 2.1 test APK. Hardware and live services remain unchecked.

SHA-256

```text
612a19d1b69478d99ea13e01eff51db08488ecfe39e191b5e72dc401f67df1f1  pipboy-task-io.ehpk
892fe3e063a3485a901c03c6e79c6f580d2166fe644baad4ef11bfb0be84f81d  android-torchbridge/ROB-CO-Link-3.1-test.apk
```

### Future versions

Use semantic versions. Increment patch for fixes, minor for new features and major for breaking changes. Keep the package ID stable. Match the versions in app.json and package.json, refresh package-lock.json, then run `npm ci`, `npm test` and `npm run pack`. The boot screen reads app.json. Compare the package hash with `sha256sum pipboy-task-io.ehpk` and update this record. Test the committed binary. If it changes, repeat validation before tagging the tested commit and attaching the same binary to a GitHub Release.
