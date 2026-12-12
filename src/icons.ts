/**
 * Simple line-art icons for the glasses' image containers. The display is monochrome and black is transparent, so
 * everything is drawn as white strokes on black. Each icon is drawn inside the box (x, y, w, h).
 */
type Ctx = CanvasRenderingContext2D

export type Icon = 'tee' | 'longsleeve' | 'jacket' | 'coat' | 'shorts' | 'pants' | 'cap' | 'beanie'
  | 'gloves' | 'umbrella' | 'boots' | 'windbreaker' | 'sun' | 'bolt'
export type Sky = 'clear' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

type Pt = [number, number]
function path(c: Ctx, x: number, y: number, w: number, h: number, pts: Pt[], close = true) {
  c.beginPath()
  pts.forEach(([px, py], i) => (i ? c.lineTo(x + px * w, y + py * h) : c.moveTo(x + px * w, y + py * h)))
  if (close) c.closePath()
  c.stroke()
}
function ring(c: Ctx, cx: number, cy: number, r: number) { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke() }
function dot(c: Ctx, cx: number, cy: number, r: number) { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill() }

const SHIRT_LONG: Pt[] = [[.3, .08], [.06, .3], [.1, .92], [.24, .92], [.3, .5], [.3, .95], [.7, .95], [.7, .5], [.76, .92], [.9, .92], [.94, .3], [.7, .08], [.58, .17], [.42, .17]]

const ICONS: Record<Icon, (c: Ctx, x: number, y: number, w: number, h: number) => void> = {
  tee: (c, x, y, w, h) => path(c, x, y, w, h, [[.3, .08], [.04, .3], [.2, .48], [.3, .4], [.3, .95], [.7, .95], [.7, .4], [.8, .48], [.96, .3], [.7, .08], [.58, .17], [.42, .17]]),
  longsleeve: (c, x, y, w, h) => path(c, x, y, w, h, SHIRT_LONG),
  jacket: (c, x, y, w, h) => { path(c, x, y, w, h, SHIRT_LONG); path(c, x, y, w, h, [[.5, .2], [.5, .95]], false) },
  coat: (c, x, y, w, h) => {
    path(c, x, y, w, h, [[.3, .05], [.06, .27], [.1, .78], [.24, .78], [.28, .45], [.26, 1], [.74, 1], [.72, .45], [.76, .78], [.9, .78], [.94, .27], [.7, .05], [.5, .24]])
    dot(c, x + .5 * w, y + .5 * h, 1.3); dot(c, x + .5 * w, y + .68 * h, 1.3); dot(c, x + .5 * w, y + .86 * h, 1.3)
  },
  shorts: (c, x, y, w, h) => path(c, x, y, w, h, [[.18, .15], [.82, .15], [.94, .88], [.56, .88], [.5, .5], [.44, .88], [.06, .88]]),
  pants: (c, x, y, w, h) => path(c, x, y, w, h, [[.26, .05], [.74, .05], [.8, .96], [.56, .96], [.5, .36], [.44, .96], [.2, .96]]),
  cap: (c, x, y, w, h) => {
    c.beginPath(); c.arc(x + .42 * w, y + .68 * h, .3 * w, Math.PI, 0); c.lineTo(x + .98 * w, y + .68 * h); c.lineTo(x + .98 * w, y + .78 * h)
    c.lineTo(x + .1 * w, y + .78 * h); c.closePath(); c.stroke()
  },
  beanie: (c, x, y, w, h) => {
    c.beginPath(); c.arc(x + .5 * w, y + .66 * h, .34 * w, Math.PI, 0); c.closePath(); c.stroke()
    path(c, x, y, w, h, [[.14, .66], [.86, .66], [.86, .86], [.14, .86]]); ring(c, x + .5 * w, y + .17 * h, .09 * h + 1)
  },
  gloves: (c, x, y, w, h) => {
    path(c, x, y, w, h, [[.28, .96], [.26, .44], [.34, .14], [.5, .06], [.64, .14], [.7, .42], [.82, .34], [.92, .5], [.74, .72], [.72, .96]])
    path(c, x, y, w, h, [[.27, .8], [.73, .8]], false)
  },
  umbrella: (c, x, y, w, h) => {
    c.beginPath(); c.arc(x + .5 * w, y + .56 * h, .44 * w, Math.PI, 0); c.lineTo(x + .5 * w + .44 * w * .5, y + .6 * h)
    c.lineTo(x + .5 * w, y + .56 * h); c.lineTo(x + .5 * w - .44 * w * .5, y + .6 * h); c.lineTo(x + .06 * w, y + .56 * h); c.stroke()
    path(c, x, y, w, h, [[.5, .56], [.5, .86]], false)
    c.beginPath(); c.arc(x + .42 * w, y + .86 * h, .08 * w, 0, Math.PI); c.stroke()
  },
  boots: (c, x, y, w, h) => path(c, x, y, w, h, [[.3, .06], [.58, .06], [.58, .58], [.92, .7], [.92, .94], [.18, .94], [.22, .6]]),
  windbreaker: (c, x, y, w, h) => {
    path(c, x, y, w, h, [[.42, .08], [.24, .26], [.26, .9], [.34, .9], [.4, .5], [.4, .95], [.8, .95], [.8, .5], [.86, .9], [.94, .9], [.94, .26], [.8, .08], [.66, .17]])
    path(c, x, y, w, h, [[.02, .34], [.18, .34]], false); path(c, x, y, w, h, [[.0, .52], [.16, .52]], false); path(c, x, y, w, h, [[.04, .7], [.18, .7]], false)
  },
  sun: (c, x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * .2
    ring(c, cx, cy, r)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 1.5, cy + Math.sin(a) * r * 1.5); c.lineTo(cx + Math.cos(a) * r * 2.2, cy + Math.sin(a) * r * 2.2); c.stroke()
    }
  },
  bolt: (c, x, y, w, h) => path(c, x, y, w, h, [[.58, .04], [.24, .56], [.47, .56], [.38, .96], [.78, .4], [.54, .4]]),
}
export function drawIcon(c: Ctx, icon: Icon, x: number, y: number, w: number, h: number) { ICONS[icon](c, x, y, w, h) }

