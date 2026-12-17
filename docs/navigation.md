# MAP · Google Maps on the phone and turns on G2

[Frankie’s revised request](https://github.com/frank13Gamer/Pip-link-g2/issues/53) replaces the previous street engine. Existing markers, favorites, travel preferences and opt-in history remain in the save. Retired provider fields are ignored. No map import or local routing server is needed.

## Setup

1. Enable billing, quotas and budget alerts for a Google Cloud project. Enable **Maps JavaScript API**, **Places API (New)** and **Routes API**. Restrict the browser key to these APIs and to the actual application origins. Check [Google’s key guidance](https://developers.google.com/maps/api-security-best-practices).
2. In Even, open **SYSTEM → API MANAGER**. Enter the key and a passphrase of at least 12 characters. Save and unlock after restarting. The key is accessible to the running client. Never use a privileged server credential. See [storage and tests](services.md).
3. TEST makes a billable Routes request with fixed points. It cannot establish access to Places or the sandboxed Maps JavaScript frame. A WebView or sandbox may omit the required referrer. If restrictions reject the request, stop and verify the deployment origin. Do not remove key restrictions. The browser editor cannot configure keys.
4. Grant location access. Check SYSTEM for a fresh fix. GPS older than 15 seconds or less precise than 60 m pauses matching. Use the app as a passenger, follow signs and check walking restrictions.

## Pick a place

Choose **MAP → NAVIGATOR** and WALK or CAR. A typed, spoken or unresolved saved query of at least two characters goes to [Places Autocomplete](https://developers.google.com/maps/documentation/places/web-service/place-autocomplete) after 350 ms. Editing cancels pending requests. Pick the correct name and address on the phone or swipe through the G2 results and press to select. Double tap to go back. SEARCH RESULTS reopens the current choices. SELECT resolves the place ID through [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) and previews a route to the selected place. Selecting a saved marker already provides coordinates. Empty results need a more specific query. For a timeout, check connectivity and edit to retry. For authorization or quota errors check the project, billing, key and API restrictions.

Review distance, duration, warnings and the phone map before pressing **START NAVIGATION**. OPEN GOOGLE MAPS is a separate external handoff to the selected coordinates. STOP clears the preview and unloads the map. Switching WALK or CAR keeps the selected place or marker and requests a fresh preview. Wait for the new route before starting. Stop active guidance before changing modes. Editing the destination clears the selection and external link. Recent queries are opt-in under SYSTEM → MAPS. Saving a favorite retains your own input. Favorites and opted-in recents can retain a [place ID](https://developers.google.com/maps/documentation/places/web-service/place-id) with the user query. Selecting one resolves it again and starts guidance in Even with fresh GPS. Legacy entries require a selection first. Removing an entry removes its ID from that list. Predictions, Google labels, resolved coordinates and route geometry stay in memory. Routes use the Google place resource for a search result and coordinates for a marker. Google receives queries, selected place IDs, map viewport and route endpoints. An external handoff is subject to the receiving app’s history settings.

## Guidance

[Maps JavaScript Route.computeRoutes](https://developers.google.com/maps/documentation/javascript/reference/route) supplies steps, path, distance and duration. The phone matches GPS against the path. The remaining time is an estimate from step durations. If auto-reroute is enabled, an unmatched fix for at least eight seconds can request a new route, at most once a minute while MAP is visible. Otherwise recalculate manually. A sufficiently accurate fix within the last 15 m marks arrival.

G2 shows turn text, distance, speed and ETA with Google Maps attribution. The upper right holds the next maneuver and distance above the 288 × 144 **ROUTE LINE**. The left column shows speed, remaining distance, ETA and the following instruction or RADIO. Switch to TURNS ONLY to hide the line.

Read the whole trip from the start dot on the left to the flag on the right. Horizontal distance shows progress along the route. Relative bends shift the line up or down. Nearby bends are grouped into 15 intervals so a long journey fits. Use the text for directions. The chevron marks the matched position and becomes a check at the flag on arrival. Off route, the cursor disappears. Weak or stale GPS pauses the diagram. A new route starts its own profile and position match.

The phone keeps the profile in memory for the active route. The existing image queue sends a frame only when the visible profile, cursor pixel or arrival state changes, subject to the power profile. Rejected frames can retry. Rebuilding the display clears its cache.

Press during guidance for RADIO, select BACK to dismiss it, or double tap to return to Navigator controls. STOP NAVIGATION ends guidance.

## Display limits

[Google Maps Platform service terms §20](https://cloud.google.com/maps-platform/terms/maps-service-terms) permit Routes use without a corresponding map and prohibit use with a non-Google map. See also the [Routes policies](https://developers.google.com/maps/documentation/routes/policies) and [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies). Check the applicable regional terms, privacy disclosures and attribution before distribution. Permission for a custom geographic schematic on a paired wearable has not been established. This build keeps the geographic route on Google’s phone map. The glasses get a non-geographic distance diagram and attributed cues. It has no street tiles, projected ground positions or screenshots.

[Chromium editor capture without a key](images/route-line-0271.png) · [Physical checks](device-checks.md)
