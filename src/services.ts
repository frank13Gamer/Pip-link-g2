export const registryVersion = 1
export const services = {
  mapbox: { name: 'Mapbox', feature: 'phone map, search and directions', test: 'Streets style', type: 'public token' },
  maps: { name: 'Google Maps', feature: 'Google map and routes', test: 'Routes · Monaco sample', type: 'browser key' },
  openai: { name: 'OpenAI', feature: 'cloud voice', test: 'Whisper model access', type: 'private key' },
  groq: { name: 'Groq', feature: 'cloud voice', test: 'Whisper model access', type: 'private key' },
  osm: { name: 'OpenStreetMap', feature: 'Overpass or offline streets · local OSRM 5000 car / 5001 foot', type: 'no key' },
  weather: { name: 'Open-Meteo', feature: 'apparel forecast · rounded location', type: 'no key' },
  helper: { name: 'ROB-CO Link', feature: 'offline voice, utilities and RADIO · 8081 / 8082', type: 'pair in INV → UTILS' },
  beeper: { name: 'Beeper', feature: 'MSG · READ and SEND in Android', type: 'permissions' },
} as const
export type Credential = 'mapbox' | 'maps' | 'groq' | 'openai'

export function masked(value: string) {
  return value ? '••••' + (value.length > 8 ? value.slice(-4) : '') : 'EMPTY'
}

export function connectionStatus(status: number) {
  if (status === 401) return 'Invalid credential'
  if (status === 403) return 'Check permissions, restrictions and billing'
  if (status === 429) return 'Rate or quota limit'
  if (status >= 500) return 'Service unavailable'
  return 'Request rejected · check setup'
}

// Explicit probes use fixed targets, no microphone, user position or message history.
export async function probe(id: Credential, key: string, signal: AbortSignal) {
  const init: RequestInit = { signal, cache:'no-store', redirect:'error', credentials:'omit' }
  let url: string
  if (id === 'maps') {
    url = 'https://routes.googleapis.com/directions/v2:computeRoutes'
    const point = (longitude:number) => ({location:{latLng:{latitude:43.739,longitude}}})
    init.method = 'POST'
    init.headers = {'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'routes.distanceMeters'}
    init.body = JSON.stringify({origin:point(7.4246),destination:point(7.427),travelMode:'WALK'})
  } else if (id === 'mapbox') {
    url = 'https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=' + encodeURIComponent(key)
  } else {
    url = id === 'openai' ? 'https://api.openai.com/v1/models/whisper-1'
      : 'https://api.groq.com/openai/v1/models/whisper-large-v3-turbo'
    init.headers = {Authorization:'Bearer '+key}
  }
  const response = await fetch(url,init)
  if (!response.ok) return connectionStatus(response.status)
  const data = await response.json()
  const ok = id === 'maps' ? Number.isFinite(data.routes?.[0]?.distanceMeters)
    : id === 'mapbox' ? Array.isArray(data.layers) : !!data.id
  return ok ? 'Connected · '+new Date().toLocaleTimeString() : 'Cannot verify service'
}
