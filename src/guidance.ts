import {drawStreets,type Street} from './streets.ts'
import { decodePath } from './navigation.ts'
export type View = '2d' | '3d'
export type Point = { lat: number; lng: number }
export type Fix = { latitude: number; longitude: number; accuracy?: number; timestamp?: number }
export type Step = { street?:string; maneuver?:string; meters?:number; path: Point[]; instruction: string; seconds?: number }
export type RawStep = {
  polyline?: { encodedPolyline?: string }
  navigationInstruction?: { instructions?: string }
  staticDuration?: string
}
export type Plan = { source?:string; id?:string; seconds?:number; meters?:number; steps: Step[]; warnings: string[] }
const rad = Math.PI / 180
function offset(p: Point, q: Point) {
  const dlng = ((q.lng - p.lng + 540) % 360) - 180
  return [dlng * 111320 * Math.cos(p.lat * rad), (q.lat - p.lat) * 111320]
}
export function validFix(p: Fix, now: number) {
  const t = p.timestamp == null ? now : p.timestamp < 1e11 ? p.timestamp * 1000 : p.timestamp
  return (
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180 &&
    (p.accuracy == null || (p.accuracy >= 0 && p.accuracy <= 60)) &&
    Math.abs(t - now) <= 15000
  )
}
export function smooth(previous: number | null, next: number) {
  return previous == null ? next : (previous + (((next - previous + 540) % 360) - 180) * 0.45 + 360) % 360
}
export function bridgePlan(raw: RawStep[], warnings: string[] = []): Plan {
  return {
    warnings,
    steps: raw.map((s) => ({
      path: decodePath(s.polyline?.encodedPolyline ?? ''),
      seconds: s.staticDuration ? parseFloat(s.staticDuration) : undefined,
      instruction: s.navigationInstruction?.instructions || 'Continue',
    })),
  }
}
type Segment = { a: Point; b: Point; from: number; length: number; step: number }
export function geometry(plan: Plan) {
  const segments: Segment[] = []
  let length = 0
  const ends: number[] = []
  for (const [step, s] of plan.steps.entries()) {
    for (let i = 1; i < s.path.length; i++) {
      const a = s.path[i - 1],
        b = s.path[i]
      const size = Math.hypot(...offset(a, b))
      if (!Number.isFinite(size)) throw Error('Invalid coordinates')
      if (size < 0.05) continue
      segments.push({ a, b, from: length, length: size, step })
      length += size
    }
    ends.push(length)
  }
  if (!length || segments.length > 60000) throw Error('Invalid route')
  return { plan, segments, length, ends }
}
export type Route = ReturnType<typeof geometry>
export function locate(route: Route, pos: Point, accuracy: number, prior?: number) {
  let best = Infinity,
    progress = 0,
    index = 0
  for (const s of route.segments) {
    const [x, y] = offset(s.a, pos),
      [dx, dy] = offset(s.a, s.b)
    const t = Math.min(1, Math.max(0, (x * dx + y * dy) / (s.length * s.length)))
    const along = s.from + t * s.length
    const distance = Math.hypot(x - t * dx, y - t * dy)
    if (prior !== undefined && along < prior - 35) continue
    if (distance >= best - 0.25) continue
    if (prior !== undefined && best < Math.max(8, accuracy) && along > prior + 150) continue
    best = distance
    progress = along
    index = s.step
  }
  if (best > Math.max(30, accuracy * 1.5)) return
  const remaining = route.length - progress
  const arrived = remaining <= 15 && accuracy <= 15
  const next = route.plan.steps[index + 1]
  const turn = route.ends[index] - progress
  let seconds = 0
  for (let k = index; k < route.plan.steps.length; k++) {
    const duration = route.plan.steps[k].seconds
    const length = route.ends[k] - (route.ends[k - 1] ?? 0)
    if (!length) continue
    if (duration == null || !Number.isFinite(duration)) {
      seconds = NaN
      break
    }
    seconds += duration * (k === index ? turn / length : 1)
  }
  return {
    progress,
    index,
    remaining,
    arrived,
    turn,
    seconds,
    then: arrived ? undefined : route.plan.steps[index + 2]?.instruction,
    instruction: arrived ? 'Arrived' : next?.instruction || 'Destination',
  }
}
export function project(origin: Point, p: Point, view: View, heading: number | null, range: number) {
  const [east, north] = offset(origin, p)
  const angle = (view === '3d' ? (heading ?? 0) : 0) * rad
  const forward = (north * Math.cos(angle) + east * Math.sin(angle)) / range
  const across = (east * Math.cos(angle) - north * Math.sin(angle)) / range
  const scale = view === '3d' ? 1 / Math.max(0.45, 1 + 0.55 * forward) : 1
  return { x: across * scale, y: -forward * scale * (view === '3d' ? 0.72 : 1) }
}

