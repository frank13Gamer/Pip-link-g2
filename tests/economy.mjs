import test from 'node:test'
import assert from 'node:assert/strict'
import { available, bonus, item, migrate, nextFriday, pool, post, prepare, refresh, shop } from '../src/economy.ts'
import { earn, newProgress, undo, points } from '../src/progression.ts'
import { decodePath } from '../src/navigation.ts'

const player = (caps = 0) => ({ xp: 0, caps, progress: newProgress() })
const trade = (w, id, use = false, time = Date.now()) =>
  prepare(w, id, use, w.economy.serial, w.economy.stock.week, time)

test('migrate without minting, reject invalid saves and amounts, retain 100 entries', () => {
  const w = player(17)
  const e = migrate(w)
  assert.equal(e.earned, 17)
  assert.equal(e.ledger.length, 0)
  for (const amount of [0, -1, NaN, 1.5, Infinity]) assert.equal(post(w, 'reward', amount, 'focus', 'bad'), false)
  assert.equal(post(w, 'purchase', 18, 'kit', 'bad'), false)
  assert.equal(w.caps, 17)
  for (let i = 0; i < 101; i++) post(w, 'reward', 5, 'habits', 'r' + i)
  assert.equal(e.ledger.length, 100)
  assert.equal(e.earned, 522)
  assert.equal(migrate(structuredClone(w)).ledger[0].balance, 522)
  assert.throws(() => migrate({ ...w, economy: {} }))
  assert.throws(() => migrate({ ...w, caps: null }))
})
test('quest, objective, focus, duplicate delivery, purchase and original undo', () => {
  const w = player()
  const q = earn(w, 'quests', 25, 0, 'quest:10:1')
  earn(w, 'quests', 25, 0, 'quest:10:1')
  const h = earn(w, 'habits', 5)
  const f = earn(w, 'focus', 15, 0, 'focus:1')
  assert.equal(w.caps, 45)
  assert.equal(w.xp, 50)
  assert.equal(w.progress.total.quests, 1)
  const draft = trade(w, 'kit')
  assert.equal(w.caps, 45)
  Object.assign(w, draft)
  assert.equal(w.caps, 10)
  assert.equal(w.economy.owned[0].quantity, 1)
  assert.equal(w.economy.ledger[0].amount, 35)
  assert.equal(w.economy.ledger[0].balance, 10)
  assert.equal(trade(w, 'kit'), undefined)
  undo(w, 'quests', q)
  undo(w, 'quests', q)
  undo(w, 'habits', h)
  undo(w, 'focus', f)
  assert.equal(w.caps, -35)
  assert.equal(w.xp, 0)
  assert.equal(w.economy.earned, 0)
  assert.equal(w.economy.spent, 35)
  assert.equal(points(w), 0)
  assert.equal(trade(w, 'buff'), undefined)
})
test('bounded stacks, use once, effect expiry across restart, unknown items inert', () => {
  const w = player(500)
  const e = migrate(w)
  const now = Date.now()
  assert.equal(trade(w, 'buff', true), undefined)
  assert.equal(trade(w, 'unknown'), undefined)
  for (let i = 0; i < 9; i++) Object.assign(w, trade(w, 'buff'))
  assert.equal(prepare(w, 'mint', false, e.serial, e.stock.week), undefined)
  assert.equal(available(w, 'buff', false), 'LIMIT REACHED')
  Object.assign(w, trade(w, 'buff', true, now))
  const copy = JSON.parse(JSON.stringify(w))
  const bag = migrate(copy)
  assert.equal(bag.owned[0].quantity, 8)
  assert.equal(trade(copy, 'buff', true), undefined)
  assert.equal(bonus(bag, 'STR', now), 2)
  assert.equal(bonus(bag, 'HP', now), 0)
  assert.equal(bonus(bag, 'RAD', now), 0)
  refresh(bag, new Date(now + 1800000))
  assert.equal(bag.effects.length, 0)
  bag.owned.push({ id: 'missing', quantity: 2 })
  assert.equal(trade(copy, 'missing', true), undefined)
  assert.equal(bag.owned[1].quantity, 2)
  assert.equal(new Set([...shop, ...pool].map((i) => i.id)).size, shop.length + pool.length)
})
test('Friday midnight across both DST changes, persistent stock and westbound travel', () => {
  const old = process.env.TZ
  try {
    process.env.TZ = 'America/New_York'
    for (const [m, d, hours] of [
      [2, 6, 167],
      [9, 30, 169],
    ]) {
      const start = new Date(2026, m, d)
      const w = player(100)
      const e = migrate(w, start)
      const end = nextFriday(e)
      assert.equal((end - start) / 3600000, hours)
      const chosen = e.stock.ids[0]
      const ordered = trade(w, chosen, false, +start)
      assert.equal(trade(ordered, chosen, false, +start), undefined)
      const saved = migrate(JSON.parse(JSON.stringify(ordered)))
      assert.deepEqual(saved.stock.ids, e.stock.ids)
      assert.equal(refresh(saved, new Date(+end - 1)), false)
      assert.equal(refresh(saved, end), true)
      assert.equal(saved.stock.sold.length, 0)
      assert.equal(saved.owned[0].id, chosen)
      assert.equal(new Set(saved.stock.ids).size, 6)
      assert.ok(saved.stock.ids.every((id) => !e.stock.ids.includes(id)))
      assert.ok(saved.stock.ids.every(item))
      process.env.TZ = 'America/Los_Angeles'
      assert.equal(refresh(saved, end), false)
      process.env.TZ = 'America/New_York'
      assert.equal(refresh(saved, end), false)
    }
  } finally {
    if (old) process.env.TZ = old
    else delete process.env.TZ
  }
})
test('decode published polyline algorithm example and reject incomplete paths', () => {
  assert.deepEqual(decodePath('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [
    { lat: 38.5, lng: -120.2 },
    { lat: 40.7, lng: -120.95 },
    { lat: 43.252, lng: -126.453 },
  ])
  assert.throws(() => decodePath('_'))
  assert.throws(() => decodePath(''))
})

