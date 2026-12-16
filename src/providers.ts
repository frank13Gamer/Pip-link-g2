import { geometry, type Plan, type Point } from './guidance.ts'
import type { Mode } from './navigation.ts'

export const providers = {
  mapbox: {
    name: 'Mapbox',
    credit: '© Mapbox · © OpenStreetMap',
    hud: 'none',
    detail: 'Mapbox map and turns on phone only. Optional G2 OSM background shows streets only. Select OpenStreetMap for G2 turns.',
  },
  osm: {
    name: 'OpenStreetMap',
    credit: '© OpenStreetMap contributors',
    hud: 'local',
    detail: 'Automatic or imported streets · OSRM on this phone required for routes. Coordinates only. No traffic.',
  },
  tomtom: {
    name: 'TomTom',
    credit: 'TomTom',
    hud: 'none',
    detail: 'Unavailable · TomTom Maps and routing are not integrated.',
  },
  maptiler: {
    name: 'MapTiler',
    credit: 'MapTiler',
    hud: 'none',
    detail: 'Unavailable · needs a licensed style and compatible routing service.',
  },
  google: {
    name: 'Google Maps Platform',
    credit: 'Google Maps',
    hud: 'none',
    detail: 'Online · Google Maps JavaScript and Routes. Phone map, G2 text only.',
  },
} as const
export type Provider = keyof typeof providers
export function preference(saved: unknown, legacyGoogle: boolean): Provider {
  if (typeof saved === 'string' && Object.hasOwn(providers, saved)) return saved as Provider
  return legacyGoogle ? 'google' : 'mapbox'
}
export type Source = 'markers' | 'favorites' | 'recentPlaces'
export function destination(
  source: Source,
  value: string | { id: number; name: string; lat: number; lng: number },
) {
  if (typeof value === 'string') {
    const target = value.trim()
    if (!target) throw Error('Empty destination. Edit or remove this place.')
    // Legacy favorites and recents are unique by their full user-entered address.
    return { source, id: 'address:' + target.toLowerCase(), label: target, target }
  }
  const { lat, lng } = value
  if (!validPoint({ lat, lng })) throw Error('Invalid marker coordinates.')
  return { source, id: 'marker:' + value.id, label: value.name, target: lat + ',' + lng }
}
export function validPoint(p: Point) {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180
}
export function coordinates(value: string) {
  if (!/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(value)) return
  const [lat, lng] = value.split(',').map(Number)
  if (!validPoint({ lat, lng })) throw Error('Check latitude and longitude.')
  return { lat, lng }
}
export function osrmURL(mode: Mode, origin: Point, end: Point) {
  const path = [origin, end].map((p) => p.lng + ',' + p.lat).join(';')
  const service = mode === 'walking' ? '5001/route/v1/foot' : '5000/route/v1/driving'
  return (
    'http://127.0.0.1:' +
    service +
    '/' +
    path +
    '?steps=true&geometries=geojson&overview=false&alternatives=true'
  )
}
type LegStep = {
  geometry: { coordinates: number[][] }
  name: string
  distance: number
  duration: number
  maneuver: { type: string; modifier?: string; instruction?: string; exit?: number }
}
type ResponseRoute = { legs: { steps: LegStep[] }[]; duration: number; distance: number }
function point(pair: number[]) {
  const p = { lng: pair[0], lat: pair[1] }
  if (!validPoint(p)) throw Error('Invalid map coordinates')
  return p
}
function normalize(data: ResponseRoute, source: 'mapbox' | 'osm', index: number): Plan {
  const steps = data.legs.flatMap((leg) =>
    leg.steps.map((s) => {
      const m = s.maneuver
      const words = [m.type, m.modifier, m.exit ? 'exit ' + m.exit : '', s.name ? '· ' + s.name : '']
        .filter(Boolean)
        .join(' ')
      return {
        path: s.geometry.coordinates.map(point),
        instruction: m.instruction || words,
        seconds: s.duration,
        meters: s.distance,
        street: s.name,
        maneuver: m.type,
      }
    }),
  )
  const plan = {
    steps,
    warnings: [],
    source,
    id: source + ':' + index,
    seconds: data.duration,
    meters: data.distance,
  }
  geometry(plan)
  return plan
}

async function read(url: string, signal: AbortSignal) {
  let response: Response
  try {
    response = await fetch(url, {
      signal,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
  } catch {
    throw Error('Network unavailable · check service and connection.')
  }
  if (response.status === 401 || response.status === 403)
    throw Error('Access denied · check token restrictions.')
  if (response.status === 429) throw Error('Request limit reached. Retry later.')
  if (!response.ok) throw Error('Route service error ' + response.status + ' · check destination.')
  try {
    return await response.json()
  } catch {
    throw Error('Invalid map service response.')
  }
}
export interface Router {
  routes(origin: Point, target: string, mode: Mode, signal: AbortSignal): Promise<Plan[]>
}
export function router(
  provider: Provider,
  token: string,
  google: (p: Point, t: string, m: Mode) => Promise<Plan>,
): Router {
  return {
    async routes(start, target, mode, signal) {
      if (provider === 'google') return [{ ...(await google(start, target, mode)), source: 'google' }]
      if (provider !== 'mapbox' && provider !== 'osm') throw Error(providers[provider].detail)
      let end = coordinates(target)
      let url: string
      if (provider === 'osm') {
        if (!end) throw Error('Use a saved marker or latitude,longitude for local OSRM.')
        url = osrmURL(mode, start, end)
      } else {
        if (!token.startsWith('pk.')) throw Error('Enter a public Mapbox token in SYSTEM → MAPS.')
        const api = 'https://api.mapbox.com/'
        if (!end) {
          const params = new URLSearchParams({
            q: target,
            limit: '1',
            proximity: start.lng + ',' + start.lat,
            access_token: token,
          })
          const search = await read(api + 'search/geocode/v6/forward?' + params, signal)
          const pair = search.features?.[0]?.geometry?.coordinates
          if (!pair) throw Error('Address not found. Try a full address or coordinates.')
          end = point(pair)
        }
        const profile = mode === 'walking' ? 'walking' : 'driving-traffic'
        const params = new URLSearchParams({
          geometries: 'geojson',
          steps: 'true',
          alternatives: 'true',
          overview: 'full',
          language: 'en',
          access_token: token,
        })
        url =
          api +
          'directions/v5/mapbox/' +
          profile +
          '/' +
          start.lng +
          ',' +
          start.lat +
          ';' +
          end.lng +
          ',' +
          end.lat +
          '?' +
          params
      }
      const data = await read(url, signal)
      if (data.code !== 'Ok' || !data.routes?.length)
        throw Error('No route found. Check coverage and destination.')
      try {
        return data.routes.slice(0, 3).map((r: ResponseRoute, i: number) => normalize(r, provider, i))
      } catch {
        throw Error('Invalid route geometry. Try another destination.')
      }
    },
  }
}

// A separate basemap never enables a second routing service.
export function atlasMode(provider: Provider, optedIn: boolean) {
  return provider === 'osm' ? 'navigation' : provider === 'mapbox' && optedIn ? 'streets' : 'off'
}
