# MAP field guide · experimental

Set up before moving. Check the destination, route warnings and local conditions. Walking directions can miss safe paths. Follow posted signs. Have a passenger operate the display during driving tests.

## Select a page

Open MAP on G2, swipe to NAVIGATOR or MAP MARKERS and press. Choose VIEW GUIDANCE under NAVIGATOR. Press on the guidance screen to return to NAVIGATOR, then use BACK TO MAP. Choose MAP MENU above MARK HERE in the marker list to return. Switching pages keeps the route. The phone has independent Navigator and Markers tabs. Tap the star on a recent destination to save it.

FAVORITES and RECENT on G2 follow the phone order. Select a destination to replace the current route without sending a request. Verify the destination, press to return to NAVIGATOR and select START / RECALCULATE. STOP NAVIGATION also unloads the phone map. These actions are available by voice, including “Use favorite home”, “Preview route” and “Recalculate route”.

With the optional Google road map loaded, use STREETS for local roads or HIGHWAYS for a wider area. These adjust zoom, without changing the route. Road coverage and labels depend on the provider. Google street imagery stays in the phone renderer. G2 shows the route schematic pending a permitted road renderer and attribution checks. Switch G2 MAP off under NAVIGATOR or tap G2 · ROUTE + TURNS on the phone for turns alone. This preference survives restart.

<img src="images/navigator-browser.png" alt="Green Navigator page in the browser editor with car, walking and voice controls" width="320">

*Browser editor at 390 px. Device actions are disabled. The screen shows no live location or route.*

## Choose a source

- **No key** — Save markers, check speed or use OPEN GOOGLE MAPS. With ROB-CO Link 3.9, tap the Android notification. Try the browser link if needed. Optional navigation notification sharing supplies fallback text when no in-app route is running.
- **Phone roads** — Enable Maps JavaScript API and Routes API with billing. Use a separate browser key restricted to these APIs and the approved website referrer. Save the key in SYSTEM → KEYS. Choose LOAD ROAD MAP in NAVIGATOR, or load it with PREVIEW or START. ROB-CO Link 3.9 no longer requests a separate key. The sandbox may omit the referrer. If restrictions fail, leave them in place and use another source. The phone needs a compatible WebView, allowed Google origins and WebGL for vector tilt. Check actual tilt in the status line. Raster rendering may stay flat.

The current build supports driving and walking. It does not request live traffic, Places search, individual map tiles or Google Cloud speech. SPEAK uses the Android offline recognizer. Set quotas and billing alerts before testing. Browser keys are visible to clients. Never commit or share keys. Loading the phone map sends location to Google. New routes send precise origin and destination and can incur charges. The route stays in memory. The browser key stays in the Even save until replaced or removed in SYSTEM → KEYS. Pip-Link does not encrypt that save. Favorites and recents persist separately. Use STOP to drop the route and unload the phone map.

## Follow a route

1. Obtain a fresh outdoor position. Select walking or driving and enter a destination by voice, text or saved place. Check what was heard.
2. PREVIEW requests a route. START / RECALCULATE starts that preview or requests a new route. Progress uses the nearest route geometry and step durations. ETA is an estimate. Crossings and parallel roads can give a wrong step. If off course, stop safely and recalculate manually. There is no automatic paid polling.
3. SHOW ON G2 displays guidance. With G2 MAP enabled, numbered circles mark the next two instructions when space allows on the schematic. Switch between north-up 2D and tilted 3D using the phone selector or swipe up and down on the plot. The tilt follows available heading. The square marks a nearby destination. The upper area shows the next turn and, when available, the following instruction. Speed, remaining distance, duration, arrival and local time sit to the left of the route. Without an active route or preview there is no circular compass plot. RECENTER resumes following after panning the phone map.
4. Check GPS when updates stop. MAP rejects positions older than 15 seconds or less accurate than 60 m. Missing speed appears as dashes. Even may suspend updates when hidden. STOP ends guidance.

## RADIO while navigating

Start guidance, press to open NAVIGATOR and choose RADIO. Swipe through BACK, playback, previous, next and volume where available. Press to activate. BACK returns to guidance. The track line replaces only the following instruction while open. The map and current turn remain visible. On the phone use RADIO and CLOSE RADIO in Navigator. A preview alone does not enable these controls.

Both views use the standalone player connection. Disconnection leaves BACK available. Stopping, arrival or route reset removes the panel. Test as a passenger.

## Feasibility and release checks

The [Even display guide](https://hub.evenrealities.com/docs/build/display) describes a 576 × 288 display, 4-bit grayscale and image containers up to 288 × 144. Pip-Link uses a 288 × 144 PNG, serializes image updates and throttles changed frames to at most one per 1.4 seconds. Text can update independently. Phone timing measures the SDK call, not delivery. Measure visible lag on G2. Check the [network allowlist](https://hub.evenrealities.com/docs/build/networking) against actual requests. Even requires explicit origins. WebView sandbox, provider access, billing and hardware behavior remain unverified.

The phone uses the [vector map](https://developers.google.com/maps/documentation/javascript/vector-map) and [Routes library](https://developers.google.com/maps/documentation/javascript/routes/get-a-route). G2 draws standalone route geometry without copying Google road pixels or caching tiles. Before distribution, confirm this specific schematic, legibility, third-party credits and Google Maps attribution on both displays against [Routes policies](https://developers.google.com/maps/documentation/routes/policies) and [applicable service terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) for the account and territory. Do not combine Google routes with a non-Google basemap. Publish compliant terms and privacy disclosures referencing Google's terms and privacy policy. Complete the [physical checklist](device-checks.md) before claiming support.
