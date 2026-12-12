# Pip-Link G2

**Pip-Boy TASK.IO** is a Fallout-inspired task manager for Even Realities G2 glasses. Plan a quest on your phone, check off steps on the glasses, and earn XP and caps when you finish.

| Pick a quest | Check off a task |
| :---: | :---: |
| ![DATA tab with Finish assignment selected above Laundry and Reply to emails](docs/images/quests.png) | ![Finish assignment at 33 percent with Outline complete and Draft selected](docs/images/tasks.png) |

*Simulated G2 displays using the app’s sample data and 576 × 288 layout. Fonts and spacing may differ on the glasses.*

## Try your first quest

1. On a fresh save, open **DATA → QUESTS** and select **Finish assignment**.
2. Press **Outline** to mark it complete. Progress jumps to 33% and the phone shows the same change.
3. Finish **Draft** and **Proofread** to complete the quest. The star marks a main quest, worth 25 XP and 25 caps. A regular quest earns 10 of each.

Completed quests leave the glasses immediately. They stay on the phone for two days before automatic deletion. You keep the rewards.

<details>
<summary>View the phone editor after completing Outline</summary>

<img src="docs/images/phone.png" width="520" alt="Phone quest editor showing the optional due date, main quest checkbox, and Outline crossed off">

On the phone, enter a title under **DATA: QUESTS**, optionally set a due time, and tap **ADD**. Use **Add task** and **+** to break the quest into steps. A quest without steps can be completed with one press.

</details>

## Navigate the glasses

**Swipe** to move, **press** to select, and **double press** to advance one tab. **Long press** hides the display. Double press to wake it. Any input skips the boot sequence.

| Tab | What you can do |
| --- | --- |
| **STAT** | Check XP, caps, open quests and daily habits. HP shows phone battery and RAD shows glasses battery when available. Press to edit S.P.E.C.I.A.L. scores. |
| **INV** | Check packed gear and weight, get clothing suggestions from the forecast, and log daily counters. Open holotapes for shopping lists, notes and utilities. |
| **DATA** | Manage quests, track daily streaks under PERKS, and browse the calendar. Select **NEXT SECTION** to cycle through them. |
| **MAP** | Save a marker and check the direction and distance back to it. |
| **RADIO** | Control playback, tracks and volume in the active Android media player through Glance Companion. |

## Voice commands

Start with **VOICE CONTROL** on the phone. Type “add a quest finish the report” and tap **RUN**. Check **DATA → QUESTS** for **Finish the report**. This tests the command parser without microphone access or an API key.

### Use the glasses or phone microphone

1. Choose OpenAI or Groq, select **Glasses mic** or **Phone mic**, enter a key from that provider, and tap **SAVE**. The source applies to both ways of starting a recording.
2. On the glasses, tap and then long press to open the menu and choose **VOICE**. Or tap **LISTEN NOW** on the phone. Allow microphone access when prompted.
3. Wait for **LISTENING**, then say one command. Recording ends after about a second of quiet or nine seconds total. Check the glasses footer or phone for the result.

| Say | What to check |
| --- | --- |
| “Complete finish the report” | The quest leaves the glasses and appears completed on the phone. |
| “Complete stretch” | The sample Stretch habit gets a check-in under PERKS. |
| “Start a timer for ten minutes” | The timer starts and the footer confirms the duration. |
| “Log water” | The Water counter increases under INV → AID. |

For a device check, try a command from the glasses menu, then switch to **Phone mic**, save, and try another with **LISTEN NOW**. Verify the change in the relevant tab after each command.

**Without a provider key**, try **PHONE SPEECH (NO KEY)** if the Even WebView supports speech recognition. Otherwise, use keyboard dictation in the command field and tap **RUN**. These options use the phone’s recognition service, which may process speech online.

**Privacy** — The app stores your API key alongside app data in Even bridge storage. It sends recorded WAV audio and the key to the selected provider for transcription, which may incur charges. Saving a different provider clears the old key. Enter the new provider’s key before listening again.

### Troubleshooting

- **Microphone unavailable or no mic audio** — Check Even app permissions, confirm the selected source, and tap **SAVE**. For the glasses, wait for the display to finish starting up and check the connection.
- **No speech heard** — Speak after **LISTENING**. If phone audio sounds incorrect, check the sample rate with your host. Glasses audio always uses 16 kHz mono PCM.
- **Check provider and API key** — Confirm the saved key belongs to the selected provider. Check quota or retry later if the provider rate-limits requests.
- **Transcription timed out** — Check network access and try again. Requests time out after 20 seconds.

## Run from source

Use Node.js 22.13+ on the 22.x line or Node.js 24, npm, and the [EvenHub CLI](https://www.npmjs.com/package/@evenrealities/evenhub-cli). For device testing, pair your G2 with the Even app and connect the phone and computer to the same Wi-Fi network.

```sh
git clone https://github.com/frank13Gamer/Pip-link-g2.git
cd Pip-link-g2
npm install
npm install -g @evenrealities/evenhub-cli
npm run dev
```

Keep Vite running. In a second terminal, generate a QR code using the **Network** URL printed by Vite. Replace the example IP with your computer’s address.

```sh
evenhub qr --url http://192.168.1.100:5173
```

Scan the code in the Even app’s developer tools. An ordinary browser can load the HTML, but the app waits for the Even App bridge to access storage, input and the glasses display.

### Build and package

| Command | Result |
| --- | --- |
| `npm run build` | Runs the TypeScript checker and builds the web app into `dist/`. |
| `npm run pack` | Rebuilds the app and packages `dist/` with [app.json](app.json) for SDK 0.0.16. Writes `pipboy-task-io.ehpk` in the project root. |

### Test voice control locally

The [browser smoke test](tests/voice.py) runs the production build with the bundled Even SDK. It simulates the native host and transcription responses, checks the uploaded audio and verifies command results. Use Python 3.10+ in a virtual environment.

```sh
npm run build
python -m pip install "playwright>=1.48"
python -m playwright install chromium
python tests/voice.py
```

No API key is needed for this test. Use the device check above to verify physical microphones and live provider access.

## Optional features and privacy

- **Location and weather** — MAP and the compass use phone location. Turn off the compass under **DISPLAY** to avoid keeping GPS active outside MAP while the display is visible. The apparel forecast sends coordinates rounded to about 1 km to Open-Meteo.
- **Calendar** — Add events manually or import an `.ics` file on the phone. Imports are snapshots. Export and import again to refresh them.
- **Android media** — Give Glance Companion notification access and start its bridge on the same phone. RADIO connects to `ws://127.0.0.1:8080`.
- **Flashlight** — Try **REQUEST UTILITY PERMISSIONS** on the phone first. If the WebView cannot control the torch, the experimental [TorchBridge helper](android-torchbridge/README.md) provides a local Android fallback on port 8081.
