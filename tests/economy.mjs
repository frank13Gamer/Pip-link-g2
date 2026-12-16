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
  const w = player(1000)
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
  assert.equal(trade(copy, 'buff', true, now), undefined)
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
  const w = player(105)
  migrate(w)
  const draft = trade(w, 'mint')
  earn(w, 'focus', 15)
  publish(w, draft, undefined, 105)
  assert.equal(w.caps, 20)
  assert.deepEqual(
    w.economy.ledger.map((t) => t.balance),
    [20, 5],
  )
  assert.equal(w.economy.earned, 120)
  assert.equal(w.economy.spent, 100)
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

import { expedition, grant, equipped } from '../src/economy.ts'
import { ceiling, rules } from '../src/condition.ts'

test('legacy wallet keeps stock, purchases, credits and stats when condition is added', () => {
  const w = player(250)
  migrate(w)
  Object.assign(w,trade(w,'stim'))
  delete w.economy.condition
  const snapshot = structuredClone(w)
  const condition = migrate(w).condition
  assert.equal(condition.hp,100)
  assert.equal(condition.rad,0)
  const upgraded = structuredClone(w)
  delete upgraded.economy.condition
  assert.deepEqual(upgraded,snapshot)
  for (const invalid of [null, {version:2}, {...condition,hp:101}, {...condition,rad:-1}, {...condition,history:[{}]}])
    assert.throws(()=>migrate({...w,economy:{...w.economy,condition:invalid}}))
})

test('expeditions apply once, radiation limits HP, zero HP allows recovery without purchases', () => {
  const w=player()
  migrate(w)
  const visit = id => Object.assign(w,expedition(w,id,w.economy.serial))
  assert.equal(expedition(w,'unknown',0),undefined)
  assert.equal(expedition(w,'rest',0),undefined)
  visit('ruins')
  assert.equal(expedition(w,'ruins',0),undefined)
  visit('ruins')
  assert.equal(ceiling(w.economy.condition),75)
  visit('rest')
  assert.equal(w.economy.condition.hp,75)
  for(let i=0;i<4;i++) visit('ruins')
  assert.equal(w.economy.condition.rad,100)
  assert.equal(w.economy.condition.hp,0)
  assert.equal(expedition(w,'trail',w.economy.serial),undefined)
  visit('rest')
  assert.equal(w.economy.condition.hp,25)
  assert.equal(w.caps,0)
  const saved=structuredClone(w.economy.condition)
  refresh(w.economy,new Date(Date.now()+10*86400000))
  earn(w,'habits',5)
  assert.deepEqual(w.economy.condition,saved)
})

test('FIELD mission item drops are deterministic across review and confirmation', () => {
  const w=player()
  migrate(w)
  const now=123456789
  const preview=expedition(w,'trail',w.economy.serial,now)
  const repeated=expedition(w,'trail',w.economy.serial,now)
  assert.deepEqual(repeated,preview)
  assert.equal(preview.reward,'kit')
  assert.equal(preview.economy.owned.find(o=>o.id==='kit').quantity,1)
  assert.equal(w.economy.owned.length,0)
  Object.assign(w,preview)
  assert.equal(w.economy.owned.find(o=>o.id==='kit').quantity,1)
  assert.equal(expedition(w,'trail',0),undefined)
})

test('treatment, history and inventory are one staged change, no-op doses retained', () => {
  const w=player(100)
  migrate(w)
  for (const id of ['stim','rad']) {
    Object.assign(w,trade(w,id))
    assert.equal(trade(w,id,true),undefined)
  }
  Object.assign(w,expedition(w,'ruins',w.economy.serial))
  Object.assign(w,expedition(w,'ruins',w.economy.serial))
  const before=structuredClone(w)
  const heal=trade(w,'stim',true)
  assert.deepEqual(w,before)
  Object.assign(w,heal)
  assert.equal(w.economy.condition.hp,75)
  assert.equal(w.economy.condition.history[0].deltaHP,15)
  assert.equal(trade(w,'stim',true),undefined)
  Object.assign(w,trade(w,'rad',true))
  assert.equal(ceiling(w.economy.condition),100)
  assert.equal(w.economy.condition.rad,10)
  Object.assign(w,grant(w,'rad',1))
  Object.assign(w,trade(w,'rad',true))
  assert.equal(w.economy.condition.rad,0)
  Object.assign(w,expedition(w,'ruins',w.economy.serial))
  Object.assign(w,grant(w,'stim',1))
  Object.assign(w,trade(w,'stim',true))
  assert.equal(w.economy.condition.hp,90)
  assert.equal(w.economy.condition.history[0].deltaHP,35)
})

