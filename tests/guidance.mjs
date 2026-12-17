import test from 'node:test'
import assert from 'node:assert/strict'
import { geometry, locate, smooth, validFix } from '../src/guidance.ts'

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
test('heading smoothing crosses north', () => {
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

import { coordinates, destination } from '../src/places.ts'
import { lockToken, unlockToken } from '../src/mapToken.ts'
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
  assert.throws(() => coordinates("91,0"))
  assert.equal(start.lng,7.4246); assert.equal(end.lat,43.739)
  assert.equal(coordinates('Monaco'), undefined)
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

import { beeperIssue, sendStatus } from '../src/messages.ts'
test('Beeper diagnostics distinguish access, insert and receipt failures without echoing input', () => {
  const codes = ['READ_DENIED','SEND_DENIED','UNAVAILABLE','INVALID_ROOM','INVALID_TEXT',
    'PROVIDER_SECURITY','NULL_INSERT','BAD_RECEIPT','PREPARE_FAILED','INSERT_ARGUMENT','INSERT_EXCEPTION','MISSING_ID','MALFORMED_URI','POST_INSERT','ROOM_MISMATCH','DUPLICATE','PROVIDER','ROOM_ABSENT','INSERT_SECURITY','INSERT_REMOTE','UNKNOWN_SEND','ALREADY_ACCEPTED']
  assert.equal(new Set(codes.map(beeperIssue)).size, codes.length)
  assert.equal(beeperIssue('private content'), beeperIssue('PROVIDER'))
})

import { masked, connectionStatus } from '../src/services.ts'
test('manager masks short values and separates permission, quota and outage states', () => {
  assert.equal(masked('abcd'),'••••')
  assert.equal(masked('1234567890'),'••••7890')
  assert.equal(new Set([401,403,429,503].map(connectionStatus)).size,4)
})

import { autocompleteBody, detailsPath, routeRequest } from '../src/places.ts'
test('search keeps the typed query separate from the selected Google place', () => {
  const input = 'Union Station & Main'
  assert.deepEqual(JSON.parse(autocompleteBody(' '+input+' ','session')), {input,sessionToken:'session'})
  assert.equal(detailsPath('abc/?','a+b'),'places/abc%2F%3F?sessionToken=a%2Bb')
  const origin = {lat:43.739,lng:7.427}
  assert.throws(() => routeRequest(origin,input,'walking'))
  assert.throws(() => routeRequest(origin,'90,190','walking'))
  assert.deepEqual(routeRequest(origin,'43.7384,7.4246','walking'), {
    origin, destination:{lat:43.7384,lng:7.4246}, travelMode:'WALKING',
  })
  assert.equal(routeRequest(origin,'43.7384,7.4246','driving').travelMode,'DRIVING')
})

test('route requests retain an explicit place resource across modes and reject invalid IDs', () => {
  const origin = {lat:43.739,lng:7.427}
  for (const mode of ['walking','driving']) {
    assert.equal(routeRequest(origin,'43.7384,7.4246',mode,'chosen-id').destination,'places/chosen-id')
    assert.deepEqual(routeRequest(origin,'43.7384,7.4246',mode).destination,{lat:43.7384,lng:7.4246})
    assert.throws(() => routeRequest(origin,'43.7384,7.4246',mode,'bad/id'))
  }
})

test('journal lookup never recommends resending a missing or ambiguous record', () => {
  assert.match(sendStatus('CONFIRMED_SENT'), /Accepted/)
  assert.match(sendStatus('REJECTED'), /review draft/)
  assert.match(sendStatus('NOT_ATTEMPTED'), /verify/)
  assert.match(sendStatus('UNKNOWN'), /inspect/)
  assert.equal(sendStatus(undefined),sendStatus('UNKNOWN'))
})
test('saved destinations retain only the selected ID in each list', async () => {
  const {linkPlace,detailsPath} = await import('../src/places.ts')
  const favorites = linkPlace([], 'favorites', ['Library'], 'a')
  const both = linkPlace(favorites, 'recentPlaces', ['Library'], 'b')
  assert.deepEqual(linkPlace(both, 'recentPlaces', []), favorites)
  assert.deepEqual(linkPlace(favorites, 'favorites', ['Library']), [])
  assert.deepEqual(linkPlace(favorites, 'favorites', ['Library'], 'c'), [{source:'favorites',query:'Library',id:'c'}])
  assert.equal(detailsPath('saved',''), 'places/saved')
})

import { schematic } from '../src/schematic.ts'

test('route line moves only on a new display pixel and marks arrival at the flag', () => {
  const a = { lat: 0, lng: 0 }, b = { lat: 0, lng: 0.01 }
  const line = geometry({steps:[{path:[a,b],instruction:'East'}],warnings:[]})
  const at = (lng,accuracy=4) => schematic(line,locate(line,{lat:0,lng},accuracy))
  assert.equal(at(0).cursor.x,16)
  assert.equal(at(.005).cursor.x,136)
  assert.equal(at(.005).key,at(.005001).key)
  assert.notEqual(at(.005).key,at(.006).key)
  assert.equal(at(.0099).arrived,true)
  assert.equal(at(.0099).cursor.x,256)
  assert.equal(at(.01,30).arrived,false)
  assert.notEqual(at(.01,30).key,at(.01).key)
  assert.equal(schematic(line,undefined).cursor,null)
})

test('reroute replaces the bend profile and resets progress at the new origin', () => {
  const a={lat:0,lng:0}, b={lat:0,lng:.001}, c={lat:.001,lng:.001}
  const trip = path => geometry({steps:[{path,instruction:'Continue'}],warnings:[]})
  const first=trip([a,b,c]), replacement=trip([b,c,{lat:.001,lng:.002}])
  const before=schematic(first,locate(first,b,3))
  const after=schematic(replacement,locate(replacement,b,3))
  assert.equal(before.cursor.x,136)
  assert.equal(after.cursor.x,16)
  assert.ok(before.ys.at(-1)<before.ys[0])
  assert.ok(after.ys.at(-1)>after.ys[0])
  assert.notEqual(before.key,after.key)
  assert.notEqual(schematic(first,undefined).key,schematic(replacement,undefined).key)
  assert.equal(schematic(replacement,locate(replacement,c,3)).cursor.x,136)
  assert.ok(after.ys.every(y=>y>=44 && y<=120))
})
