# MAP field guide · 0.25.0 test build

**SYSTEM → MAPS → Map Provider** selects the source. New installs use Mapbox. An older save with a Google Maps key starts on Google. An explicit choice always wins. Switching providers clears the preview and keeps your destination. Stop active guidance before switching. No automatic provider fallback occurs.

| Source | Phone | G2 and limits |
| --- | --- | --- |
| Mapbox | GL JS street map, address lookup, walking or traffic-aware driving, route options when returned | Online token required for phone. G2 shows speed and optional local OSM streets. Follow the phone for directions. |
| OpenStreetMap | Automatic nearby roads or imported streets and optional local OSRM routes by coordinate | Road names, heading, route and turns. Without local streets, OSRM provides a route-only plot. No traffic or address service. |
| Google Maps Platform | Separate Google map and Routes integration via SYSTEM → API MANAGER | Text cues only. Optional Android Google Maps notification sharing is limited to this source. |
| TomTom | Unavailable pending a licensed map renderer and routing integration | No requests or fallback |
| MapTiler | Unavailable pending style, credentials and a compatible routing configuration | No requests or fallback |

## Pick a destination

1. Select CAR or WALK. Type an address or coordinates, use SPEAK, or select PREVIEW in MARKERS or USE under FAVORITES or RECENT. On G2 press a marker or choose a list under NAVIGATOR. Saved markers use their own ID and coordinates. Favorites and recents use the full address or coordinate string. TRACK remains available on the phone.
2. Selecting a saved destination opens NAVIGATOR and requests a preview when ready. This can send precise location and destination to the selected service and incur charges. In standalone Chromium supply an explicit start coordinate to plan without GPS. Check errors below the route controls. Edit the destination to retry or use BACK on the phone or RETURN TO LIST on G2. New history is opt-in under SYSTEM → MAPS. Existing history stays until removed.
3. Review the route and any alternatives. Only **START / RECALCULATE** or an explicit start command begins guidance. Mapbox and local OSRM have optional automatic rerouting after eight seconds off route, limited to once per minute. On failure the previous route is marked stale. Recheck before proceeding. STOP ends guidance and unloads the vendor map.
4. For local roads choose STREETS or HIGHWAYS, use the 2D or tilted 3D setting, or turn off the G2 plot for text alone. The local view tightens within 75 m of a turn. GPS older than 15 seconds or less accurate than 60 m pauses matching. Speed and heading can be unavailable. ETA is an estimate. Road signs and conditions always take priority over directions. Walking routes can omit safe paths. Test driving only as a passenger.

## Provider setup and data handling

