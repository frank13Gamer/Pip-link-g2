export type Mode = 'driving' | 'walking'

export function directionsUrl(place: string, mode: Mode) {
  const query = new URLSearchParams({
    api: '1',
    destination: place.trim(),
    travelmode: mode,
    dir_action: 'navigate',
  })
  return 'https://www.google.com/maps/dir/?' + query
}

export function remember(places: string[], place: string) {
  const next = place.trim()
  return [next, ...places.filter((p) => p.toLowerCase() !== next.toLowerCase())].slice(0, 8)
}

export function mph(speed?: number) {
  return speed != null && Number.isFinite(speed) && speed >= 0
    ? String(Math.round(speed * 2.23694)).padStart(2, '0')
    : '--'
}

type Point = { bearing: number; metres: number; name: string; tracked: boolean }

/** Project actual waypoint offsets onto a ground plane. No road or route geometry is inferred. */
export function plot(canvas: HTMLCanvasElement, points: Point[], tilted: boolean) {
  const c = canvas.getContext('2d')
  if (!c) return
  c.clearRect(0, 0, 600, 300)
  const range = Math.max(100, ...points.map((p) => p.metres))
  const project = (east: number, north: number): [number, number] => {
    const scale = tilted ? 1 / (1 + north * 0.32) : 1
    return [300 + east * 125 * scale, (tilted ? 136 : 150) - north * (tilted ? 96 : 125) * scale]
  }
  c.strokeStyle = '#36704a'
  for (let i = -4; i <= 4; i++) {
    c.beginPath()
    c.moveTo(...project(i / 4, -1))
    c.lineTo(...project(i / 4, 1))
    c.moveTo(...project(-1, i / 4))
    c.lineTo(...project(1, i / 4))
    c.stroke()
  }
  c.fillStyle = '#97ff9b'
  c.font = 'bold 19px monospace'
  c.fillText('N ↑', 12, 26)
  c.fillText(Math.ceil(range) + ' M', 12, 286)
  c.fillText('◆', 294, project(0, 0)[1] + 6)
  for (const p of points.sort((a, b) => Number(a.tracked) - Number(b.tracked))) {
    const r = (p.bearing * Math.PI) / 180
    const [x, y] = project((Math.sin(r) * p.metres) / range, (Math.cos(r) * p.metres) / range)
    c.fillStyle = p.tracked ? '#ffcf76' : '#97ff9b'
    c.fillRect(x - 3, y - 4, 6, 6)
    c.fillText((p.tracked ? '★ ' : '') + p.name, Math.min(422, x + 6), y - 5, 168)
  }
}

// Google's encoded polyline format uses delta-coded signed coordinates in 1e-5 degrees.
export function decodePath(line: string) {
  let pos = 0,
    lat = 0,
    lng = 0
  const points: { lat: number; lng: number }[] = []
  function delta() {
    let result = 0
    for (let shift = 0; shift <= 25; shift += 5) {
      const v = line.charCodeAt(pos++) - 63
      if (!(v >= 0 && v <= 63)) throw Error('Invalid polyline')
      result |= (v & 31) << shift
      if (v < 32) return result & 1 ? ~(result >>> 1) : result >>> 1
    }
    throw Error('Invalid delta')
  }
  while (pos < line.length) {
    lat += delta()
    lng += delta()
    if (Math.abs(lat) > 9000000 || Math.abs(lng) > 18000000 || points.length >= 50000) throw Error('Invalid path')
    points.push({ lat: lat / 1e5, lng: lng / 1e5 })
  }
  if (points.length < 2) throw Error('Empty path')
  return points
}

type Location = { latitude: number; longitude: number }
export function trace(
  ctx: CanvasRenderingContext2D,
  pos: Location,
  path: ReturnType<typeof decodePath>,
  tilted: boolean,
) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  const scale = Math.min(w, h) / 2
  const east = 111320 * Math.cos((pos.latitude * Math.PI) / 180)
  ctx.save()
  ctx.clearRect(0, 0, w, h)
  ctx.translate(w / 2, h / 2)
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = w > 144 ? 5 : 3
  ctx.beginPath()
  const range = path.length
    ? Math.max(
        300,
        ...path.map((p) => Math.hypot((p.lng - pos.longitude) * east, (p.lat - pos.latitude) * 111320)),
      )
    : 300
  for (const p of path) {
    const y = ((p.lat - pos.latitude) * 111320) / range
    const x = ((p.lng - pos.longitude) * east) / range
    const factor = tilted ? 0.64 / (1 + y * 0.32) : 0.9
    ctx.lineTo(x * scale * factor, -y * scale * factor)
  }
  ctx.stroke()
  ctx.fillStyle = '#97ff9b'
  ctx.beginPath()
  ctx.arc(0, 0, w > 144 ? 8 : 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