function cloud(c: Ctx, x: number, y: number, w: number, h: number) {
  const base = y + h * .8
  c.beginPath()
  c.moveTo(x + w * .22, base)
  c.arc(x + w * .22, base - h * .17, h * .17, Math.PI / 2, Math.PI * 1.5)
  c.arc(x + w * .42, y + h * .38, h * .26, Math.PI * 1.05, Math.PI * 1.85)
  c.arc(x + w * .74, base - h * .22, h * .22, Math.PI * 1.45, Math.PI / 2)
  c.closePath()
  c.save(); c.fillStyle = '#000'; c.fill(); c.restore() // black fill hides whatever is behind the cloud
  c.stroke()
}

export function drawSky(c: Ctx, sky: Sky, x: number, y: number, w: number, h: number) {
  const cloudBox = (cy: number, ch: number) => cloud(c, x + w * .06, cy, w * .88, ch)
  switch (sky) {
    case 'clear': {
      const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * .2
      ring(c, cx, cy, r)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.4); c.lineTo(cx + Math.cos(a) * r * 2.1, cy + Math.sin(a) * r * 2.1); c.stroke()
      }
      break
    }
    case 'partly': {
      const cx = x + w * .34, cy = y + h * .34, r = h * .17
      ring(c, cx, cy, r)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        if (Math.cos(a) > -.1 && Math.sin(a) > -.1) continue // lower-right rays sit behind the cloud
        c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.4); c.lineTo(cx + Math.cos(a) * r * 1.95, cy + Math.sin(a) * r * 1.95); c.stroke()
      }
      cloud(c, x + w * .22, y + h * .3, w * .76, h * .68)
      break
    }
    case 'cloud': cloudBox(y + h * .12, h * .76); break
    case 'fog':
      cloudBox(y, h * .6)
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + w * (.12 + i * .06), y + h * (.72 + i * .11)); c.lineTo(x + w * (.88 - i * .06), y + h * (.72 + i * .11)); c.stroke() }
      break
    case 'rain':
      cloudBox(y, h * .62)
      for (let i = 0; i < 4; i++) { const px = x + w * (.24 + i * .16); c.beginPath(); c.moveTo(px, y + h * .72); c.lineTo(px - w * .06, y + h * .94); c.stroke() }
      break
    case 'snow':
      cloudBox(y, h * .62)
      for (let i = 0; i < 4; i++) dot(c, x + w * (.24 + i * .16) + (i % 2) * 2, y + h * (.78 + (i % 2) * .12), 2)
      break
    case 'storm':
      cloudBox(y, h * .6)
      path(c, x, y, w, h, [[.54, .6], [.4, .8], [.52, .8], [.44, .98]], false)
      break
  }
}
