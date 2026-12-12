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

## Run from source

> [!IMPORTANT]
> **Known startup issue** — The build succeeds, but the first display render can fail with `Cannot access 'voiceMsg' before initialization`. In [src/main.ts](src/main.ts), move the declarations of `voiceMsg`, `voiceUntil` and `voiceLog` above `const footerText` before testing locally. The previews here use that workaround and a simulated Even App bridge.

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

## Optional features and privacy

- **Voice commands** — In **VOICE CONTROL**, choose OpenAI or Groq, save your own API key and select a microphone. Choose **VOICE** in the glasses menu or tap **LISTEN NOW** on the phone. Try “add quest finish the report” or “start a timer for 10 minutes.” The app saves the key in local bridge storage alongside your app data and sends recorded audio to the selected provider for transcription.
- **Location and weather** — MAP and the compass use phone location. Turn off the compass under **DISPLAY** to avoid keeping GPS active outside MAP while the display is visible. The apparel forecast sends coordinates rounded to about 1 km to Open-Meteo.
- **Calendar** — Add events manually or import an `.ics` file on the phone. Imports are snapshots. Export and import again to refresh them.
- **Android media** — Give Glance Companion notification access and start its bridge on the same phone. RADIO connects to `ws://127.0.0.1:8080`.
- **Flashlight** — Try **REQUEST UTILITY PERMISSIONS** on the phone first. If the WebView cannot control the torch, the experimental [TorchBridge helper](android-torchbridge/README.md) provides a local Android fallback on port 8081.
