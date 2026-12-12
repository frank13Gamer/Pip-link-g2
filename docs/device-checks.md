# G2 test sheet · Pip-Link 0.9.0

**Status** — Test build awaiting physical checks. [Download the G2 package](../pipboy-task-io.ehpk) using GitHub’s Download raw file action. Use the owner’s Even Hub test or beta installation workflow with that file. No local compilation is needed. The separate Android helper is optional.

Record the Even app version, G2 firmware, phone model and OS, input device, package hash, and any failing steps. Never include keys, pairing codes, raw saves or precise coordinates in issue reports.

## 1 · Startup and controls

- [ ] Confirm the startup screen reaches STAT and SYSTEM reports 0.9.0. Repeat with a press during boot.
- [ ] Try swipes, press, double press and long press from the temple and ring if available. While hidden, swipes and single presses should do nothing. Double press should restore the same tab.
- [ ] Check long quest names, dates, media titles, menus and the overlay for clipping. Note delays or dropped inputs, especially during quick tab switches.
- [ ] Use SYSTEM → VOICE to configure the provider and microphone. Try VOICE on the glasses, then LISTEN NOW with Phone mic selected. Test denied permission, silence and a live provider. Confirm the mic indicator clears after each recording. Switch providers and verify a new key is required.

## 2 · Core workflows and restart

- [ ] In STAT change a S.P.E.C.I.A.L. score. In INV check gear, a shopping item and a note. Verify each change on the phone.
- [ ] In DATA add a quest and two tasks, check one off on the glasses, then finish it on the phone. Check the final reward, completion and undo. Browse a calendar event, import an ICS file and verify its date.
- [ ] Toggle compass and overlay in SYSTEM and confirm both phone controls follow. Try MAP with location denied, grant access, move outdoors and save a marker. Confirm distance and heading after moving. Verify GPS stops when the HUD is hidden.
- [ ] Start a timer, wait for SAVED, restart the app and verify the timer, marker tracking and quest progress. Test a paused countdown too. Try empty lists.
- [ ] Start a focus timer and close the app. Reopen after expiry. Confirm one reward and no duplicate after a second restart. Background alerts are not guaranteed.

## 3 · Progression

- [ ] Swipe through the STAT pages. Verify check-ins on consecutive days, the third-day bonus, undo, and daily progress across local midnight.
- [ ] At 100 XP pick one perk on the phone. Verify its bonus on the next eligible completion. Undo a completion that drops you below the required level and check the paused state. Regain the level and verify the same choice returns.
- [ ] Verify milestone and seven-day counts after restart, including a completed task, new marker and habit.

## 4 · Optional Android integrations

- [ ] With RADIO disabled verify no Glance traffic. Enable it without Glance, then start Glance with notification access. Test play/pause, next, seek and volume. Lock the phone, disconnect and reconnect, then disable RADIO again.
- [ ] Follow the [TorchBridge instructions](../android-torchbridge/README.md). Test a wrong code, correct code and FORGET. Check the notification chime at normal volume and on silent. Test both the WebView torch and helper fallback where supported.
- [ ] Verify manual off, two-minute shutoff and stopping the Android helper while its LED is on. Check behavior with the camera busy and with the helper absent.

## 5 · Release gate

- [ ] Review microphone, location, camera and notification prompts and data flows against the [companion notes](companion.md). Verify key removal across restart and confirm no unrequested audio upload.
- [ ] Compare battery use over equal periods with GPS and RADIO enabled and disabled. Check reconnection after phone sleep and Bluetooth loss.
- [ ] Resolve or document failures. Record the tested commit and hash. Publish a release only after the owner accepts the exact tested package.

### Local build record

The 0.9.0 candidate passed a clean installation with Node 24.22.3 and npm 11.19.1, TypeScript checking, Vite production build, progression tests and the browser editor checks and two matching EvenHub CLI 0.3.1 package runs. The CLI used its bundled SDK 0.0.16 compatibility mapping to Even app 2.2.10 because the registry lookup failed. Check the mapping online before publishing. A one-minute focus session in the browser survived a reload and paid out once. Physical checks remain open.

SHA-256 of the 0.9.0 test package

```text
1dddb3a94bdf5538cf3f6036dfcc4ccb4bd55e36f629e2c08952cfe2a272af29
```

### Future versions

Use semantic versions. Increment patch for fixes, minor for new features and major for breaking changes. Keep the package ID stable. Match the versions in app.json and package.json, refresh package-lock.json, then run `npm ci`, `npm test` and `npm run pack`. The boot screen reads app.json. Compare the package hash with `sha256sum pipboy-task-io.ehpk` and update this record. Test the committed binary. If it changes, repeat validation before tagging the tested commit and attaching the same binary to a GitHub Release.