test('chem refresh replaces expiry and never stacks or edits base SPECIAL', () => {
  const now = Date.now()
  const w={...player(300),special:[5,5,5,5,5,5,5]}
  migrate(w)
  for (const id of ['buff','mint','buff']) Object.assign(w, trade(w,id))
  for (const id of ['buff','mint']) Object.assign(w, trade(w,id,true,now))
  Object.assign(w,trade(w,'buff',true,now+60000))
  const e=migrate(JSON.parse(JSON.stringify(w)))
  assert.equal(e.effects.length,2)
  for (const stat of ['STR','END','INT','CHA']) assert.equal(bonus(e,stat,now+60001),2)
  assert.equal(bonus(e,'INT',now+rules.duration),0)
  assert.equal(bonus(e,'END',now+rules.duration),2)
  assert.equal(bonus(e,'STR',now+rules.duration+60000),0)
  assert.deepEqual(w.special,[5,5,5,5,5,5,5])
})

import { archives, channels, levels, likeness, play, result, tune } from '../src/holo.ts'
import { finishRound } from '../src/economy.ts'

test('Signal Lock is reproducible, scores exact positions and filters only duds', () => {
  assert.equal(likeness('TIDE', 'TIME'), 3)
  assert.equal(likeness('LAMP', 'CAMP'), 3)
  for (const level of levels)
    for (let seed = 0; seed < 100; seed++) {
      const r = tune(level, seed, 0)
      assert.deepEqual(r, tune(level, seed, 0))
      const spec = channels[level]
      assert.equal(new Set(r.choices).size, spec.count)
      assert.ok(r.choices.every((w) => w.length === spec.length))
      const sweep = play(r, 'SWEEP')
      assert.ok(sweep.choices.length < spec.count && sweep.choices.includes(r.answer))
      assert.equal(play(sweep, 'SWEEP'), sweep)
      assert.equal(sweep.left, spec.tries)
      assert.equal(result(play(r, r.answer)).score - result(play(sweep, r.answer)).score, 20)
      let loss = r
      for (const w of r.choices.filter((w) => w !== r.answer)) {
        loss = play(loss, w)
        assert.equal(play(loss, w), loss)
      }
      assert.equal(loss.history.length, spec.tries)
      assert.deepEqual(result(play(loss, r.answer)), { won: false, score: 0 })
    }
})

test('each archive installs once, whether purchased first or earned, with atomic challenge results', () => {
  for (const a of archives) {
    const w = player(a.price)
    migrate(w)
    const r = tune(a.level, 103, 0)
    const won = play(r, r.answer)
    assert.equal(finishRound(w, r), undefined)
    const bought = trade(w, a.id)
    assert.equal(bought.caps, 0)
    assert.equal(trade(bought, a.id), undefined)
    const after = finishRound(bought, won)
    assert.deepEqual(after.economy.ledger, bought.economy.ledger)
    assert.equal(after.economy.owned.length, 1)
    const earned = finishRound(w, won)
    assert.equal(w.economy.owned.length, 0)
    assert.equal(earned.caps, w.caps)
    assert.equal(earned.economy.ledger[0].amount, 0)
    assert.equal(finishRound(earned, won), undefined)
    assert.equal(trade(earned, a.id), undefined)
    const replay = finishRound(earned, play(play({ ...r, serial: 1 }, 'SWEEP'), r.answer))
    assert.equal(replay.economy.ledger.length, 1)
    assert.equal(replay.economy.owned[0].quantity, 1)
    let lost = { ...r, serial: 2 }
    for (const word of r.choices.filter((w) => w !== r.answer)) lost = play(lost, word)
    const save = JSON.parse(JSON.stringify(finishRound(replay, lost)))
    assert.deepEqual(migrate(save).scores[a.level], { played: 3, wins: 2, last: 0, best: result(won).score })
    assert.equal(save.economy.ledger.length, 1)
  }
})

import { injuries, outfits, cellFor } from '../src/wardrobe.ts'
import { applyHazard, rollHazard } from '../src/condition.ts'