test('a focus payout during a purchase survives the serialized write', async () => {
  const { publish } = await import('../src/economy.ts')
  const w = player(20)
  migrate(w)
  const draft = trade(w, 'mint')
  earn(w, 'focus', 15)
  publish(w, draft, undefined, 20)
  assert.equal(w.caps, 20)
  assert.deepEqual(
    w.economy.ledger.map((t) => t.balance),
    [20, 5],
  )
  assert.equal(w.economy.earned, 35)
  assert.equal(w.economy.spent, 15)
})

test('Overseer grants known stock without charging, rerolling or changing rewards', async () => {
  const { grant, equipped } = await import('../src/economy.ts')
  const w = player(10)
  const e = migrate(w)
  const stock = structuredClone(e.stock)
  assert.equal(grant(w, 'missing', 1), undefined)
  assert.equal(grant(w, 'buff', 0), undefined)
  assert.equal(grant(w, 'buff', 1.5), undefined)
  assert.equal(grant(w, 'buff', 10), undefined)
  assert.equal(equipped(w, 'dust'), '')
  for (const i of [...shop, ...pool]) {
    const draft = grant(w, i.id, i.stackable ? 9 : 1)
    assert.ok(draft)
    assert.equal(grant(draft, i.id, 1), undefined)
    Object.assign(w, draft)
  }
  assert.deepEqual(w.economy.stock, stock)
  assert.equal(e.owned.length, 0)
  assert.equal(w.caps, 10)
  assert.equal(w.economy.ledger.length, 0)
  assert.equal(equipped(w, 'dust'), 'dust')
  assert.equal(equipped(w, 'buff'), '')
  assert.equal(points(w), 0)
})
