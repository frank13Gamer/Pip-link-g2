# Pip-Link G2

**Pip-Boy TASK.IO** is a Fallout-inspired task manager for Even Realities G2 glasses. Plan a quest on your phone, check off steps on the glasses, and earn XP and caps when you finish.

**[Download the v0.25.0 G2 test build](pipboy-task-io.ehpk)** · **[ROB-CO Link 3.10 Android APK](android-torchbridge/ROB-CO-Link-3.10-test.apk)** · [Device checklist and SHA-256](docs/device-checks.md)

The package is ready for the owner’s Even Hub testing workflow. No source build is needed. Physical G2 and live provider checks are pending.

| Open the quest log | Track individual tasks |
| :---: | :---: |
| ![Empty quest log with a radio tower above a desert trail](docs/images/quest-log.png) | ![Prepare for the trail with Pack lunch checked off and two tasks left](docs/images/quest-steps.png) |

*Screenshots from the v0.9.0 browser editor. The glasses have their own 576 × 288 layout.*

## Try your first quest

1. Open **DATA → QUESTS** on the phone. Enter “Prepare for the trail”, check **★ Main quest** and tap **+ ADD**. You can also set a due time.
2. Under the new quest, type “Pack lunch”, “Fill water bottle” and “Check the route” one at a time. Tap **+** or press Enter after each.
3. On the glasses, select the quest in **DATA → QUESTS**. Check off **Pack lunch**. Progress moves to 33%.
4. Finish the other two steps. A main quest pays 25 XP and 25 Caps before bonuses. A regular quest pays 10 of each.

Completed quests leave the glasses immediately. They stay on the phone for two days before automatic deletion. You keep the rewards.

The phone and glasses keep independent cursors, so editing a list on the phone leaves the current glasses screen in place. The **VOICE** shortcut opens **SYSTEM → VOICE**. Under **DATA → CLOCK**, start a focus session, set a countdown or record stopwatch laps. The same clocks live under **INV → HOLO → CLOCK** on the glasses.

## Navigate the glasses

**Swipe** to move, **press** to select, and **double press** to advance one tab. **Long press** hides the display. Double press to wake it. Any input skips the boot sequence.

