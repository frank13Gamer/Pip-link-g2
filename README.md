# Pip-Link G2

**Pip-Boy TASK.IO** is a Fallout-inspired task manager for Even Realities G2 glasses. Plan a quest on your phone, check off steps on the glasses, and earn XP and caps when you finish.

**[Download the v0.9.0 G2 test build](pipboy-task-io.ehpk)** · [Device checklist and SHA-256](docs/device-checks.md)

The package is ready for the owner’s Even Hub testing workflow. No source build is needed. Physical G2 and live provider checks are pending.

| Open the quest log | Track individual tasks |
| :---: | :---: |
| ![Empty quest log with a radio tower above a desert trail](docs/images/quest-log.png) | ![Prepare for the trail with Pack lunch checked off and two tasks left](docs/images/quest-steps.png) |

*Screenshots from the running browser editor. The glasses have their own 576 × 288 layout.*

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
| **STAT** | Check XP, caps, open quests and daily habits. HP shows phone battery and RAD shows glasses battery when available. Press to edit S.P.E.C.I.A.L. scores or swipe for character pages. |
| **INV** | Check packed gear and weight, get clothing suggestions from the forecast, and log daily counters. Open holotapes for shopping lists, notes and utilities. |
| **DATA** | Manage quests, track daily streaks under PERKS, and browse the calendar. Select **NEXT SECTION** to cycle through them. |
| **MAP** | Save a marker and check the direction and distance back to it. |
| **RADIO** | Control playback, tracks and volume in the active Android media player through Glance Companion. Enable RADIO first in SYSTEM. |
| **SYSTEM** | Press to toggle compass, overlay or RADIO. Check GPS, the selected voice source and provider, and storage status. Press the storage row to retry a save. |

## Character progression

Swipe on the STAT home screen for condition, character perks, milestones and statistics. Press to return home. These are fictional game effects. HP and RAD indicate battery charge. Nothing here measures health.

- **Levels** — Every 100 XP grants a level and one perk point. Choose a permanent perk on the phone under **STAT · CHARACTER**. Scout adds 5 quest XP and Saver adds 3 Caps per habit check-in from level 2. Scholar adds 5 focus XP from level 3. Each costs one point.
- **Daily objectives** — Complete a quest and check in a habit on the same local day to add 5 XP to each subsequent focus completion that day. A focus session normally pays 15 XP and 15 Caps. The daily boost stacks with Scholar.
- **Habits** — DATA → PERKS tracks daily habits separately from character perks. A check-in pays 5 XP and 5 Caps, plus 2 XP starting on day three of a streak.
- **Undo** — Reopening a quest or undoing a check-in reverses the original payout. Progression bonuses pause if the level or point budget drops below the requirement. Earlier choices retain priority. Deleting or automatically removing completed items keeps their rewards.
- **Records** — Milestones track completed quests and tasks, saved markers, best streak and focus sessions. Completion milestones reflect undo. Best streak records the highest streak reached. Statistics show totals and the last seven local calendar days. Existing XP and Caps carry over. New activity counts start on upgrade because older saves lack a full history.

Quest progress, settings, tracked markers, timers and focus countdowns use the Even app’s local save. Running countdowns catch up when the app reopens. The stopwatch and its laps are session-only. If SYSTEM shows a save failure, retry before closing. A load failure blocks writes to protect the previous save.

## Voice commands

Start with **SYSTEM → VOICE** on the phone. Type “add a quest finish the report” and tap **RUN**. Check **DATA → QUESTS** for **Finish the report**. This tests the command parser without microphone access or an API key.

### Use the glasses or phone microphone

1. Choose OpenAI or Groq, select **Glasses mic** or **Phone mic**, enter a key from that provider, and tap **SAVE**. The source applies to both ways of starting a recording.
2. On the glasses, tap and then long press to open the menu and choose **VOICE**. Or tap **LISTEN NOW** on the phone. Allow microphone access when prompted.
3. Wait for **LISTENING**, then say one command. Recording ends after about a second of quiet or nine seconds total. Check the glasses footer or phone for the result.

| Say | What to check |
| --- | --- |
| “Complete finish the report” | The quest leaves the glasses and appears completed on the phone. |
| “Complete stretch” | Check in a habit named Stretch. Add it under DATA → PERKS first. |
| “Start a timer for ten minutes” | The timer starts and the footer confirms the duration. |
| “Log water” | The Water counter increases under INV → AID. |

For a device check, try a command from the glasses menu, then switch to **Phone mic**, save, and try another with **LISTEN NOW**. Verify the change in the relevant tab after each command.

**Without a provider key**, try **PHONE SPEECH (NO KEY)** if the Even WebView supports speech recognition. Otherwise, use keyboard dictation in the command field and tap **RUN**. These options use the phone’s recognition service, which may process speech online.

**Privacy** — The app stores your API key alongside app data in Even bridge storage. It sends recorded WAV audio and the key to the selected provider for transcription, which may incur charges. Saving a different provider clears the old key. Enter the new provider’s key before listening again. Use **REMOVE SAVED KEY** to forget the current key.

### Troubleshooting

- **Microphone unavailable or no mic audio** — Check Even app permissions, confirm the selected source, and tap **SAVE**. For the glasses, wait for the display to finish starting up and check the connection.
- **No speech heard** — Speak after **LISTENING**. If phone audio sounds incorrect, check the sample rate with your host. Glasses audio always uses 16 kHz mono PCM.
- **Check provider and API key** — Confirm the saved key belongs to the selected provider. Check quota or retry later if the provider rate-limits requests.
- **Transcription timed out** — Check network access and try again. Requests time out after 20 seconds.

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

- **Location and weather** — MAP and the compass use phone location. Turn off the compass under **SYSTEM** to avoid keeping GPS active outside MAP while the display is visible. The apparel forecast sends coordinates rounded to about 1 km to Open-Meteo.
- **Calendar** — Add events manually or import an `.ics` file on the phone. Imports are snapshots. Export and import again to refresh them.
- **Android media** — RADIO defaults to off. Enable it in SYSTEM. Give Glance Companion notification access and start its bridge on the same phone. RADIO connects to `ws://127.0.0.1:8080`.
- **Flashlight** — In **INV → UTILS**, try **REQUEST UTILITY PERMISSIONS** on the phone first. If the WebView cannot control the torch, the experimental [TorchBridge helper](android-torchbridge/README.md) provides a paired Android fallback on port 8081. The helper also supports **FIND PHONE**. See [companion permissions and networking](docs/companion.md).
