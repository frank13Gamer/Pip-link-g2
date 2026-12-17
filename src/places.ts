import type { Point } from './guidance.ts'
import { connectionStatus } from './services.ts'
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

type Prediction = { placePrediction?: {placeId?: string; text?: {text?: string}} }
const base = 'https://places.googleapis.com/v1/'

export function autocompleteBody(input:string, sessionToken:string) {
  return JSON.stringify({input:input.trim(),sessionToken})
}
export function detailsPath(id:string, token:string) {
  return 'places/'+encodeURIComponent(id)+(token ? '?sessionToken='+encodeURIComponent(token) : '')
}
export function routeRequest(origin:Point, selected:string, mode:'walking'|'driving', placeId?:string) {
  const target = coordinates(selected)
  if (!target || !validPoint(origin)) throw Error('Select a valid destination')
  // Maps JS accepts a Place resource name. Coordinates alone can snap to a different entrance.
  if (placeId !== undefined && (!placeId.trim() || /[/?#\s]/.test(placeId))) throw Error('Invalid place ID')
  return {origin,destination:placeId ? 'places/' + placeId : target,travelMode:mode === 'walking' ? 'WALKING' : 'DRIVING'}
}

async function places(path:string, key:string, signal:AbortSignal, body?:string) {
  const headers: Record<string,string> = {'X-Goog-Api-Key':key}
  if (body) headers['Content-Type']='application/json'
  else headers['X-Goog-FieldMask']='id,location'
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET', body, headers, signal,
    redirect:'error', cache:'no-store', credentials:'omit',
  })
  if (!response.ok) throw new Error(connectionStatus(response.status))
  return response.json()
}

export async function searchPlaces(input:string, key:string, sessionToken:string, signal:AbortSignal) {
  const data = await places('places:autocomplete',key,signal,autocompleteBody(input,sessionToken))
  const suggestions:Prediction[] = data.suggestions ?? []
  return suggestions.flatMap(({placePrediction:p}) =>
    p?.placeId && p.text?.text ? [{id:p.placeId,label:p.text.text}] : [])
}

export async function resolvePlace(id:string,key:string,token:string,signal:AbortSignal) {
  const data = await places(detailsPath(id,token),key,signal)
  const point = { lat:data.location?.latitude, lng:data.location?.longitude }
  if (data.id !== id || !validPoint(point)) throw Error('Place unavailable · search again')
  return point.lat + ',' + point.lng
}

// Keep only explicitly selected IDs, keyed separately for favorites and history.
export type PlaceRefs = { source: Exclude<Source,'markers'>; query: string; id: string }[]
export function linkPlace(refs: PlaceRefs, source: PlaceRefs[number]['source'], queries: string[], id?: string) {
  const keep = refs.filter(r => r.source !== source || (queries.includes(r.query) && r.query !== queries[0]))
  if (id && queries.length) keep.push({source,query:queries[0],id})
  return keep
}

// A diagram of the next maneuvers, without geographic coordinates or street tiles.
export function drawTurns(c:CanvasRenderingContext2D, first:string, next:string) {
  c.fillStyle = c.strokeStyle = '#fff'
  c.font = 'bold 20px monospace'
  if (!first) { c.fillText('OFF ROUTE',82,78); return }
  function cue(x:number, symbol:string, label:string) {
    c.fillText(label,x-24,23)
    c.font = 'bold 76px sans-serif'
    c.textAlign = 'center'
    c.fillText(symbol,x,106)
    c.textAlign = 'left'
    c.font = 'bold 20px monospace'
  }
  const x = next ? 66 : 144
  cue(x,first,'NEXT')
  c.beginPath()
  c.arc(x,130,7,0,2*Math.PI)
  c.fill()
  if (next) {
    for(let i=114;i<171;i+=15)c.fillRect(i,73,8,3)
    cue(217,next,'THEN')
  }
}
