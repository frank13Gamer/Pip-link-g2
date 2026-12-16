import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog, dailyActive, earn, newProgress, payout, perkStatus, points, recent, recentLevels, undo, unlock } from '../src/progression.ts'

const player = () => ({ xp: 0, caps: 0, progress: newProgress() })

test('daily bonus uses today and the seven-day window excludes older records', () => {
  const s = player()
  earn(s, 'quests', 10)
  earn(s, 'habits', 5, 3)
  assert.equal(dailyActive(s.progress), true)
  assert.equal(earn(s, 'focus', 15).xp, 20)
  assert.equal(recent(s.progress).xp, 37)
  const [today] = Object.keys(s.progress.days)
  s.progress.days['2000-01-01'] = s.progress.days[today]
  delete s.progress.days[today]
  assert.equal(dailyActive(s.progress), false)
  assert.equal(recent(s.progress).xp, 0)
  assert.equal(earn(s, 'focus', 15).xp, 15)
  assert.equal(Object.keys(s.progress.days).length, 1)
})

test('perks enforce level, points, purchase order and original payouts across reload', () => {
  const s = player()
  const [scout, saver, scholar] = catalog
  s.xp = 90
  const quest = earn(s, 'quests', 10)
  unlock(s, scholar)
  assert.equal(points(s), 1)
  unlock(s, scout)
  unlock(s, scout)
  unlock(s, saver)
  assert.equal(s.progress.total.unlocks, 1)
  undo(s, 'quests', quest)
  assert.equal(s.xp, 90)
  assert.equal(perkStatus(s, scout), 'PAUSED')
  earn(s, 'quests', 10)
  const boosted = earn(s, 'quests', 25)
  const restored = JSON.parse(JSON.stringify(s))
  assert.equal(restored.xp, 130)
  undo(restored, 'quests', boosted)
  assert.equal(restored.xp, 100)
  assert.equal(restored.caps, 10)
  restored.xp = 300
  unlock(restored, saver)
  unlock(restored, scholar)
  assert.equal(earn(restored, 'habits', 5).caps, 8)
  assert.equal(earn(restored, 'focus', 15).xp, 25)
  restored.xp = 200
  assert.equal(perkStatus(restored, saver), 'ACTIVE')
  assert.equal(perkStatus(restored, scholar), 'PAUSED')
})

test('condition previews stack active effects without granting credit', () => {
  const s = player()
  s.xp = 300
  catalog.forEach(c => unlock(s, c))
  earn(s, 'quests', 25)
  const habit = earn(s, 'habits', 5, 2)
  const before = structuredClone(s)
  assert.equal(payout(s, 'focus', 15).xp, 25)
  assert.equal(payout(s, 'habits', 5, 3).xp, 7)
  assert.equal(payout(s, 'habits', 5, 3).caps, 8)
  assert.deepEqual(s, before)
  undo(s, 'habits', habit)
  assert.equal(payout(s, 'focus', 15).xp, 20)
})

test('seven-day level gain counts thresholds from earlier XP and respects undo', () => {
  const s = player()
  s.xp = 95
  assert.equal(recentLevels(s, recent(s.progress)), 0)
  const credit = earn(s, 'quests', 10)
  assert.equal(recentLevels(s, recent(s.progress)), 1)
  undo(s, 'quests', credit)
  assert.equal(recentLevels(s, recent(s.progress)), 0)
  earn(s, 'quests', 215)
  assert.equal(recentLevels(s, recent(s.progress)), 3)
})

test('level 4–10 perks gate on base SPECIAL and retain purchases while paused', () => {
  const cases = [
    ['tasks',0,0,1,0], ['quests',10,0,0,4], ['habits',5,3,3,0],
    ['focus',15,0,0,4], ['quests',25,0,6,0], ['habits',5,7,0,7], ['focus',15,0,6,0],
  ]
  for (const [index,args] of cases.entries()) {
    const c = catalog[index+3], [stat,min] = c.requires
    const s = player()
    s.special = Array(7).fill(10)
    earn(s,'quests',10)
    earn(s,'habits',5)
    s.xp = (c.level-1)*100-1
    assert.equal(perkStatus(s,c),'LOCKED')
    s.xp++
    s.special[stat] = min-1
    unlock(s,c)
    assert.equal(s.progress.perks.length,0)
    s.special[stat]++
    const [kind,base,streak,xp,caps] = args
    const before = payout(s,kind,base,streak)
    unlock(s,c)
    const restored = JSON.parse(JSON.stringify(s))
    assert.equal(perkStatus(restored,c),'ACTIVE')
    const after = payout(restored,kind,base,streak)
    assert.deepEqual([after.xp-before.xp,after.caps-before.caps],[xp,caps])
    restored.special[stat]--
    assert.equal(perkStatus(restored,c),'PAUSED')
    assert.deepEqual(payout(restored,kind,base,streak),before)
    assert.deepEqual(restored.progress.perks,[c.id])
  }
})
