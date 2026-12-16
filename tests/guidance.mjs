import test from 'node:test'
import assert from 'node:assert/strict'
import { geometry, streetRoute, locate, project, smooth, validFix } from '../src/guidance.ts'

test('line projection advances only along matched geometry and estimates remaining time', () => {
  const a = { lat: 0, lng: 0 },
    b = { lat: 0, lng: 0.001 },
    c = { lat: 0.001, lng: 0.001 }
  const line = geometry({
    steps: [
      { path: [a, b], instruction: 'East', seconds: 10 },
      { path: [b, c], instruction: 'Left', seconds: 20 },
    ],
  })
  const start = locate(line, { lat: 0, lng: 0.0005 }, 5)
  assert.equal(start.instruction, 'Left')
  assert.ok(Math.abs(start.turn - 55.66) < 0.1)
  assert.equal(Math.round(start.seconds), 25)
  const next = locate(line, { lat: 0.0005, lng: 0.001 }, 5, start.progress)
  assert.equal(next.index, 1)
  assert.equal(next.instruction, 'Destination')
  assert.equal(Math.round(next.seconds), 10)
  assert.equal(locate(line, { lat: 0.01, lng: 0.01 }, 5), undefined)
  assert.equal(locate(line, c, 6).arrived, true)
  assert.equal(locate(line, c, 30).arrived, false)
  assert.throws(() => geometry({ steps: [] }))
})
test('north up stays fixed, tilted heading rotates, heading smoothing crosses north', () => {
  const origin = { lat: 0, lng: 0 },
    east = { lat: 0, lng: 0.001 }
  assert.ok(project(origin, east, '2d', 90, 200).x > 0.5)
  assert.ok(project(origin, east, '3d', 90, 200).y < 0)
  assert.ok(project(origin, east, '3d', null, 200).x > 0.5)
  assert.ok(smooth(359, 1) > 359)
})
test('fix filter rejects stale, invalid and low precision samples', () => {
  const now = Date.now(),
    point = { latitude: 12, longitude: -58 }
  assert.ok(validFix({ ...point, timestamp: now / 1000 }, now))
  for (const change of [
    { timestamp: now - 16000 },
    { latitude: 91 },
    { longitude: NaN },
    { accuracy: 61 },
    { accuracy: -1 },
  ])
    assert.equal(validFix({ ...point, ...change }, now), false)
})

import { turnArrow } from '../src/navigation.ts'
test('navigator distinguishes the next turn from the following instruction', () => {
  const points = [0, 1, 2, 3].map(n => ({ lat: 0, lng: n / 1000 }))
  const line = geometry({ steps: ['East', 'Turn right', 'Sharp left'].map((instruction, i) =>
    ({ instruction, path: points.slice(i, i + 2) })), warnings: [] })
  const cue = locate(line, points[0], 5)
  assert.equal(turnArrow(cue.instruction), '→')
  assert.equal(turnArrow(cue.then), '←')
  assert.equal(turnArrow('Make a U-turn'), '↶')
  assert.equal(locate(line, points[3], 5).then, undefined)
})

test('turn badges skip the position, destination, edges and other badges without renumbering', async () => {
  const {turnPins} = await import('../src/guidance.ts')
  const pins = points => turnPins(points, [90,0], 288, 61)
  assert.deepEqual(pins([[0,0],[30,20]]), [{x:30,y:20,number:2}])
  assert.deepEqual(pins([[35,0],[40,0]]), [{x:35,y:0,number:1}])
  assert.deepEqual(pins([[85,0],[20,59]]), [])
  assert.deepEqual(pins([[Infinity,Infinity],[-144,0]]), [])
})

import { coordinates, destination, osrmURL, preference, providers } from '../src/providers.ts'
import { lockToken, unlockToken } from '../src/mapToken.ts'
import { streets } from '../src/streets.ts'

