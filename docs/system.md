# SYSTEM field guide · 0.24.0

The G2 shows the installed app version above six scrollable options. Swipe to select a row and press once to use it.

| Row | What it reports | Press |
| --- | --- | --- |
| COMPASS | Course strip setting, phone GPS state and, with a fresh fix and compass enabled, a direction or MOVE | Toggle the strip. MAP still requests location while visible. |
| OVERLAY | ON or OFF | Toggle the compact readout explained below. |
| RADIO | OFF, CONNECTING, OPEN or CLOSED for the ROB-CO Link socket | Toggle the connection. Retries back off from 5 to 60 seconds while RADIO is in use. OPEN confirms a connection only. |
| VOICE | OFFLINE · PHONE or the saved cloud microphone and provider, with NO KEY if missing | Show the phone setup hint. Start listening from the G2 menu or phone. The mode label cannot confirm microphone or helper availability. |
| STORAGE | READY before a write, SAVING during a write, SAVED on success, SAVE FAILED or LOAD FAILED | Save again. If loading failed, writes are blocked to protect the unreadable save. Restart before editing. |
| POWER | Saved profile | Cycle profiles immediately. |

## POWER MANAGEMENT

Select a profile on the phone or use POWER on G2. The choice survives restart. These are requested intervals, subject to Android, Bluetooth, device settings and G2 firmware.

| Profile | MAP browsing | Paired compass while browsing | High accuracy during guidance |
| --- | --- | --- | --- |
| STANDARD (default) | 4 s | 2 s | 1 s |
| POWER SAVER | 6 s | 3 s | 1 s |
| MAX PERFORMANCE | 2 s | 1 s | 750 ms on MAP, otherwise 1 s |

After 20 seconds below 0.5 m/s, browsing intervals double up to 10 seconds. Guidance retains location when you leave MAP, including in the background while the host permits it. Android can suspend the app. Compass requests require a visible MAP and enabled strip, with one-second requests during guidance. Google notification guidance can still query the shared helper on MAP. Weather and marker actions can request a single fix.

Previously the compass could keep GPS running outside MAP and browsing used high accuracy. Now both displays share one location session. Idle checks move from every second to every five seconds (ten in POWER SAVER), with a 30-second background interval. Active foreground timers still tick every second. POWER SAVER skips boot animation. The display queue combines pending changes, skips unchanged text and resumes with fresh content after reconnection. Background and disconnected displays pause sends. Battery impact awaits measurement.

## Why GPS FIX can appear without rotation

FIX means a position arrived in the past 30 seconds. STALE means no newer position arrived. WAIT indicates a location request in progress, SEARCH means updates started without a position, OFF means stopped and UNAVAILABLE indicates a failed location operation. Check phone location access and move outdoors. [MAP guidance](navigation.md) uses a stricter 15-second freshness limit. Standing still can leave the last position stale.

**MAG** uses the paired Android phone’s magnetic heading when available. Aim the top edge of a flat phone, or point the rear camera forward in an upright portrait mount. Nearby metal and magnetic declination can affect the reading. In SYSTEM → DISPLAY, CHECK G2 MOTION requests ten seconds of real motion samples. The [SDK](https://hub.evenrealities.com/docs/build/device-apis) documents three motion axes without a north-referenced head bearing.

Without MAG the tape shows **travel direction**. Turning your head or rotating a stationary phone does not supply GPS course. Walk straight, then turn and walk again. If the phone omits heading, Pip-Link computes bearing from successive positions separated by at least ten metres and the sum of their reported accuracy radii. Poor accuracy can require a longer walk. Course expires independently after 30 seconds. MOVE means a position is available but direction is missing. Marker distance and cardinal bearing can still work without a relative arrow.

## What OVERLAY does

Double press to hide the main HUD. With OVERLAY on, the top right can still show **! n DUE** for unfinished quests past their due time, **T** for countdown, **S** for stopwatch and **F** for focus. **(P)** means paused and **DONE** means expired. With nothing due and all clocks idle the corner stays blank. Turn OVERLAY off to hide the readout too. Double press again to restore the HUD. GPS stops when neither screen shows MAP and guidance is stopped. The overlay runs inside the app and cannot guarantee a background alarm.

## Phone controls

- **SYSTEM → DISPLAY** shows version, GPS and storage. SAVE NOW retries writes unless loading failed. HIDE or SHOW GLASSES DISPLAY changes HUD visibility. The two checkboxes mirror compass and overlay. Battery notes report phone availability and any supplied glasses or other-device percentages. The extra reading cannot identify an accessory model.
- **SYSTEM → MAPS** selects the [navigation source](navigation.md). New history and automatic rerouting are opt-in. Mapbox supports session tokens and optional encrypted storage.
- **SYSTEM → API MANAGER** centralizes Mapbox, Google Maps, OpenAI and Groq. See [service inventory and migration](services.md) before upgrading. A previously saved speech key stays with its original provider. SAVE replaces one entry. REMOVE clears only that entry. Stop active Google guidance before changing its key. Check storage status before closing. Standalone browser storage excludes these three keys. The pairing code stays in INV → UTILS.

<img src="images/keys-browser.png" width="320" alt="Chromium editor showing the three disabled API key rows">

- **SYSTEM → VOICE** offers typed input, listening, transcript and command results, Android setup, cloud opt-in, provider, microphone source, phone sample rate and optional WebView speech. See [voice setup](../README.md#voice-commands).
- **RADIO** on the phone houses its switch and reconnect control. See [ROB-CO Link requirements](companion.md). Browser editing uses separate local storage and cannot verify the G2 or host services.

## OVERSEER

Only the Even phone editor shows **SYSTEM → OVERSEER**. It is absent from the G2 menu and standalone browser editor. Toggle compass, overlay and RADIO directly. Set timer and focus minutes from 1 to 180 when both clocks are reset. Shortcuts open the existing controls for display, storage, voice, keys, pairing, camera, SPECIAL, apparel, maps, gear, counters and clocks. Android permissions and companion preferences stay in Android.

Choose a catalog entry and quantity, then **ADD TO PACK**. This grants supplies, Exchange items or outfits directly. It respects the nine-unit consumable limit and one-per-collectible limit. The save must succeed before the grant appears. It leaves Caps, ledger, perks and Friday stock unchanged. Use **GEAR** for a custom name and weight. Use STAT to put on apparel.