| Tab | What you can do |
| --- | --- |
| **STAT** | Check XP, caps, open quests and daily habits. STATUS starts with phone and G2 batteries. Tap to alternate between CHARACTER STATUS (HP/RAD) and DEVICES STATUS. Swipe to review S.P.E.C.I.A.L. and edit scores on the phone. |
| **INV** | Check packed gear and weight, get clothing suggestions from the forecast, and [use AID supplies or log daily counters](docs/economy.md#inv--aid). Open [HOLO](docs/holo.md) for Signal Lock, faction archives and the Quartermaster. Find CLOCK in UTIL on G2 or UTILS on the phone. |
| **DATA** | Edit quest titles, tasks and due dates on the phone, track daily streaks under OBJECTIVES, browse the calendar, and manage LISTS and NOTES. Select **NEXT SECTION** to cycle through them. |
| **MAP** | Track markers, check GPS speed and prepare a walking or driving route. |
| **RADIO** | Control playback, tracks and volume in the active Android media player through ROB-CO Link, included in the optional phone helper. Enable RADIO in SYSTEM after pairing. |
| **SYSTEM** | Choose STANDARD, POWER SAVER or MAX PERFORMANCE under POWER MANAGEMENT. Press to toggle compass, overlay or RADIO. Check GPS, the selected voice source and provider, and storage status. Press the storage row to retry a save. [SYSTEM reference](docs/system.md) |
| **MSG** | Browse recent Beeper chats and review text replies with the [experimental Android integration](docs/messages.md). |

## Character progression

Swipe on the STAT home screen for condition, character perks, milestones, statistics, active effects and progress. Press to return home. On the phone, open **DATA → FIELD** to preview an expedition or rest. Expeditions, optional quest hazards and recovery affect game HP and RAD. Nothing here measures health.

![STAT home with character and quest counters around the owner-supplied figure with outstretched arms](docs/images/condition.png)

*STAT in Chromium at 410 px after one ruins expedition, v0.18.0. This screenshot shows the browser editor. The app loads a smaller copy of the [original attachment from issue #13](https://github.com/frank13Gamer/Pip-link-g2/issues/13#issuecomment-7665807842). The G2 uses the same full frame at 144 × 144 in monochrome. The illustration is decorative.*

- **Active effects** — Check the focus payout if you were to finish now. The total includes Scholar and the daily boost while active. READY TODAY counts unchecked habits eligible for a streak bonus. Expand **REMAINING CHECK-INS TODAY** on the phone for individual rewards. Previews use the same calculation as payouts and grant no credit.
- **Levels** — Every 100 XP grants a level and one perk point. Choose a permanent perk on the phone under **STAT → STATUS → CHARACTER PERKS**. Scout adds 5 quest XP and Saver adds 3 Caps per habit check-in from level 2. Scholar adds 5 focus XP from level 3. Each costs one point.
- **Daily objectives** — Complete a quest and check in a habit on the same local day to add 5 XP to each subsequent focus completion that day. A focus session normally pays 15 XP and 15 Caps. The daily boost stacks with Scholar.
- **Habits** — DATA → OBJECTIVES tracks daily habits separately from character perks. A check-in pays 5 XP and 5 Caps, plus 2 XP starting on day three of a streak.
- **Undo** — Reopening a quest or undoing a check-in reverses the original payout. Progression bonuses pause if the level or point budget drops below the requirement. Earlier choices retain priority. Deleting or automatically removing completed items keeps their rewards.
- **Records** — Milestones track completed quests and tasks, saved markers, best streak and focus sessions. Completion milestones reflect undo. Best streak records the highest streak reached. Statistics show totals and the last seven local calendar days. LEVEL / GAIN shows your current level and how many 100 XP thresholds the retained XP for those seven days accounts for. Undo removes the original credit. This figure can change as rewards leave the window. Existing XP and Caps carry over. New activity counts start on upgrade because older saves lack a full history.

Quest progress, settings, tracked markers, timers and focus countdowns use the Even app’s local save. Running countdowns catch up when the app reopens. The stopwatch and its laps are session-only. If SYSTEM shows a save failure, retry before closing. A load failure blocks writes to protect the previous save.

## STAT wardrobe

| NCR Ranger | Power Armor | NCR Grunt | Regulator |
| --- | --- | --- | --- |
| ![NCR Ranger](docs/images/dust.png) | ![Power Armor](docs/images/coil.png) | ![NCR Grunt](docs/images/relaySuit.png) | ![Regulator](docs/images/post.png) |

*Chromium editor captures using saved outfits from [Frankie’s artwork](https://github.com/frank13Gamer/Pip-link-g2/issues/22#issuecomment-7717753673). G2 contrast still needs checking.*

Enable **DATA → FIELD → QUEST HAZARDS** to add fictional HP and RAD risk to first completions. Rare injuries display dotted outlines until **Safe rest**. [Rules and recovery](docs/economy.md#quest-hazards).

Choose **VISIT BOS** under the STAT figure. Each outfit costs 25 Caps. Select an owned outfit under **STAT → STATUS** or choose **Standard** to remove it. The choice carries over between sessions. Outfits are cosmetic and separate from the weather recommendations in INV → APPAREL.

In the Even phone app, **SYSTEM → OVERSEER** opens [settings and item grants](docs/system.md#overseer). It can issue any catalog item, including all 24 outfits, without spending Caps.

## Spend Caps offline

Tap the Caps balance or open **INV → BOS**. The Brotherhood of Steel Quartermaster has permanent supplies and collectibles. The Wasteland Exchange replaces six offers each Friday at local midnight. Inspect an item and confirm to buy. Use **PACK** for Stimpak healing, RadAway treatment and temporary SPECIAL bonuses and **LEDGER** to review rewards and spending. Purchases stay in the existing local save. Undoing a spent reward can leave a negative balance until you earn it back. [Prices, screenshot and save rules](docs/economy.md)

## APPAREL and calendar

Swipe through **INV → APPAREL** for local conditions, the next six hours alongside four daily forecasts, and a suggested outfit. Temperature is in °F. The arrows on the first page show local sunrise and sunset. Check the phone for the complete clothing advice.

![Three monochrome panels showing a night forecast and clothing](docs/images/apparel-panels.png)

*Browser rendering of the three images sent separately to G2, using a [live Open-Meteo forecast](https://open-meteo.com/) for Lisbon on December 14, 2026. The G2 text and physical display are not pictured.*

In **DATA → CAL → CHANGE DATE**, swipe up for earlier dates or down for later dates. Press to move from day to week to month, then press again to finish.

## RADIO on Android

[Install ROB-CO Link](android-torchbridge/README.md) on the phone running Even. Tap **Enable media access**, grant Notification access, then tap **Start ROB-CO Link**. Pair the private code in **INV → UTILS** and turn on RADIO. Play a song or podcast to see the title, artist and elapsed time. Try play/pause, previous, next, ten-second seeks and volume. Controls depend on the active player. ON AIR and PAUSED show the player name. Recognized browsers display RADIO BROADCAST. Android identifies the session owner, so a site inside a different app can still show that app’s name.

This companion replaces Glance Companion and includes the former TorchBridge utilities. The phone finder, flashlight and offline speech work independently of media access.

During active guidance, open **MAP → NAVIGATOR → RADIO** for playback, track changes and available volume controls. Swipe to BACK and press to restore the following turn line. The phone has a RADIO button in Navigator during guidance.

## Messages on Android

Opt in under ROB-CO Link 3.10 and grant Beeper access. Choose **MSG → OPEN INBOX**. Typed, quick and dictated replies require review and an explicit send confirmation. [Setup, privacy and retry limits](docs/messages.md). Live Beeper validation is pending.

## Field tools and device status

The owner [reported working voice input](https://github.com/frank13Gamer/Pip-link-g2/issues/9#issuecomment-7677753812) and [working RADIO](https://github.com/frank13Gamer/Pip-link-g2/issues/11) on earlier builds. The [0.18.0 hardware checks](docs/device-checks.md) are still pending.

On the phone, select **MAP → NAVIGATOR**, choose **WALK** or **CAR**, type a place or use **SPEAK** with offline voice. “Walk to Central Park” also prepares a route. Verify the destination before tapping **OPEN GOOGLE MAPS**. That action shares the destination with Google. Favorites and recent destinations each hold eight entries in the save. Set up routes before driving.

With ROB-CO Link 3.10 paired, tap the Android notification to open Maps. On G2, choose **MAP → NAVIGATOR** for favorites, recents, start, stop and the G2 map switch. Select **VIEW GUIDANCE** to follow the route and press to return. Choose **BACK TO MAP** to reach MAP MARKERS.

[MAP setup and preview guide](docs/navigation.md) covers the new **SYSTEM → MAPS** selector. Mapbox is the default on new installs. A saved Google key preserves the Google setup. Mapbox directions stay on the phone. In **SYSTEM → MAPS**, enable independent OSM streets for Mapbox, select **Automatic OSM roads** and allow nearby requests. The phone sends area bounds to the selected Overpass server. Offline imports are optional. Select OpenStreetMap with local OSRM for turns on G2. TomTom and MapTiler are listed as unavailable. Selecting a saved place requests a preview, which may share your location and incur charges. Choose START separately. New recents require opt-in.

For the flashlight, finder and native camera, pair ROB-CO Link 3.10 in **INV → UTILS**. Loud finder is opt-in. Turn off the flashlight before capture.

1. Open **INV → UTILITIES → OPEN CAMERA** on G2. Unlock Android and open the ROB-CO Link camera from the notification or the helper. Grant camera permission and keep the preview visible.
2. Choose **FLIP CAMERA** before recording. Use **TAKE PHOTO** or **START VIDEO** and **STOP VIDEO**. Check the files on Android. Video is silent.
3. BACK leaves the G2 controls. Close the native preview on Android. Android may suspend ring input while the helper is in front.

## Voice commands

Start with **SYSTEM → VOICE** on the phone. Type “add a quest finish the report” and tap **RUN**. Check **DATA → QUESTS** for **Finish the report**. This tests the command parser without microphone access or an API key.

### Offline push-to-talk

1. Install the [ROB-CO Link 3.10 test APK](android-torchbridge/ROB-CO-Link-3.10-test.apk) on the Android phone running Even. This path requires Android 12 or newer with on-device US English recognition. Download the language pack before going offline.
2. [Pair the helper](android-torchbridge/README.md) in **INV → UTILS**. In ROB-CO Link tap **Enable offline voice** and allow microphone access. Leave **Use cloud transcription** unchecked. Tap **SAVE** after changing modes.
3. In Even tap **LISTEN NOW** or open the G2 menu and choose **VOICE**. Wait for **LISTENING** and speak one command into the **phone**. The glasses can start the request. The helper listens once and returns the transcript locally. There is no wake word or automatic cloud fallback.

| Try saying | Expected result |
| --- | --- |
| “Open STAT”, “Open inventory”, “Open quests”, “Open radio” | Navigate to the requested screen. |
| “Open holo clock”, “Open notes”, “Open list”, “Open map navigator” | Open a section. Notes and lists open in DATA. |
| “Add gear camping mat”, “Mark gear camping mat”, “Unpack gear camping mat” | Add a zero-ounce packing entry and change its packed state. The WEAPONS tab name also works as an alias for gear. |
| “Add aid stretch”, “Mark aid stretch” | Create a daily counter with target one. Voice stops at the target. |
| “Add compass marker called camp” | Save the current location if GPS is available. |
| “Open favorites”, “Use favorite home”, “Start navigation”, “Show 3D map”, “Stop navigation” | Choose a saved place and control guidance. New route requests can share precise location with the selected provider and incur charges. |
| “Close app” | Request exit from Even. Finish saving and close the viewfinder and flashlight first. |
| “Add quest pack lunch” | Add Pack lunch to DATA. |
| “Complete quest pack lunch” | Mark the matching quest complete. |
| “Start a timer for five minutes” | Start a countdown. |
| “Show my status”, “How many quests do I have?” | Check status or the open quest count. |

Commands run immediately. Check the transcript for the result or the reason a request was blocked. Use unique names. A low speech score alone no longer blocks routine commands. Uncertain completion needs an exact unique name. Uncertain deletion, camera capture, timer reset, alarm and generic selection stay blocked. Ambiguous targets, bulk deletion and deleting a list or quest with children can block changes. Keep permanent character perk purchases on the phone.

- Try “Add objective stretch”, “Complete objective stretch”, “Add event lunch tomorrow” or “Delete event lunch”. Spoken events are all-day entries.
- Try “Add list groceries”, “Add item apples to list groceries”, then “Complete item apples”. Use “Open objectives” for habits and “Open perks” for character bonuses.
- Try “Compass on”, “Overlay off”, “Open utilities”, “Open camera” and “Take photo”.

If recognition fails, check permission, language pack, pairing and the running helper. Typed commands and ordinary controls remain available. The [command tests](tests/commands.mjs) cover local parsing and aliases.

### Optional online services

To use the glasses microphone or cloud phone audio, enable **Use cloud transcription**, choose OpenAI or Groq and a microphone, tap **SAVE** and add that provider’s key in **SYSTEM → API MANAGER**. Existing keys alone do not enable cloud mode. Even bridge storage holds the key with your app data. The selected provider receives the key and recorded WAV audio and may charge for transcription. Pip-Link does not save raw audio. Switching providers retains each provider’s key separately. Use **REMOVE** beside a key to forget it. Choose ENCRYPT to protect each legacy key. [API Manager setup and recovery](docs/services.md) explains how to unlock after restarting. For microphone errors check Even permissions and the G2 connection. Check the phone sample rate if phone audio sounds incorrect.

**Optional WebView speech** and keyboard dictation use the phone’s own services and may transmit audio online. Use typed input if you need offline entry on an unsupported device.

## Run from source

Use Node.js 22.13+ on the 22.x line or Node.js 24, npm, and the [EvenHub CLI](https://www.npmjs.com/package/@evenrealities/evenhub-cli) installed by `npm ci`. For device testing, pair your G2 with the Even app and connect the phone and computer to the same Wi-Fi network.

```sh
git clone https://github.com/frank13Gamer/Pip-link-g2.git
cd Pip-link-g2
npm ci
npm run dev
```

Keep Vite running. In a second terminal, generate a QR code using the **Network** URL printed by Vite. Replace the example IP with your computer’s address.

```sh
npx evenhub qr --url http://192.168.1.100:5173
```

Scan the code in the Even app’s developer tools. Opening the page in a regular browser shows **BROWSER ONLY**. The editor saves quests, timers and progress in that browser’s local storage. These entries stay separate from the Even app. Glasses controls, pairing and provider credentials require the Even app. The status line only shows **G2 CONNECTED** when reported by the SDK.

### Build and package

| Command | Result |
| --- | --- |
| `npm run build` | Runs the TypeScript checker and builds the web app into `dist/`. |
| `npm run pack` | Rebuilds the app and packages `dist/` with [app.json](app.json) for SDK 0.0.16. Writes `pipboy-task-io.ehpk` in the project root. |

### Run the browser tests

Use Python 3.10+ in a virtual environment. The [browser checks](tests/core.py) serve the built files on loopback, enter quests and habits, check storage across reloads and measure the layout at three widths. [Progression checks](tests/progression.mjs) exercise reward, undo and perk rules. Neither check needs device access or credentials.

```sh
python -m pip install "playwright>=1.48"
python -m playwright install chromium
npm test
```

Use the [owner checklist](docs/device-checks.md) to validate the actual G2, live transcription, media and Android utilities.

## Optional features and privacy

- **Location and weather** — Continuous location runs while MAP is visible or navigation is active. Stop guidance and leave MAP on both displays to end tracking. The apparel forecast sends coordinates rounded to about 1 km to Open-Meteo.
- **Calendar** — Add events manually or import an `.ics` file on the phone. Imports are snapshots. Export and import again to refresh them.
- **Android media** — RADIO defaults to off. Pair ROB-CO Link in **INV → UTILS** using its 12-character code, enable Notification access in Android settings, start ROB-CO Link, then enable RADIO. This Pip-Link build uses the ROB-CO Link protocol on `ws://127.0.0.1:8082`.
