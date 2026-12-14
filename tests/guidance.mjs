import test from 'node:test'
import assert from 'node:assert/strict'
import { geometry, locate, project, smooth, validFix } from '../src/guidance.ts'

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