test('new installs choose Mapbox, existing selections and legacy Google credentials survive upgrades', () => {
  assert.deepEqual(Object.keys(providers).filter(id => providers[id].hud !== 'none'), ['osm'])
  assert.equal(providers.google.hud,'none')
  assert.equal(preference(undefined, false), 'mapbox')
  assert.equal(preference(undefined, true), 'google')
  for (const id of Object.keys(providers)) assert.equal(preference(id, true), id)
  assert.equal(preference('__proto__', false), 'mapbox')
  assert.deepEqual(
    Object.keys(providers).filter((id) => providers[id].hud === 'local'),
    ['osm'],
  )
})
test('place identity keeps marker ids, original addresses and routing coordinate order', () => {
  const a = destination('markers', { id: 1, name: 'Port', lat: 43.7384, lng: 7.4246 })
  const b = destination('markers', { id: 2, name: 'Port', lat: 43.739, lng: 7.427 })
  assert.notEqual(a.id, b.id)
  for (const source of ['favorites', 'recentPlaces']) {
    assert.equal(destination(source, 'Port, Monaco').target, 'Port, Monaco')
    assert.throws(() => destination(source, '  '))
  }
  const start = coordinates(a.target),
    end = coordinates(b.target)
  assert.match(osrmURL('walking', start, end), /5001\/route\/v1\/foot\/7.4246,43.7384;7.427,43.739/)
  assert.match(osrmURL('driving', start, end), /5000\/route\/v1\/driving/)
  assert.throws(() => coordinates('91,0'))
  assert.equal(coordinates('Monaco'), undefined)
  assert.throws(() => streets('{"type":"FeatureCollection","features":[]}'))
})
test('map credential encryption authenticates the passphrase and detects damage', async () => {
  const value = crypto.randomUUID(),
    pass = crypto.randomUUID()
  const blob = await lockToken(value, pass)
  assert.ok(!JSON.stringify(blob).includes(value))
  assert.equal(await unlockToken(blob, pass), value)
  await assert.rejects(unlockToken(blob, crypto.randomUUID()))
  blob.cipher[0] ^= 1
  await assert.rejects(unlockToken(blob, pass))
})

test('street layer accepts only independently sourced local geometry', () => {
  const steps = [{path:[{lat:1,lng:1},{lat:1,lng:1.001}],instruction:'East'}]
  for (const source of ['mapbox','google',undefined,'osm']) {
    const route = geometry({source,steps,warnings:[]})
    assert.equal(streetRoute(route),source === 'osm' ? route : undefined)
  }
})

import { powerPolicy, profiles, locationChange, profile } from '../src/power.ts'
import { changedFields } from '../src/frameQueue.ts'

test('power profiles share one GPS demand and preserve navigation across lifecycle changes', () => {
  const idle = {foreground:true,connected:true,hudMap:false,phoneMap:false,navigation:false,stationary:false,compass:true}
  assert.equal(profile('invalid'),'STANDARD')
  for (const p of profiles) {
    const policy = overrides => powerPolicy(p,{...idle,...overrides})
    assert.equal(policy({}).interval,0)
    assert.equal(policy({}).heading,0)
    const map = policy({hudMap:true})
    assert.ok(map.interval > 0 && map.heading > 0 && !map.high)
    assert.equal(locationChange(map.interval,false,policy({hudMap:true,phoneMap:true})),false)
    assert.equal(locationChange(map.interval,false,policy({})),true)
    assert.ok(policy({phoneMap:true,stationary:true}).interval > map.interval)
    assert.equal(policy({hudMap:true,compass:false}).heading,0)
    assert.equal(policy({hudMap:true,connected:false}).interval,0)
    assert.equal(policy({phoneMap:true,foreground:false}).interval,0)
    for (const extra of [{}, {connected:false}, {foreground:false}]) {
      const nav = policy({...extra,navigation:true})
      assert.ok(nav.high && nav.interval === 1000)
      assert.equal(nav.heading,0)
      assert.equal(nav.viewing,false)
    }
    assert.equal(policy({connected:false}).display,false)
    assert.equal(policy({foreground:false}).animate,false)
    assert.equal(policy({connected:true}).display,true)
    assert.equal(map.animate,p !== 'POWER SAVER')
  }
})

test('HUD diff skips identical text and retries fields missing from the successful snapshot', () => {
  const last = {1:'MAP',2:'LEFT'}
  assert.deepEqual(changedFields(last,{...last}),[])
  assert.deepEqual(changedFields(last,{1:'MAP',2:'RIGHT',3:'ETA'}),[2,3])
  assert.deepEqual(changedFields({...last,2:'RIGHT'},{1:'MAP',2:'RIGHT',3:'ETA'}),[3])
})

