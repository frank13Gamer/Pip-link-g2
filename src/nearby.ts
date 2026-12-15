import type { Point } from './guidance.ts'
import type { Mode } from './navigation.ts'
import { streetLines, type Street } from './streets.ts'

export const endpoints = ['https://overpass-api.de', 'https://overpass.private.coffee', 'http://127.0.0.1:5002'] as const
export type Area = { center: Point; mode: Mode; wide: boolean; light: boolean; endpoint: string }
export const timeoutMs = 22000
export const radiusM = (a: Area) => (a.light ? 600 : 800) * (a.wide ? 2 : 1)
const lonScale = (lat: number) => 111320 * Math.cos(lat * Math.PI / 180)

export function bounds(a: Area) {
  const { lat, lng } = a.center
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>85 || Math.abs(lng)>180)
    throw Error('Outside coverage')
  const dy = radiusM(a)/111320, dx = radiusM(a)/lonScale(lat)
  return [lat-dy, Math.max(-180,lng-dx), lat+dy, Math.min(180,lng+dx)]
}

const drive = 'motorway|trunk|primary|secondary|tertiary|residential|living_street|unclassified|service|road'
const walk = 'pedestrian|steps|footway|path|cycleway|track'
export function roadQuery(a: Area) {
  const classes = drive+(a.mode==='walking' ? '|'+walk : '')
  const bbox = bounds(a).map(v=>v.toFixed(5)).join(',')
  return '[out:json][timeout:16];way["highway"~"^('+classes+')(_link)?$"]('+bbox+');out body geom('+bbox+');'
}

export function parseWays(text:string, area:Area) {
  const data = JSON.parse(text)
  if (data?.remark || !Array.isArray(data?.elements)) throw Error('Invalid road response')
  const allowed = new RegExp('^('+drive+(area.mode==='walking'?'|'+walk:'')+')(_link)?$')
  const lines = []
  for (const way of data.elements) {
    if (way?.type !== 'way' || !allowed.test(way.tags?.highway) || !Array.isArray(way.geometry)) continue
    if (area.light && way.tags.service === 'parking_aisle') continue
    // Overpass clips long ways using null nodes. Never bridge the gaps.
    let coordinates: number[][] = []
    for (const p of way.geometry) {
      if (!p) { coordinates=[]; continue }
      coordinates.push([p.lon,p.lat])
      if (coordinates.length === 2)
        lines.push({properties:way.tags,geometry:{type:'LineString',coordinates}})
    }
  }
  return lines.length ? streetLines(lines) : []
}

function distance(a:Point,b:Point) {
  return Math.hypot((a.lat-b.lat)*111320,(a.lng-b.lng)*lonScale(a.lat))
}
export function reusable(a:Area,b:Area) {
  return a.endpoint===b.endpoint && a.mode===b.mode && a.light===b.light && a.wide===b.wide &&
    distance(a.center,b.center) < (a.light ? 400 : 300)
}
export function delayMs(failures:number, jitter:number, retryAfter=0) {
  return Math.max(retryAfter,Math.min(900000,30000*2**Math.min(5,failures-1))*(1+jitter*.25))
}

type Entry = { area: Area; at: number; roads: Street[] }
export class Nearby {
  private entries: Entry[] = []
  private pending?: AbortController
  private target?: Area
  private next = 0
  private failures = 0
  private current?: Entry
  error = ''
  get roads() { return this.current?.roads }
  get loading() { return !!this.pending }
  describe(now:number) {
    const e = this.current
    const age = e ? Math.floor((now-e.at)/60000) : 0
    const status = this.loading ? 'LOADING' : this.error || (!e ? 'WAITING' : age>=15 ? 'STALE' : 'LIVE')
    const wait = Math.ceil((this.next-now)/1000)
    return status+(e ? ' · '+(this.error || this.loading ? 'CACHE ' : '')+age+'m · ±'+radiusM(e.area)+'m' : '')+
      (this.error && wait>0 ? ' · retry '+wait+'s' : '')
  }
  stop(clear=false) {
    this.pending?.abort()
    this.pending = this.target = undefined
    if (clear) { this.entries=[]; this.current=undefined; this.error='' }
  }
  // The request budget survives cancellation, provider changes and manual cache clears.
  begin(area:Area,now:number) {
    if (this.target && !reusable(this.target,area)) this.stop()
    if (this.pending) return
    const hit = this.entries.find(e=>reusable(e.area,area) && now-e.at<900000)
    if (hit) { this.current=hit; this.error=''; return }
    if (this.current && distance(this.current.area.center,area.center)>radiusM(this.current.area)*2)
      this.current=undefined
    if (now<this.next) { this.error ||= 'COOLDOWN'; return }
    this.target=area
    this.next=now+(area.light ? 60000 : 30000)
    this.pending=new AbortController()
    return this.pending
  }
  finish(ticket: AbortController, now:number, roads?:Street[], reason='NO COVERAGE', retryAfter=0) {
    if (this.pending!==ticket || !this.target) return false
    this.pending=undefined
    if (!roads?.length) {
      this.error=reason
      this.next=Math.max(this.next,now+delayMs(++this.failures,Math.random(),retryAfter))
    } else {
      this.current={area:this.target,at:now,roads}
      this.entries=[this.current,...this.entries].slice(0,2)
      this.error=''
      this.failures=0
    }
    return true
  }
}