test('all owner sheets have unique cells, injury takes priority, legacy equipment remains owned', () => {
  const cells = [...outfits.map((o) => cellFor(o.id)), ...injuries.map((i) => cellFor('dust', i))]
  assert.equal(new Set(cells.map((c) => JSON.stringify(c))).size, 36)
  assert.deepEqual(cellFor('dust'), { sheet: 1, x: 768, y: 0 })
  assert.deepEqual(cellFor('dust', 'Left arm'), { sheet: 6, x: 384, y: 0 })
  assert.deepEqual(cellFor('post', 'All four limbs'), { sheet: 5, x: 768, y: 0 })
  for (const id of ['dust', 'coil', 'post', 'relaySuit']) {
    const w = player()
    migrate(w).owned.push({ id, quantity: 1, source: 'Apparel' })
    assert.equal(equipped(w, id), id)
    assert.equal(available(w, id, false), 'LIMIT REACHED')
  }
})

test('optional first completion rolls only once and injuries persist until free rest', () => {
  for (const [enabled, chance] of [
    [false, 0],
    [true, 0.2],
  ]) {
    const record = {}
    assert.equal(
      rollHazard(record, enabled, () => chance),
      undefined,
    )
    assert.equal(
      rollHazard(record, true, () => 0),
      undefined,
    )
  }
  const w = player()
  const e = migrate(w)
  const record = {}
  const hit = rollHazard(record, true, () => 0)
  assert.equal(hit.injury, 'Both arms')
  assert.equal(
    rollHazard(JSON.parse(JSON.stringify(record)), true, () => 0),
    undefined,
  )
  applyHazard(e, 'Task #1', hit)
  assert.equal(e.condition.hp, 95)
  assert.equal(e.condition.rad, 5)
  const rolls = [0, 0, 0.9, 0.35]
  const single = rollHazard({}, true, () => rolls.shift())
  assert.equal(single.injury, 'Right arm')
  applyHazard(e, 'Quest #2', single)
  assert.equal(migrate(JSON.parse(JSON.stringify(w))).condition.injury, 'Both arms')
  e.condition.hp = 100
  const draft = expedition(w, 'rest', e.serial)
  assert.equal(e.condition.injury, 'Both arms')
  assert.equal(draft.economy.condition.injury, undefined)
  assert.equal(draft.economy.condition.rad, 10)
  assert.equal(draft.caps, 0)
  assert.equal(draft.economy.condition.history.length, 3)
  assert.equal(expedition(draft, 'rest', draft.economy.serial), undefined)
})

test('quest hazards can award a random field supply', async () => {
  const { rollHazard } = await import('../src/condition.ts')
  const rolls=[0,0.9,0,0.5]
  const hit=rollHazard({},true,()=>rolls.shift())
  assert.equal(hit.loot,'water')
  assert.equal(hit.damage,5)
  assert.equal(hit.radiation,5)
})

test('AID logs one use, rejects stale retries and keeps collectibles inert', () => {
  const w = player(120)
  migrate(w)
  for (const id of ['cram','water','buff']) Object.assign(w,trade(w,id))
  for (const id of ['cram','water']) assert.equal(trade(w,id,true),undefined)
  const {serial,stock} = w.economy
  Object.assign(w,trade(w,'buff',true))
  assert.equal(prepare(w,'buff',true,serial,stock.week),undefined)
  const e = migrate(structuredClone(w))
  assert.equal(e.ledger.filter(t => t.kind === 'use').length,1)
  assert.match(e.ledger[0].result,/STR\/END/)
  assert.equal(e.ledger[0].balance,0)
  assert.equal(e.spent,120)
})

test('a hazard drop updates the shared inventory and history exactly once without changing Caps', async () => {
  const { awardSupply } = await import('../src/economy.ts')
  const w = player(50)
  const e = migrate(w)
  const hit = rollHazard({},true,()=>0)
  applyHazard(e,'Task',hit)
  assert.equal(awardSupply(e,w.caps,hit.loot),true)
  assert.equal(awardSupply(e,w.caps,hit.loot),false)
  const saved = migrate(structuredClone(w))
  assert.equal(saved.ledger.length,1)
  assert.equal(saved.ledger[0].balance,50)
  assert.equal(saved.owned[0].quantity,1)
})

test('supply chances have strict cutoffs and a saved miss stays resolved', async () => {
  const {supplyRoll, supplies, rollHazard} = await import('../src/condition.ts')
  for (const chance of [supplies.fieldChance,supplies.hazardChance]) {
    assert.equal(supplyRoll(chance,()=>chance), undefined)
    for (const [i,id] of supplies.pool.entries()) {
      const rolls = [chance-0.001,(i+0.5)/supplies.pool.length]
      assert.equal(supplyRoll(chance,()=>rolls.shift()),id)
    }
  }
  const task = {}
  rollHazard(task,true,()=>0.99)
  assert.equal(rollHazard(JSON.parse(JSON.stringify(task)),true,()=>0),undefined)
})
