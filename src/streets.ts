import type { Point } from './guidance.ts'
export type Street = {
  name: string
  path: Point[]
  major: boolean
  west: number
  east: number
  north: number
  south: number
}
export function streets(text: string): Street[] {
  const data = JSON.parse(text)
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) throw Error('Expected GeoJSON')
  return streetLines(data.features)
}
export function streetLines(features: any[]): Street[] {
  const result: Street[] = []
  let count = 0
  for (const f of features) {
    const g = f?.geometry,
      p = f?.properties
    if (
      typeof p?.highway !== 'string' ||
      g?.type !== 'LineString' ||
      !Array.isArray(g.coordinates) ||
      g.coordinates.length < 2
    )
      continue
    let west = 180,
      east = -180,
      north = -90,
      south = 90
    const path: Point[] = []
    for (const pair of g.coordinates) {
      if (++count > 100000 || !Array.isArray(pair)) throw Error('Invalid street extract')
      const [lng, lat] = pair
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
        throw Error('Invalid coordinates')
      west = Math.min(west, lng)
      east = Math.max(east, lng)
      south = Math.min(south, lat)
      north = Math.max(north, lat)
      path.push({ lat, lng })
    }
    result.push({
      name: typeof p.name === 'string' ? p.name.slice(0, 35) : '',
      major: /^(motorway|trunk|primary|secondary)/.test(p.highway),
      path,
      west,
      east,
      north,
      south,
    })
  }
  if (!result.length) throw Error('No roads')
  return result.sort((a, b) => Number(b.major) - Number(a.major))
}
// Clip parametrically so crossings survive even if both endpoints lie off screen.
export function clipLine(a:number,b:number,x:number,y:number,w:number,h:number) {
  const dx=x-a, dy=y-b
  let start=0, end=1
  for (const [pos,delta,limit] of [[a,dx,w],[b,dy,h]]) {
    if (delta===0) {
      if (Math.abs(pos)>limit) return
    } else {
      const lo=(-limit-pos)/delta, hi=(limit-pos)/delta
      start=Math.max(start,Math.min(lo,hi))
      end=Math.min(end,Math.max(lo,hi))
      if (start>end) return
    }
  }
  return [a+start*dx,b+start*dy,a+end*dx,b+end*dy]
}
export const skipDetail = (dx:number,dy:number,last:boolean,light:boolean) =>
  !last && dx*dx+dy*dy < (light ? 4 : 1)

export function drawStreets(
  c: CanvasRenderingContext2D,
  roads: Street[],
  center: Point,
  range: number,
  point: (p: Point) => readonly number[],
  light = false,
) {
  const dy = (range * 4) / 111320,
    dx = dy / Math.max(0.01, Math.cos((center.lat * Math.PI) / 180))
  const width = c.canvas.width / 2,
    height = (c.canvas.height - 22) / 2
  const labels: { x: number; y: number; name: string }[] = []
  let visible = false
  c.save()
  c.font = '13px sans-serif'
  c.textAlign = 'center'
  let budget=light ? 5000 : 12000
  for (const road of roads) {
    if (budget<=0) break
    if (
      road.west > center.lng + dx ||
      road.east < center.lng - dx ||
      road.north < center.lat - dy ||
      road.south > center.lat + dy
    )
      continue
    c.strokeStyle = road.major ? '#999' : '#666'
    c.lineWidth = road.major ? 3 : 1.5
    c.beginPath()
    let prior: readonly number[] | undefined
    for (const p of road.path) {
      if (--budget<0) break
      const [x, y] = point(p)
      if (prior) {
        const [a, b] = prior
        if (skipDetail(x-a,y-b,p===road.path.at(-1),light)) continue
        const segment=clipLine(a,b,x,y,width,height)
        if (segment) {
          visible = true
          c.moveTo(segment[0],segment[1])
          c.lineTo(segment[2],segment[3])
          if (
            road.name &&
            labels.length < Math.floor(width / 55) &&
            Math.abs(y) < height - 9 &&
            Math.hypot(x, y) > 35 &&
            Math.abs(x) + c.measureText(road.name).width / 2 < width &&
            !labels.some((l) => l.name === road.name || Math.abs(l.y - y) < 18)
          )
            labels.push({ name: road.name, x, y })
        }
      }
      prior = [x, y]
    }
    c.stroke()
  }
  c.fillStyle = '#bbb'
  c.strokeStyle = '#000'
  c.lineWidth = 3
  for (const { x, y, name } of labels) {
    c.strokeText(name, x, y)
    c.fillText(name, x, y)
  }
  c.restore()
  return visible
}