// Number the next two instructions only when they fit between the markers.
export function turnPins(points: (readonly number[])[], end: readonly number[], width: number, halfHeight: number) {
  const pins: {x: number; y: number; number: number}[] = []
  for (const [i, [x,y]] of points.slice(0,2).entries()) {
    if (Math.abs(x) > width / 2 - 11 || Math.abs(y) > halfHeight - 11) continue
    if (Math.hypot(x,y) < 23 || Math.hypot(x-end[0],y-end[1]) < 18) continue
    if (pins.some(p => Math.hypot(p.x-x,p.y-y) < 22)) continue
    pins.push({x,y,number:i+1})
  }
  return pins
}

// Never project a phone vendor's geometry, even if the calling view changes mid-frame.
export function streetRoute(candidate?: Route) {
  return candidate?.plan.source === 'osm' ? candidate : undefined
}
export function schematic(
  c: CanvasRenderingContext2D,
  route: Route | undefined,
  origin: Point,
  view: View,
  heading: number | null,
  range: number,
  match?: ReturnType<typeof locate>,
  roads: Street[] = [],
  position = true,
  destination?: Point,
  light = false,
) {
  if (route && !streetRoute(route)) throw Error('Incompatible route for local atlas')
  const { width: w, height: h } = c.canvas
  const scale = (h - 22) / 2
  const point = (p: Point) => {
    const q = project(origin, p, view, heading, range)
    return [q.x * scale, q.y * scale] as const
  }
  c.save()
  c.clearRect(0, 0, w, h)
  c.translate(w / 2, scale)
  const visible = drawStreets(c, roads, origin, range, point,light)
  if (route) {
    c.lineWidth = w > 144 ? 6 : 4
    c.lineJoin = 'round'
    const segments = route.segments
    c.strokeStyle = '#fff'
    c.beginPath()
    for (const s of segments) {
      if (match && s.from + s.length < match.progress) continue
      const [x, y] = point(s.a)
      const [u, v] = point(s.b)
      if (
        Math.min(x, u) > w / 2 ||
        Math.max(x, u) < -w / 2 ||
        Math.min(y, v) > scale ||
        Math.max(y, v) < -scale
      )
        continue
      c.moveTo(x, y)
      c.lineTo(u, v)
    }
    c.stroke()
    const [x, y] = point(segments[segments.length - 1].b)
    c.fillStyle = '#fff'
    c.fillRect(x - 5, y - 5, 10, 10)
    if (match && !match.arrived) {
      const turns = route.plan.steps.slice(match.index + 1, match.index + 3)
      const points = turns.map((step) => (step.path.length ? point(step.path[0]) : [Infinity, Infinity]))
      c.save()
      c.textAlign = 'center'
      c.font = 'bold 14px sans-serif'
      for (const pin of turnPins(points, [x, y], w, scale)) {
        c.fillStyle = '#fff'
        c.beginPath()
        c.arc(pin.x, pin.y, 10, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#000'
        c.fillText(String(pin.number), pin.x, pin.y + 5)
      }
      c.restore()
    }
  } else if (destination) {
    const [x, y] = point(destination)
    c.fillStyle = '#fff'
    c.fillRect(x - 6, y - 6, 12, 12)
  }
  if (position) {
    c.fillStyle = '#fff'
    c.strokeStyle = '#000'
    c.lineWidth = 2
    c.beginPath()
    if (heading == null) c.arc(0, 0, 7, 0, 2 * Math.PI)
    else {
      if (view === '2d') c.rotate(heading * rad)
      c.moveTo(0, -11)
      c.lineTo(-9, 9)
      c.lineTo(0, 6)
      c.lineTo(9, 9)
      c.closePath()
    }
    c.fill()
    c.stroke()
  }
  c.restore()
  c.strokeStyle = '#666'
  c.lineWidth = 1
  c.strokeRect(.5,.5,w-1,h-21)
  c.fillStyle = '#000'
  c.fillRect(0, h - 20, w, 20)
  c.fillStyle = '#fff'
  c.font = 'normal 14px sans-serif'
  c.fillText(
    visible || route ? '© OpenStreetMap contributors' : 'NO LOCAL STREETS',
    6,
    h - 5, w-78,
  )
  c.textAlign='right'
  c.fillText(visible ? Math.round(range)+' m' : route ? 'ROUTE' : '',w-5,h-5,60)
  c.textAlign='left'
}
