import mapbox from './mapbox.html?raw'
import html from './road.html?raw'
import type { Point, Plan } from './guidance'
import type { Mode } from './navigation'

export class RoadMap {
  private port?: MessagePort
  private timer = 0
  private ticket = 0
  private reject?: (err: Error) => void
  ready = false
  constructor(
    private frame: HTMLIFrameElement,
    private status: (msg: string) => void,
  ) {}
  connect(key: string, center: Point, onReady?: () => void, box = false) {
    this.close()
    const { port1, port2 } = new MessageChannel()
    this.port = port1
    this.frame.hidden = false
    this.frame.onload = () => {
      this.frame.onload = null
      this.frame.contentWindow?.postMessage({ key, center }, '*', [port2])
    }
    this.frame.srcdoc = box ? mapbox : html
    this.status(box ? 'Loading Mapbox…' : 'Loading Google Maps…')
    this.timer = window.setTimeout(() => {
      this.close()
      this.status('Maps timed out · check network and key restrictions.')
    }, 18000)
    port1.onmessage = ({ data }) => {
      if (this.port !== port1) return
      if (data.warning) this.status(data.warning)
      if (data.error && !data.ticket) {
        this.close()
        this.status(data.error)
      }
      if (data.ready && !this.ready) {
        this.ready = true
        clearTimeout(this.timer)
        this.status(box ? 'Mapbox loaded' : 'Google Maps loaded')
        onReady?.()
      }
      if (data.quality)
        this.status(
          data.quality === 'VECTOR'
            ? 'Google Maps · tilt ' + Math.round(data.tilt) + '°'
            : 'Google Maps · 2D fallback',
        )
    }
  }
  close() {
    this.clear()
    clearTimeout(this.timer)
    this.port?.close()
    this.port = undefined
    this.ready = false
    this.frame.onload = null
    this.frame.removeAttribute('srcdoc')
    this.frame.hidden = true
    this.status('')
  }
  clear() {
    this.reject?.(Error('Cancelled'))
    this.port?.postMessage({ clear: true })
  }
  move(center: Point | null, tilted: boolean, heading: number | null) {
    if (this.ready)
      this.port?.postMessage({
        camera: { center, tilt: tilted ? 45 : 0, heading: tilted ? (heading ?? 0) : 0 },
      })
  }
  zoom(level: 12 | 17) {
    if (this.ready) this.port?.postMessage({ zoom: level })
  }
  plot(plan: Plan, preview: boolean) {
    if (this.ready && plan.source === 'mapbox')
      this.port?.postMessage({ path: plan.steps.flatMap((s) => s.path), preview })
  }
  recenter() {
    this.port?.postMessage({ recenter: true })
  }
  calculate(origin: Point, destination: string, mode: Mode) {
    this.reject?.(Error('Cancelled'))
    const ticket = ++this.ticket,
      port = this.port!
    return new Promise<Plan>((resolve, reject) => {
      const finish = (error?: Error, plan?: Plan) => {
        this.reject = undefined
        clearTimeout(timeout)
        port.removeEventListener('message', receive)
        if (error) reject(error)
        else resolve(plan!)
      }
      const timeout = setTimeout(() => {
        finish(Error('Route timed out'))
        port.postMessage({ cancel: true })
      }, 16000)
      const receive = ({ data }: MessageEvent) => {
        if (data.ticket === ticket) finish(data.error ? Error(data.error) : undefined, data.plan)
      }
      this.reject = finish
      port.addEventListener('message', receive)
      const coords = destination.split(',').map(Number)
      const target =
        coords.length === 2 && coords.every(Number.isFinite)
          ? { lat: coords[0], lng: coords[1] }
          : destination
      port.postMessage({
        ticket,
        request: { origin, destination: target, travelMode: mode === 'walking' ? 'WALKING' : 'DRIVING' },
      })
    })
  }
}
