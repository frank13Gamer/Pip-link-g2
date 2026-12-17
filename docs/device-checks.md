# G2 test sheet · Pip-Link 0.27.1

**Status** — v0.27.1 G2 package built and awaiting physical checks. [Download the G2 package](../pipboy-task-io.ehpk) using GitHub’s Download raw file action. Use the owner’s Even Hub test or beta installation workflow with that file. No local compilation is needed. The separate Android helper is optional.

Record the Even app version, G2 firmware, phone model and OS, input device, package hash, and any failing steps. Never include keys, pairing codes, raw saves or precise coordinates in issue reports.

## 0.27.1 · Checks for Frankie

- [ ] [#53 route line](https://github.com/frank13Gamer/Pip-link-g2/issues/53#issuecomment-7814540846). As a passenger or pedestrian, start a familiar route. Check the top-right turn and distance above the full line. Verify the left column, Google Maps credit and RADIO fit. Switch to TURNS ONLY and back.
- [ ] Check that the chevron moves toward the flag with fresh fixes. At rest, watch the map timing indicator for unnecessary sends. Check GPS loss, off-route cursor removal, manual and automatic recalculation, arrival check, reconnect and STOP. Compare with the phone’s geographic map. Report lag or clipping without sharing locations.

## 0.27.0 · Regression checks

- [ ] [#51](https://github.com/frank13Gamer/Pip-link-g2/issues/51#issuecomment-7811883203). Upgrade the helper to 3.12 (16). Record Beeper version, permissions and LAST SEND categories only. Send one agreed reply with Unicode and reserved punctuation. Verify exact text, recipient and count in Beeper. On failure inspect CHECK LAST SEND and refresh the original chat. Retry only a confirmed rejection. Verify denied SEND still permits reading and the draft survives. See the [audit](messages.md#provider-audit-for-51).
- [ ] [#18](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7810811910). Check Navigator order, swipe through ambiguous G2 results and select one. Verify a saved favorite and opted-in recent start the exact destination after restart. Check legacy selection, GPS loss, turn readability, RADIO on press, double tap back and STOP.

## 0.26.1 · Regression checks

- [ ] [#53](https://github.com/frank13Gamer/Pip-link-g2/issues/53) and [#18](https://github.com/frank13Gamer/Pip-link-g2/issues/18). Preview two same-name markers separately, then try an ambiguous Google search and select one result. Switch CAR → WALK → CAR each time. Check the selected label on phone and G2, marker coordinates, BACK destination and external handoff. Confirm each change requires a fresh preview before START. During guidance, verify a mode change prompts you to stop. Edit the destination and check that the previous label and link disappear.

## 0.26.0 · Regression checks

- [ ] [#51](https://github.com/frank13Gamer/Pip-link-g2/issues/51#issuecomment-7776972504) and #38. Install ROB-CO Link 3.12 (16) over 3.11. Record Beeper version and READ/SEND separately. Send one agreed test reply, inspect LAST SEND and verify the actual recipient and single message in Beeper. Check revoked access and draft recovery. Never share the conversation or IDs.
- [ ] [#55](https://github.com/frank13Gamer/Pip-link-g2/issues/55) and #47. Upgrade a save with perks. Check Level 4–10 gates, paused and resumed effects, G2 pagination, NEXT SECTION before UNPACK ALL, and all five UTIL controls without a footer. Review, cancel, reload and confirm a mission. Verify one supply history entry for a hit and no repeated grants after quest undo.
- [ ] [#53](https://github.com/frank13Gamer/Pip-link-g2/issues/53), #18 and #39. Follow [Google setup](navigation.md). Try an ambiguous search, change it quickly and choose the correct result. Verify preview before start, both travel modes, errors, GPS loss, off-route timing, arrival, attribution and optional RADIO. Check G2 diagram updates, lag, turns-only mode and reconnect. No geographic G2 map is included.

## 0.24.0 · Permission and map checks

- [ ] Install both builds. Follow the [Beeper audit](messages.md#diagnosing-a-reply-in-312) and record installed versions and READ/SEND separately. Deny SEND and read a chat. Grant SEND, reopen from inbox and send one agreed test reply. Check the recipient and count. Revoke access between review and send. Verify safe errors and draft recovery. Check Beeper before retrying any uncertain send.
- [ ] Follow [API Manager migration](services.md). Check legacy keys, blank replacement, encryption, restart, wrong passphrase, unlock and test with restricted credentials. Check cancellation and removal with disposable keys. Reopen to verify deletion. Test offline voice, camera, weather and RADIO.

## 1 · Startup and controls

- [ ] Confirm the startup screen reaches STAT and SYSTEM reports 0.27.1. Repeat with a press during boot.
- [ ] Try swipes, press, double press and long press from the temple and ring if available. While hidden, swipes and single presses should do nothing. Double press should restore the same tab.
- [ ] Check long quest names, dates, media titles, menus and the overlay for clipping. Note delays or dropped inputs, especially during quick tab switches.
- [ ] Cycle all seven tabs. Confirm every label stays visible without scrolling, the selection moves and the right-hand date and clock fit.
- [ ] Follow the [SYSTEM guide](system.md). Hide with a running timer and a due quest, toggle overlay and retry. Outdoors check GPS FIX, MOVE and changing course while walking and turning. Pause for 30 seconds and compare GPS and heading freshness.
- [ ] Install the [ROB-CO Link 3.12 test APK](../android-torchbridge/ROB-CO-Link-3.12-test.apk) and US English speech pack on Android 12+. Pair and enable offline voice. Disable mobile data and Wi-Fi, keep Bluetooth on and leave cloud off. Test LISTEN NOW and the G2 VOICE menu using the phone mic. Try the [command list](../README.md#offline-push-to-talk), verify phone and HUD results and restart to check persistence.
- [ ] Try duplicate names, a bulk delete and deleting a nonempty list. Verify an explanation and no data loss. Check immediate execution for a unique target and toggle overlay by voice. Test silence, denied mic permission and a stopped helper. Check that the microphone releases, manual entry still works and cloud stays off.
- [ ] Only if opting in with a live provider, check both microphones and key isolation when switching providers. Remove the key and explicitly disable cloud mode before testing offline after restart.

## 2 · Core workflows and restart

- [ ] Before upgrading, note tracker goals and counts. Check INV → AID → SURVIVAL TRACKERS after restart. Log a drink and verify no Caps, supplies or game condition change.
- [ ] Buy Buffout, review it in CHEMS, confirm twice quickly and verify one dose and one use in DATA → FIELD. Check STAT and G2, restart and verify expiry at 30 minutes. Check that Purified Water cannot be consumed and a full-health Stimpak stays in the pack.

- [ ] On the phone change a S.P.E.C.I.A.L. score and verify it on G2. Check gear in INV, then a shopping item and a note in DATA. Verify each change on the phone.
- [ ] In DATA add a quest and two tasks, check one off on the glasses, then finish it on the phone. Check the final reward, completion and undo. Browse a calendar event, import an ICS file and verify its date.
- [ ] Toggle compass and overlay in SYSTEM and confirm both phone controls follow. Try MAP with location denied, grant access, move outdoors and save a marker. Confirm distance and heading after moving. Verify GPS stops after STOP with both MAP views closed.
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

- [ ] Install [ROB-CO Link 3.12](../android-torchbridge/ROB-CO-Link-3.12-test.apk). If upgrading from the 2.1 test build, verify the code survives and the launcher shows the new name. Stop any separately installed 3.0 bridge.
- [ ] Start without Notification access. Verify utilities work independently. Grant media access, start music, pair in INV → UTILS and enable RADIO. Compare title, artist, progress and duration across Android, Even and G2.
- [ ] Test pause/resume, next/previous, ±10 seconds, a faster podcast and both volume buttons. Try an unsupported control and verify RADIO stays connected. Switch players, stop playback, lock and wake the phone.
- [ ] Revoke media access and verify old metadata clears. Try FORGET and verify RADIO disconnects. Pair again and stop the bridge to check shutdown.
- [ ] Follow the [ROB-CO Link instructions](../android-torchbridge/README.md). Test a wrong code, correct code and FORGET. Check alarm audio on silent, then opt into loud mode with DND access. Check volume and DND restoration after eight seconds and early service stop.
- [ ] Rotate a stationary phone with the helper connected. Check MAG and the ten-second G2 motion diagnostic. Stop the helper and check GPS fallback.
- [ ] As a passenger or pedestrian, try both route modes, spoken places, favorites, recents and speed. Compare HUD turns with live Google Maps notifications with sharing off and on. Check for stale directions after stopping navigation.
- [ ] Test camera denial, then unlock and open the preview. Use the ring and voice for photo, start and stop. Verify saved files, orientation, silent playback and stopping on exit. Test both the WebView torch and helper fallback where supported.
- [ ] Verify manual off, two-minute shutoff and stopping the Android helper while its LED is on. Check behavior with the camera busy and with the helper absent.

## 0.23.0 · [FIELD and inventory](https://github.com/frank13Gamer/Pip-link-g2/issues/47)

- [ ] Compare a mission preview with the confirmed drop, AID stack and supply history. Enable hazards and retry a completed task after undo. Check for duplicate awards and test a full stack.
- [ ] Edit a rewarded quest and its task, change then clear the deadline and restart. Check completion and Caps.
- [ ] Open CLOCK from UTIL on G2 and UTILS on phone. Wrap APPAREL both ways, try UNPACK ALL on test gear and check VOICE appears last.

## 0.23.0 · [Power management](https://github.com/frank13Gamer/Pip-link-g2/issues/48)

- [ ] Cycle all profiles during guidance, leave MAP, background and restore, disconnect and reconnect G2. Check fresh instructions, timer, notifications, media controls and profile persistence. Confirm location ends after STOP and leaving both MAP views.
- [ ] Compare 0.22.2 with each new profile over equal idle, MAP, guidance and background periods under matching conditions. Record Android battery usage or capture `adb shell dumpsys batterystats` before and after each run. Compare GPS time, wakeups, Bluetooth activity and missed turns. Note other Even app activity that could affect attribution.

## 0.22.1 · Inbox and responsiveness

- [ ] Compare cold start, quest editing and rapid tab changes against 0.22.0 with the same save. Try [MSG](https://github.com/frank13Gamer/Pip-link-g2/issues/38#issuecomment-7719049320) settings without opening the inbox. Verify no chat data appears.
- [ ] Choose OPEN INBOX, then open a conversation. Leave MSG on both screens while loading, wait a minute and return. Expect OPEN INBOX and no old preview. Repeat with optional checks enabled and with the page backgrounded. Check that an unsent draft stays tied to its chat and requires a fresh review.
- [ ] Start a countdown and leave CLOCK. Check expiry, then revisit HOLO, BOS and AID after a purchase. Verify current stock and balance, RADIO playback and map controls.

## 0.22.0 · Provider and character checks

- [ ] Open two identically named markers, a recent and a favorite from both displays. Check correct coordinates, preview only, return, edit, explicit start, stop and provider-switch guard. Test weak GPS, background, quota, offline, opt-in rerouting and arrival as a passenger.
- [ ] Check [24 outfits](https://github.com/frank13Gamer/Pip-link-g2/issues/22#issuecomment-7717753673), especially the four legacy IDs and restart. With [quest hazards](https://github.com/frank13Gamer/Pip-link-g2/issues/22#issuecomment-7717843696) off, complete an ordinary quest. Enable hazards and check history, undo, recheck, dotted outlines on injury and Safe rest restoring the chosen outfit. Compare device readings separately.

## 0.21.0 · [HOLO and DATA](https://github.com/frank13Gamer/Pip-link-g2/issues/41)

- [ ] Upgrade over 0.20.0 with lists, checked notes and mixed item states. Compare order, text, Caps and quests in DATA. Edit on phone, cycle items and notes on G2, restart twice and check for loss or duplication.
- [ ] With internet off, verify CAL → LISTS → NOTES → QUESTS and voice or typed shortcuts. Check NEXT SECTION, BACK, long names and an empty list. Verify HOLO → CLOCK, BOS and the next INV section.
- [ ] Play [Signal Lock](holo.md) at each level with real G2 input. Check wrapping, likeness, sweep, pause, loss, win and saved best after restart.
- [ ] Earn one archive, buy another and win its challenge. Try repeated presses, insufficient funds and cancel. Verify one copy per tape, one debit per purchase and zero Caps spent on earned tapes. Page through every source and summary offline. Record actual results before sign-off.

## 0.20.0 field checks

- [ ] Upgrade both packages and verify saved data and all seven tabs. Check [MSG](https://github.com/frank13Gamer/Pip-link-g2/issues/38) with Beeper missing, disabled, read-only and authorized. Revoke permissions and stop the bridge while viewing a chat. Check stale warnings, empty chats, long text and unread ordering across networks.
- [ ] Test all preview modes, optional refresh and saved templates. Use a consenting test recipient. Review and cancel typed, quick and dictated drafts. Confirm once, try repeat taps and check Beeper for one message. Interrupt a send, check the draft and verify the room before any retry.
- [ ] For [MAP RADIO](https://github.com/frank13Gamer/Pip-link-g2/issues/39), verify no panel in preview. As a passenger, start guidance, open and close RADIO rapidly, compare track and volume with the standalone section and check unsupported actions and disconnects. Measure lag and verify the next turn, route and ETA stay readable. Test arrival, recalculation, STOP and turns only.

## 0.19.0 field checks

- [ ] For [STAT](https://github.com/frank13Gamer/Pip-link-g2/issues/32#issuecomment-7685501160), verify STATUS shows batteries, then tap for CHARACTER STATUS and DEVICES STATUS. Check that scores can only be edited on the phone.
- [ ] In SYSTEM → API MANAGER verify migration of a saved speech key, per-provider SAVE and REMOVE across restarts and no keys displayed. Check Android handoff without a key.

## 0.18.0 field checks

- [ ] For [APPAREL](https://github.com/frank13Gamer/Pip-link-g2/issues/32#issuecomment-7684660207), swipe rapidly across all three forecast panels during an update. Switch to STAT and back while images load. Check response time, final panel, portrait and stale images. Repeat during RADIO playback.
- [ ] For [character condition](https://github.com/frank13Gamer/Pip-link-g2/issues/22), upgrade with an existing save. Compare quests, Caps, inventory, perks and objectives. Check STAT starts at 100 HP and 0 RAD. Verify DEVICE STATUS separately against phone and G2 batteries.
- [ ] Review and cancel a ruins expedition, then confirm two. Expect 60/75 HP and 60 RAD. Check the result on G2 and after restart. Use RadAway for 10 RAD and 60/100 HP, then a Stimpak for 95 HP. Confirm one item per use. Reach zero HP and recover with free rest.
- [ ] Confirm Buffout raises STR and END and Mentats raises INT and CHA. Check expiration across restart and verify battery readings remain independent.

## Earlier regression checks

- [ ] Compare [APPAREL](https://github.com/frank13Gamer/Pip-link-g2/issues/32) with local conditions. Swipe through all three pages and check the hourly icons, sunrise, sunset, clothing and legibility. Retry after network loss.
- [ ] Verify [CAL](https://github.com/frank13Gamer/Pip-link-g2/issues/33) up moves left and down moves right for day, week and month. Check month boundaries.
- [ ] Switch [RADIO](https://github.com/frank13Gamer/Pip-link-g2/issues/34) between YouTube, YouTube Music, Spotify, Apple Music and a browser. Check ON AIR and PAUSED on both displays.
- [ ] Try [voice commands](https://github.com/frank13Gamer/Pip-link-g2/issues/9#issuecomment-7683438802) for gear, AID, a GPS marker, Clock, Notes, LIST, Route and app exit. Check saves after reopening.
- [ ] Check [MAP](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7683287416) favorites and recents including empty lists and the last entry. Test selection, preview, start and stop. Check street and highway zoom on the optional phone map.

## 5 · Quartermaster and MAP

- [ ] Upgrade over the previous build. Verify Caps, XP, quests, OBJECTIVES and CHARACTER PERKS. Disable network access. Finish a quest, tap Caps and check the ledger credit.
- [ ] Open INV → HOLO → BOS QUARTERMASTER on G2. Check scrolling, price, ownership, cancel and confirm. Try rapid presses, verify one receipt, restart and compare PACK and balance on both displays.
- [ ] Use a temporary SPECIAL boost, restart and check expiry after 30 minutes. Confirm base SPECIAL and HP/RAD readings are unaffected. Check insufficient funds and undo after spending.
- [ ] Compare the same six Exchange slots across restarts. Check Friday rollover, removal of old listings and retention of purchases.
- [ ] Compare [Route feedback](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7681802930) with G2 and phone. Switch between Navigator and Markers during guidance. Check the first and last saved markers, return to guidance and confirm the next two turns, clock, trip details and attribution fit alongside the wider schematic. Check GPS loss hides the route.
- [ ] In MAP try an address with spaces and a saved coordinate. Tap the Android notification, confirm the destination and verify turn text with sharing enabled. Check denied notifications too.
- [ ] Recheck [heard but unclear](https://github.com/frank13Gamer/Pip-link-g2/issues/9#issuecomment-7680385191) with a routine command and verify the actual change. Check duplicate names and low-confidence destructive requests remain blocked.
- [ ] Follow the [MAP guide](navigation.md). Test installed Maps and browser fallback, marker view, favorites, recents and voice. If opting into billable routes, test walking and passenger-operated driving. Switch 2D and tilted views without losing progress. Compare steps, distance, speed, ETA and position on both displays.
- [ ] Check GPS loss and recovery, missing heading, recalculation, arrival, background and resume, network loss, quota and billing errors, STOP and key removal. Confirm attribution and warnings. Measure phone CPU, memory, battery, image transfer time, visible delay and display stability.


## 6 · Camera and wardrobe retest

- [ ] Install both builds over the previous versions. Pair ROB-CO Link 3.12. Check [native camera](https://github.com/frank13Gamer/Pip-link-g2/issues/16#issuecomment-7685137616) under INV → UTILITIES after HOLO. Confirm no mode selector or permission probe. Test denial, notification, grant and live Android preview.
- [ ] Keep the native camera visible. Try ring input, flip lenses, take a photo and record a silent clip. Verify the files, orientation and playback. Confirm BACK returns to utilities and close the camera on Android. Report any suspended input.
- [ ] Wear each outfit on STAT. Check monochrome contrast and image refresh without switching tabs. Restore Standard and verify no leftover lines or battery changes.

## 7 · Release gate

- [ ] Review microphone, location, camera and notification prompts and data flows against the [companion notes](companion.md). Verify key removal across restart and confirm no unrequested audio upload.
- [ ] Compare battery use over equal periods with GPS and RADIO enabled and disabled. Check reconnection after phone sleep and Bluetooth loss.
- [ ] Resolve or document failures. Record the tested commit and hash. Publish a release only after the owner accepts the exact tested package.

### Local build record

Clean install, TypeScript/Vite, 66 passing Node tests and Chromium editor checks. The unchanged Android 3.12 build previously passed Kotlin policy checks and signature verification against 3.11. Live Google calls, Android messaging, phone pairing and physical G2 behavior remain unverified.

SHA-256

```text
8e085c842bdd7586820962eec4da18be71e6a92c8f9d04fa2ac0e4d97560e415  pipboy-task-io.ehpk
29a47488c487d6757fa24c2433ee61f1abd8719eaf602f4be5b37c412d808b97  android-torchbridge/ROB-CO-Link-3.12-test.apk
```

### Future versions

Use semantic versions. Increment patch for fixes, minor for new features and major for breaking changes. Keep the package ID stable. Match the versions in app.json and package.json, refresh package-lock.json, then run `npm ci`, `npm test` and `npm run pack`. The boot screen reads app.json. Compare the package hash with `sha256sum pipboy-task-io.ehpk` and update this record. Test the committed binary. If it changes, repeat validation before tagging the tested commit and attaching the same binary to a GitHub Release.
