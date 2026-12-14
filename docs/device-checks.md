# G2 test sheet · Pip-Link 0.18.0

**Status** — v0.18.0 G2 package built and awaiting physical checks. [Download the G2 package](../pipboy-task-io.ehpk) using GitHub’s Download raw file action. Use the owner’s Even Hub test or beta installation workflow with that file. No local compilation is needed. The separate Android helper is optional.

Record the Even app version, G2 firmware, phone model and OS, input device, package hash, and any failing steps. Never include keys, pairing codes, raw saves or precise coordinates in issue reports.

## 1 · Startup and controls

- [ ] Confirm the startup screen reaches STAT and SYSTEM reports 0.18.0. Repeat with a press during boot.
- [ ] Try swipes, press, double press and long press from the temple and ring if available. While hidden, swipes and single presses should do nothing. Double press should restore the same tab.
- [ ] Check long quest names, dates, media titles, menus and the overlay for clipping. Note delays or dropped inputs, especially during quick tab switches.
- [ ] Cycle all six tabs. Confirm every label stays visible without scrolling, the selection moves and the right-hand date and clock fit.
- [ ] Follow the [SYSTEM guide](system.md). Hide with a running timer and a due quest, toggle overlay and retry. Outdoors check GPS FIX, MOVE and changing course while walking and turning. Pause for 30 seconds and compare GPS and heading freshness.
- [ ] Install the [ROB-CO Link 3.7 test APK](../android-torchbridge/ROB-CO-Link-3.7-test.apk) and US English speech pack on Android 12+. Pair and enable offline voice. Disable mobile data and Wi-Fi, keep Bluetooth on and leave cloud off. Test LISTEN NOW and the G2 VOICE menu using the phone mic. Try the [command list](../README.md#offline-push-to-talk), verify phone and HUD results and restart to check persistence.
- [ ] Try duplicate names, a bulk delete and deleting a nonempty list. Verify an explanation and no data loss. Check immediate execution for a unique target and toggle overlay by voice. Test silence, denied mic permission and a stopped helper. Check that the microphone releases, manual entry still works and cloud stays off.
- [ ] Only if opting in with a live provider, check both microphones and key clearing when switching providers. Remove the key and verify offline mode after restart.

## 2 · Core workflows and restart

- [ ] In STAT change a S.P.E.C.I.A.L. score. In INV check gear, a shopping item and a note. Verify each change on the phone.
- [ ] In DATA add a quest and two tasks, check one off on the glasses, then finish it on the phone. Check the final reward, completion and undo. Browse a calendar event, import an ICS file and verify its date.
- [ ] Toggle compass and overlay in SYSTEM and confirm both phone controls follow. Try MAP with location denied, grant access, move outdoors and save a marker. Confirm distance and heading after moving. Verify GPS stops when the HUD is hidden.
- [ ] Start a timer, wait for SAVED, restart the app and verify the timer, marker tracking and quest progress. Test a paused countdown too. Try empty lists.
- [ ] Start a focus timer and close the app. Reopen after expiry. Confirm one reward and no duplicate after a second restart. Background alerts are not guaranteed.

## 3 · Progression

- [ ] Check STAT page one on cold start and time the first portrait. Verify existing streaks under DATA → OBJECTIVES and permanent perks under STAT. Compare the figure with [the original](https://github.com/frank13Gamer/Pip-link-g2/issues/13#issuecomment-7665807842). Check the face, both hands and feet on the phone and monochrome G2. Verify the figure stays square between the counters with no overlap, including offline after a cold start. Navigate away, hide and restore, then return. Check for leftover images or missing text.
- [ ] Compare PROGRESS with the phone statistics before and after crossing a level threshold, undo and restart. Check level gain, unlocks, focus completions and saved markers.

- [ ] Compare STAT → ACTIVE EFFECTS on the glasses and phone. Check the focus preview before and after both daily goals, then undo one. Compare projected rewards with an actual check-in on day three.
- [ ] Swipe through the STAT pages. Verify check-ins on consecutive days, the third-day bonus, undo, and daily progress across local midnight.
- [ ] At 100 XP pick one perk on the phone. Verify its bonus on the next eligible completion. Undo a completion that drops you below the required level and check the paused state. Regain the level and verify the same choice returns.
- [ ] Verify milestone and seven-day counts after restart, including a completed task, new marker and habit.

## 4 · Optional Android integrations

- [ ] Install [ROB-CO Link 3.7](../android-torchbridge/ROB-CO-Link-3.7-test.apk). If upgrading from the 2.1 test build, verify the code survives and the launcher shows the new name. Stop any separately installed 3.0 bridge.
- [ ] Start without Notification access. Verify utilities work independently. Grant media access, start music, pair in INV → UTILS and enable RADIO. Compare title, artist, progress and duration across Android, Even and G2.
- [ ] Test pause/resume, next/previous, ±10 seconds, a faster podcast and both volume buttons. Try an unsupported control and verify RADIO stays connected. Switch players, stop playback, lock and wake the phone.
- [ ] Revoke media access and verify old metadata clears. Try FORGET and verify RADIO disconnects. Pair again and stop the bridge to check shutdown.
- [ ] Follow the [ROB-CO Link instructions](../android-torchbridge/README.md). Test a wrong code, correct code and FORGET. Check alarm audio on silent, then opt into loud mode with DND access. Check volume and DND restoration after eight seconds and early service stop.
- [ ] Rotate a stationary phone with the helper connected. Check MAG and the ten-second G2 motion diagnostic. Stop the helper and check GPS fallback.
- [ ] As a passenger or pedestrian, try both route modes, spoken places, favorites, recents and speed. Compare HUD turns with live Google Maps notifications with sharing off and on. Check for stale directions after stopping navigation.
- [ ] Test camera denial, then unlock and open the preview. Use the ring and voice for photo, start and stop. Verify saved files, orientation, silent playback and stopping on exit. Test both the WebView torch and helper fallback where supported.
- [ ] Verify manual off, two-minute shutoff and stopping the Android helper while its LED is on. Check behavior with the camera busy and with the helper absent.

## 0.18.0 field checks

- [ ] For [APPAREL](https://github.com/frank13Gamer/Pip-link-g2/issues/32#issuecomment-7684660207), swipe rapidly across all three forecast panels during an update. Switch to STAT and back while images load. Check response time, final panel, portrait and stale images. Repeat during RADIO playback.
- [ ] For [character condition](https://github.com/frank13Gamer/Pip-link-g2/issues/22), upgrade with an existing save. Compare quests, Caps, inventory, perks and objectives. Check STAT starts at 100 HP and 0 RAD. Verify DEVICE STATUS separately against phone and G2 batteries.
- [ ] Review and cancel a ruins expedition, then confirm two. Expect 60/75 HP and 60 RAD. Check the result on G2 and after restart. Use RadAway for 10 RAD and 60/100 HP, then a Stimpak for 95 HP. Confirm one item per use. Reach zero HP and recover with free rest.
- [ ] Confirm Buffout raises STR and END and Mentats raises INT and CHA. Check expiration across restart and verify battery readings remain independent.

## Earlier regression checks

- [ ] Compare [APPAREL](https://github.com/frank13Gamer/Pip-link-g2/issues/32) with local conditions. Swipe through all three pages and check the hourly icons, sunrise, sunset, clothing and legibility. Retry after network loss.
- [ ] Verify [CAL](https://github.com/frank13Gamer/Pip-link-g2/issues/33) up moves left and down moves right for day, week and month. Check month boundaries.
- [ ] Switch [RADIO](https://github.com/frank13Gamer/Pip-link-g2/issues/34) between YouTube, YouTube Music, Spotify, Apple Music and a browser. Check ON AIR and PAUSED on both displays.
- [ ] Try [voice commands](https://github.com/frank13Gamer/Pip-link-g2/issues/9#issuecomment-7683438802) for gear, AID, a GPS marker, Clock, Notes, LIST, Navigator and app exit. Check saves after reopening.
- [ ] Check [MAP](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7683287416) favorites and recents including empty lists and the last entry. Test selection, preview, start and stop. Check street and highway zoom on the optional phone map.

## 5 · Quartermaster and MAP

- [ ] Upgrade over the previous build. Verify Caps, XP, quests, OBJECTIVES and CHARACTER PERKS. Disable network access. Finish a quest, tap Caps and check the ledger credit.
- [ ] Open INV → HOLO → BOS QUARTERMASTER on G2. Check scrolling, price, ownership, cancel and confirm. Try rapid presses, verify one receipt, restart and compare PACK and balance on both displays.
- [ ] Use a temporary SPECIAL boost, restart and check expiry after 30 minutes. Confirm base SPECIAL and HP/RAD readings are unaffected. Check insufficient funds and undo after spending.
- [ ] Compare the same six Exchange slots across restarts. Check Friday rollover, removal of old listings and retention of purchases.
- [ ] Compare [Navigator feedback](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7681802930) with G2 and phone. Switch between Navigator and Markers during guidance. Check the first and last saved markers, return to guidance and confirm the next two turns, clock, trip details and attribution fit alongside the wider schematic. Check GPS loss hides the route.
- [ ] In MAP try an address with spaces and a saved coordinate. Tap the Android notification, confirm the destination and verify turn text with sharing enabled. Check denied notifications too.
- [ ] Recheck [heard but unclear](https://github.com/frank13Gamer/Pip-link-g2/issues/9#issuecomment-7680385191) with a routine command and verify the actual change. Check duplicate names and low-confidence destructive requests remain blocked.
- [ ] Follow the [MAP guide](navigation.md). Test installed Maps and browser fallback, marker view, favorites, recents and voice. If opting into billable routes, test both sources, walking and passenger-operated driving. Switch 2D and tilted views without losing progress. Compare steps, distance, speed, ETA and position on both displays.
- [ ] Check GPS loss and recovery, missing heading, recalculation, arrival, background and resume, network loss, quota and billing errors, STOP and key removal. Confirm attribution and warnings. Measure phone CPU, memory, battery, image transfer time, visible delay and display stability.


## 6 · Camera and wardrobe retest

- [ ] Install both builds over the previous versions. Pair ROB-CO Link 3.7. With Even foreground and the phone unlocked, open INV → UTILS → EVEN VIEWFINDER. Test permission denial and grant. Verify an actual live preview.
- [ ] Check [camera feedback](https://github.com/frank13Gamer/Pip-link-g2/issues/16#issuecomment-7681661168). Verify OPEN CAMERA leads to its own page. Flip front to rear and back in Even and native mode, test an unavailable lens and confirm flipping during recording is blocked. Verify BACK releases the Even preview. Close the native preview on Android.
- [ ] From the ring, take a JPEG and start and stop a silent clip. Wait for the save result. Open both files and check orientation, duration and playback. Close the viewfinder and verify camera release. Check the unsaved download option with the helper stopped.
- [ ] If Even disallows capture, try NATIVE mode with the ROB-CO Link preview visible. Record which app was in front and whether ring input arrived.
- [ ] In SYSTEM → OVERSEER check display toggles, clock limits and settings shortcuts. Verify the menu is absent on G2. Grant a weekly item and an outfit. Compare Caps, ledger and Exchange before and after. Restart and verify ownership.
- [ ] Wear each outfit on STAT. Check monochrome contrast and image refresh without switching tabs. Restore Standard and verify no leftover lines or battery changes.

## 7 · Release gate

- [ ] Review microphone, location, camera and notification prompts and data flows against the [companion notes](companion.md). Verify key removal across restart and confirm no unrequested audio upload.
- [ ] Compare battery use over equal periods with GPS and RADIO enabled and disabled. Check reconnection after phone sleep and Bluetooth loss.
- [ ] Resolve or document failures. Record the tested commit and hash. Publish a release only after the owner accepts the exact tested package.

### Local build record

Clean npm install, TypeScript, Vite, progression, command and header tests and Chromium editor checks passed. All 38 Node tests passed, including image queue handling, condition migration, recovery, speech confidence safeguards, route geometry, Friday rollover, DST, timezones and delayed rewards. Chromium checks included storage exhaustion during purchase and consumption, double confirmation, migration, corrupt-save protection and buying, equipping and restoring outfits. The browser layout checks covered 320, 390 and 960 px widths. Two EvenHub CLI 0.3.1 builds matched byte for byte. The registry lookup failed, so the CLI used its bundled SDK 0.0.16 mapping to Even app 2.2.10. Recheck compatibility online before release. The packaged portrait matches the optimized PNG in the browser build. Previous checks for unchanged components follow. ROB-CO Link compiled against Android SDK 34. APK signatures v1, v2 and v3 verified. The signing certificate matches the 3.6 test APK. A real Lisbon Open-Meteo response was used to check browser rendering of all three panels. Hardware, live speech, media sessions and Google Maps remain unchecked.

SHA-256

```text
a708d4a251a878ced0b2248595ab6ad390ae3252cb2f232f11694b12a8c4d92c  pipboy-task-io.ehpk
b2206265a8ebfd5aae25d71952df8b86ac64f2605df7d5b775bfa838104f1320  android-torchbridge/ROB-CO-Link-3.7-test.apk
```

### Future versions

Use semantic versions. Increment patch for fixes, minor for new features and major for breaking changes. Keep the package ID stable. Match the versions in app.json and package.json, refresh package-lock.json, then run `npm ci`, `npm test` and `npm run pack`. The boot screen reads app.json. Compare the package hash with `sha256sum pipboy-task-io.ehpk` and update this record. Test the committed binary. If it changes, repeat validation before tagging the tested commit and attaching the same binary to a GitHub Release.
