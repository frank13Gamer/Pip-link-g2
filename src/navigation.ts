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

export function turnArrow(instruction: string) {
  if (/^arrived|^destination$/i.test(instruction)) return '◆'
  if (/u[- ]turn/i.test(instruction)) return '↶'
  const turn = instruction.match(/\b(left|right)\b/i)
  return turn ? (turn[1].toLowerCase() === 'right' ? '→' : '←') : '↑'
}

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