import { beeperIssue } from '../src/messages.ts'
test('Beeper diagnostics distinguish access, insert and receipt failures without echoing input', () => {
  const codes = ['READ_DENIED','SEND_DENIED','UNAVAILABLE','INVALID_ROOM','INVALID_TEXT',
    'PROVIDER_SECURITY','NULL_INSERT','BAD_RECEIPT','DUPLICATE','PROVIDER']
  assert.equal(new Set(codes.map(beeperIssue)).size, codes.length)
  assert.equal(beeperIssue('private content'), beeperIssue('PROVIDER'))
})

import { atlasMode } from '../src/providers.ts'
import { masked, connectionStatus } from '../src/services.ts'
test('local basemap is opt-in and only OSM provides local route guidance', () => {
  for (const provider of Object.keys(providers)) {
    assert.equal(atlasMode(provider,false), provider==='osm' ? 'navigation' : 'off')
    assert.equal(atlasMode(provider,true), provider==='osm' ? 'navigation' : provider==='mapbox' ? 'streets' : 'off')
  }
})
test('manager masks short values and separates permission, quota and outage states', () => {
  assert.equal(masked('abcd'),'••••')
  assert.equal(masked('1234567890'),'••••7890')
  assert.equal(new Set([401,403,429,503].map(connectionStatus)).size,4)
})

import { bounds, Nearby, delayMs, reusable, roadQuery, parseWays, timeoutMs } from '../src/nearby.ts'
import { clipLine, skipDetail } from '../src/streets.ts'
import { readFileSync } from 'node:fs'
const area={center:{lat:43.7384,lng:7.4246},mode:'walking',light:false,wide:false,endpoint:'http://127.0.0.1:5002'}
test('road queries scale longitude and filter by travel mode',()=>{
  const [s,w,n,e]=bounds(area)
  assert.ok(Math.abs((n-s)*111320-1600)<.01)
  assert.ok(e-w>n-s)
  assert.equal(bounds({...area,center:{lat:0,lng:179.999}})[3],180)
  assert.throws(()=>bounds({...area,center:{lat:NaN,lng:0}}))
  assert.match(roadQuery(area),/footway/)
  assert.doesNotMatch(roadQuery({...area,mode:'driving'}),/footway/)
  assert.throws(()=>parseWays('not JSON',area))
})
test('nearby requests coalesce, cancel on movement or zoom, and obey retry budget',()=>{
  const state=new Nearby()
  const first=state.begin(area,0)
  assert.ok(first)
  assert.equal(state.begin(area,5000),undefined)
  assert.equal(reusable(area,{...area,center:{...area.center,lat:43.74}}),true)
  assert.equal(reusable(area,{...area,center:{...area.center,lat:43.742}}),false)
  assert.equal(state.begin({...area,wide:true},10000),undefined)
  assert.ok(first.signal.aborted)
  assert.equal(state.finish(first,12000),false)
  const next=state.begin(area,30000)
  state.stop(true)
  assert.equal(state.finish(next,31000),false)
  assert.equal(state.begin(area,32000),undefined)
  assert.ok(timeoutMs<30000)
  assert.ok(delayMs(2,0)>delayMs(1,1))
  assert.equal(delayMs(2,0,180000),180000)
})
test('clip through viewport, discard outside lines and preserve endpoints',()=>{
  assert.deepEqual(clipLine(-20,0,20,0,10,5),[-10,0,10,0])
  assert.equal(clipLine(-15,2,0,16,10,5),undefined)
  assert.deepEqual(clipLine(0,-20,0,20,10,5),[0,-5,0,5])
  assert.ok(skipDetail(.5,.1,false,false))
  assert.ok(!skipDetail(.5,.1,true,true))
})
test('real Overpass geometry filters by mode and survives a cancelled refresh',
  {skip:!process.env.PIP_OVERPASS_JSON},()=>{
  const text=readFileSync(process.env.PIP_OVERPASS_JSON,'utf8')
  const walking=parseWays(text,area)
  const car=parseWays(text,{...area,mode:'driving'})
  assert.ok(walking.length>car.length && car.length>0)
  const cache=new Nearby()
  cache.finish(cache.begin(area,0),500,walking)
  assert.equal(cache.begin(area,60000),undefined)
  const wide=cache.begin({...area,wide:true},61000)
  assert.equal(cache.roads,walking)
  cache.stop()
  assert.equal(cache.finish(wide,62000,car),false)
  assert.equal(cache.roads,walking)
})
