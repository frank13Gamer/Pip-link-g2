import type { Route, locate } from './guidance.ts'

// Distance runs left to right. Screen height encodes relative bends, never latitude.
// Group close bends into the same column to keep the full trip legible at 288 × 144.
const start = 16, width = 240, columns = 15, pitch = width / columns
const profiles = new WeakMap<Route, number[]>()

function profile(route: Route) {
  const cached = profiles.get(route)
  if (cached) return cached
  const bends = Array<number>(columns).fill(0)
  let previous: number | undefined
  for (const {a,b,from} of route.segments) {
    const dx = ((b.lng - a.lng + 540) % 360 - 180) * Math.cos(a.lat * Math.PI / 180)
    const angle = Math.atan2(dx,b.lat - a.lat)
    if (previous !== undefined) {
      const delta = angle - previous
      const bin = Math.min(columns-1,Math.floor(from / route.length * columns))
      bends[bin] += Math.atan2(Math.sin(delta),Math.cos(delta))
    }
    previous = angle
  }
  const ys = [80]
  for (const bend of bends) {
    const shift = Math.round(Math.max(-1,Math.min(1,bend / (Math.PI/2))) * 24)
    ys.push(Math.max(44,Math.min(120,ys[ys.length-1] + shift)))
  }
  profiles.set(route,ys)
  return ys
}

export function schematic(route: Route, match: ReturnType<typeof locate>) {
  const ys = profile(route)
  const arrived = !!match?.arrived
  const offset = arrived ? width : match ? Math.max(0,Math.min(width,Math.round(width*match.progress/route.length))) : null
  const i = Math.min(columns-1,Math.floor((offset ?? 0)/pitch))
  const cursor = offset === null ? null : {
    x:start+offset,
    y:Math.round(ys[i] + (ys[i+1]-ys[i]) * (offset/pitch-i)),
  }
  return {ys,cursor,arrived,key:ys.join(',') + '/' + offset + '/' + arrived}
}

export function drawRoute(c:CanvasRenderingContext2D, frame:ReturnType<typeof schematic>) {
  const {ys,cursor,arrived} = frame
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle = '#fff'
  c.font = 'bold 17px monospace'
  c.fillText(arrived ? 'ARRIVED' : cursor ? 'ROUTE' : 'OFF ROUTE',5,18)
  c.lineWidth = 4
  c.beginPath()
  ys.forEach((y,i)=>c.lineTo(start+i*pitch,y))
  c.stroke()
  c.beginPath()
  c.arc(start,ys[0],5,0,2*Math.PI)
  c.fill()
  const end = ys[columns], x = start+width
  c.fillRect(x-1,end-36,3,36)
  c.beginPath()
  c.moveTo(x,end-37)
  c.lineTo(x+24,end-29)
  c.lineTo(x,end-21)
  c.fill()
  if (cursor) {
    c.translate(cursor.x,cursor.y)
    c.beginPath()
    c.arc(0,0,11,0,2*Math.PI)
    c.strokeStyle = '#000'
    c.stroke()
    c.fill()
    c.lineWidth = 3
    c.beginPath()
    if (arrived) {
      c.moveTo(-6,0); c.lineTo(-2,4); c.lineTo(6,-5)
    } else {
      c.moveTo(-2,-5); c.lineTo(4,0); c.lineTo(-2,5)
    }
    c.stroke()
  }
  c.restore()
}