- **Mapbox** uses [GL JS](https://docs.mapbox.com/mapbox-gl-js/), [temporary forward geocoding](https://docs.mapbox.com/api/search/geocoding/) and [Directions](https://docs.mapbox.com/api/navigation/directions/). Enter a restricted public token in SYSTEM → API MANAGER. APPLY without a passphrase keeps it in memory. To persist it, enter a passphrase of at least 12 characters. Unlock after restart. REMOVE clears the saved ciphertext. AES-GCM and PBKDF2 require Web Crypto. The running client has access to the unlocked public token. Never enter a secret token. Keep the SDK logo, attribution and feedback controls visible. Under [product terms](https://www.mapbox.com/legal/product-terms) §§1.4, 2.8 and 2.10, temporary search results and navigation responses stay in the current phone session. No Mapbox route data is exported to G2 or another provider. No offline packs. Confirm [terms](https://www.mapbox.com/legal/tos), attribution and billing before deployment.
- **Google** requires a separate restricted browser key for Maps JavaScript and Routes. Legacy entries are unencrypted until you select ENCRYPT. Remove the key under SYSTEM → API MANAGER. Review [Routes policies](https://developers.google.com/maps/documentation/routes/policies) and [service terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) before distributing. Google content stays separate from local road rendering. OPEN GOOGLE MAPS is an explicit external handoff independent of the provider selector.
- Use low quotas and billing alerts. Requests are user initiated except for opt-in rerouting and map updates. The sandbox may omit a referrer. Keep restrictions in place if loading fails. Confirm WebGL and permitted origins in Even. Neither paid service has been device-tested here.

## Automatic streets

1. In **SYSTEM → MAPS**, select OpenStreetMap or enable **G2 · independent OSM streets** with Mapbox. Existing local atlas users keep imported mode on upgrade.
2. Select **Automatic OSM roads**, the default for new installs. Choose the server and enable **Allow nearby road requests**. The server receives GPS-derived bounding boxes from which it can infer your position, including when the map moves. Standalone Chromium can use a manually entered OSM preview origin. Changing servers requires granting access again.
3. Open **MAP → NAVIGATOR → VIEW GUIDANCE** on G2. A fresh position starts the request. STREETS and HIGHWAYS change scale. Use 2D for north-up and 3D for heading-up with a valid bearing. The number beside the credit is the nominal vertical half-range. The phone sample uses the first road in the data. It does not represent live GPS.
4. Choose **Light detail** or POWER SAVER for smaller requests, fewer points and longer intervals. **Off** removes the street background. The G2 MAP toggle hides the image, including any local route. **CLEAR CACHE** drops automatic data and disables requests. Importing a file selects offline mode. **UNLOAD** drops the imported file.

The query starts at ±800 m, refreshes after 300 m movement and doubles its radius at wide zoom. Light mode uses ±600 m and 400 m movement. Walking includes paths, footways, steps and cycleways. Driving retains residential and service access. Very high latitudes above 85° are unsupported. Wide views can extend beyond available data.

Only one query runs at a time. Two bounded areas stay in memory, each limited to 6 MB of input and 100,000 points. A worker parses geometry. Refresh eligibility expires after 15 minutes. The last usable area stays visible during refresh or failure. Read the cache age, approximate coverage, error and retry time in MAP. Missing coverage can leave just the local route. Requests stop when the map is inactive. Active route guidance keeps its own GPS policy.

[Overpass](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html) is shared infrastructure. The server list offers overpass-api.de, overpass.private.coffee and local HTTP on 127.0.0.1:5002. No automatic rotation. Respect each operator’s policy. Use your own server or an offline extract for recurring navigation or deployment at scale. Requests are at least 30 seconds apart (60 in Light), time out at 22 seconds and back off with jitter and Retry-After. No public tiles are downloaded. Road data © OpenStreetMap contributors under ODbL.

## Mapbox display boundary

Mapbox owns the phone route. The G2 street layer uses only independent OSM geometry, position and heading. No Mapbox results enter the road query or local overlay.

The glasses show GPS speed and a reminder to use the phone. Loading roads in OpenStreetMap and switching back to Mapbox cannot start a parallel OSRM route. To see streets and turns on G2, stop guidance and explicitly select OpenStreetMap.

[Frankie’s mirroring proposal](https://github.com/frank13Gamer/Pip-link-g2/issues/18#issuecomment-7740116971) remains open. The app loads **Mapbox GL JS 3.15.0** in the phone WebView. There is no Mapbox Android SDK dependency or native MapView to capture. The trip line is a GL layer, while the markers, logo and attribution are separate DOM elements. Copying the canvas alone would omit them.

The [October 2026 product terms](https://www.mapbox.com/legal/product-terms) restrict screenshot distribution (§2.8.1) and navigation result export (§2.10.1). Confirm rights for paired-display imagery and guidance and an approved attribution treatment before transmitting either. A public token alone does not establish those rights.

With approval, verify the live viewport against the phone, including labels, marker placement, credits, rerouting and arrival. Measure capture and conversion time, queue delay and battery cost on hardware. Test dropped connections and stale frames. No Mapbox imagery or instructions are sent by this build.

## Local OpenStreetMap setup

<img src="images/monaco.png" width="320" alt="Chromium editor showing local streets and two OSRM driving alternatives in Monaco">

*Chromium at 390 CSS pixels, manual planning coordinates, no GPS. Data [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), via [Geofabrik](https://download.geofabrik.de/europe/monaco.html).*

For optional offline roads use a small, licensed OSM extract. Keep contributor credit visible and meet ODbL requirements if sharing a database or derived data. No public tile server or tile caching is involved. Select a GeoJSON FeatureCollection of highway LineStrings under SYSTEM → MAPS (6 MB, 100,000 points maximum). Streets stay in memory until unload or restart. To reproduce the test, download monaco-latest.osm.pbf from Geofabrik, install the Python osmium package and run the following from the repo.

```sh
python scripts/osm-roads.py monaco-latest.osm.pbf > roads.geojson
```

For directions, run [OSRM](https://project-osrm.org/) with car on 127.0.0.1 port 5000 and foot on 5001. These endpoints must use matching profiles and coverage. For desktop testing with Docker, run this in a new directory containing the PBF. Stop and remove the two containers after testing.

```sh
for profile in car foot; do
  port=5000
  if [ "$profile" = foot ]; then port=5001; fi
  cp monaco-latest.osm.pbf "$profile.osm.pbf"
  docker run --rm -v "$PWD:/data" osrm/osrm-backend:v5.25.0 sh -c "osrm-extract -t 2 -p /opt/$profile.lua /data/$profile.osm.pbf && osrm-contract -t 2 /data/$profile.osrm"
  docker run --rm -d --name "pip-$profile" -p "127.0.0.1:$port:5000" -v "$PWD:/data:ro" osrm/osrm-backend:v5.25.0 osrm-routed --algorithm ch "/data/$profile.osrm"
done
```

After building, run `python tests/local_maps.py /path/to/roads.geojson`. The test needs real servers and a Monaco extract. On a phone, loopback means the phone itself. The app does not include OSRM or a map downloader. Local routing works without internet only while a suitable local router and dataset are available.

## RADIO while navigating

Start guidance, press to open NAVIGATOR and choose RADIO. Swipe through BACK, playback, previous, next and volume where available. Press to activate. BACK returns to guidance. The track line replaces only the following instruction while open. The map and current turn remain visible. On the phone use RADIO and CLOSE RADIO in Navigator. A preview alone does not enable these controls.

Both views use the standalone player connection. Disconnection leaves BACK available. Stopping, arrival or route reset removes the panel. Test as a passenger.

## Feasibility and release checks

The [Even display guide](https://hub.evenrealities.com/docs/build/display) describes a 576 × 288 display, 4-bit grayscale and image containers up to 288 × 144. Pip-Link uses a 288 × 144 PNG, serializes image updates and spaces changed frames by at least 1.4 seconds in STANDARD, 2.4 seconds in POWER SAVER (1.4 during guidance) or 1 second in MAX PERFORMANCE. Text can update independently. Phone timing measures the SDK call, not delivery. Measure visible lag on G2. Check the [network allowlist](https://hub.evenrealities.com/docs/build/networking) against actual requests. Even requires explicit origins. WebView sandbox, provider access, billing and hardware behavior remain unverified.


## Testing automatic streets locally

Run the two Monaco routers above and a real Overpass interpreter with the same Monaco data at http://127.0.0.1:5002/api/interpreter. Allow the local browser origin. Run `python tests/local_maps.py /path/to/roads.geojson --overpass` after building. To include the optional geometry regression set `PIP_OVERPASS_JSON` to a real walking query JSON result around 43.7384,7.4246 containing both footways and car roads when running `npm test`.
