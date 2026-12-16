import { injuries, type Injury } from './wardrobe.ts'
// Fictional game state only. No telemetry, location or clock-based decay.
export const rules = {
  hp: 100,
  rad: 100,
  threshold: 60,
  penalty: 25,
  healing: 35,
  treatment: 50,
  duration: 30 * 60_000,
  modifier: 2,
}
export const outings = [
  { id: 'trail', name: 'Scout the trail', damage: 10, radiation: 0 },
  { id: 'ruins', name: 'Explore the ruins', damage: 20, radiation: 30 },
  { id: 'rest', name: 'Safe rest', damage: -25, radiation: 0 },
] as const
type Event = {
  id: number
  time: number
  name: string
  hp: number
  rad: number
  deltaHP: number
  deltaRAD: number
}
export type Condition = {
  injury?: Injury
  version: 1
  hp: number
  base: number
  rad: number
  history: Event[]
}
export const initialCondition = (): Condition => ({
  version: 1,
  hp: rules.hp,
  base: rules.hp,
  rad: 0,
  history: [],
})
export const ceiling = (c: Condition) => Math.max(1, c.base - (c.rad >= rules.threshold ? rules.penalty : 0))
export function validateCondition(c: Condition, serial: number) {
  if (
    !c ||
    (c.injury !== undefined && !injuries.includes(c.injury)) ||
    c.version !== 1 ||
    !Number.isSafeInteger(c.base) ||
    c.base < 1 ||
    !Number.isSafeInteger(c.hp) ||
    c.hp < 0 ||
    c.hp > ceiling(c) ||
    !Number.isSafeInteger(c.rad) ||
    c.rad < 0 ||
    c.rad > rules.rad ||
    !Array.isArray(c.history) ||
    c.history.length > 100 ||
    c.history.some(
      (v, i) =>
        !v ||
        typeof v.name !== 'string' ||
        ![v.id, v.time, v.hp, v.rad, v.deltaHP, v.deltaRAD].every(Number.isSafeInteger) ||
        v.id < 1 ||
        v.id > serial ||
        (i > 0 && v.id >= c.history[i - 1].id),
    )
  )
    throw Error('Invalid condition')
}
export function applyCondition(
  c: Condition,
  id: number,
  time: number,
  name: string,
  hp: number,
  rad: number,
  rest = false,
) {
  if (id <= (c.history[0]?.id ?? 0)) return false
  const oldHP = c.hp,
    oldRAD = c.rad
  c.rad = Math.min(rules.rad, Math.max(0, oldRAD + rad))
  c.hp = Math.min(ceiling(c), Math.max(0, oldHP + hp))
  if (oldHP === c.hp && oldRAD === c.rad && !(rest && c.injury)) return false
  if (rest && c.injury) {
    name += ' · Recovered ' + c.injury
    delete c.injury
  }
  c.history.unshift({ id, time, name, hp: c.hp, rad: c.rad, deltaHP: c.hp - oldHP, deltaRAD: c.rad - oldRAD })
  c.history.length = Math.min(100, c.history.length)
  return true
}
export function summary(c: Condition) {
  return (
    'HP ' + c.hp + '/' + ceiling(c) + ' · RAD ' + c.rad + '/' + rules.rad + (c.injury ? ' · ' + c.injury : '')
  )
}

export const supplies = {
  fieldChance: 0.35, hazardChance: 0.25,
  pool: ['cram', 'water', 'kit'], quantity: 1,
} as const
export function supplyRoll(chance: number, random: () => number) {
  if (random() < chance) return supplies.pool[Math.floor(random() * supplies.pool.length)]
}

export const hazardRules = { chance: 0.2, injuryChance: 0.05, multipleChance: 0.2, lootChance: supplies.hazardChance, damage: 5, radiation: 5 }
// The first six cells are combinations. Keep one exact matching portrait
// until rest rather than overwriting damage with another random pattern.
export function rollHazard(record: { checkedRisk?: boolean }, enabled: boolean, random = Math.random) {
  if (record.checkedRisk) return
  record.checkedRisk = true
  if (!enabled || random() >= hazardRules.chance) return
  let injury: Injury | undefined
  if (random() < hazardRules.injuryChance) {
    const group = random() < hazardRules.multipleChance ? 0 : 6
    injury = injuries[group + Math.floor(random() * 6)]
  }
  // Roll loot after the injury checks so existing seeded injury sequences stay stable.
  const loot = supplyRoll(hazardRules.lootChance, random)
  return { injury, loot, damage: hazardRules.damage, radiation: hazardRules.radiation }
}
export function applyHazard(
  e: { serial: number; condition: Condition },
  name: string,
  hit: NonNullable<ReturnType<typeof rollHazard>>,
  now = Date.now(),
) {
  const c = e.condition
  if (!c.hp) return
  const injury = c.injury ? undefined : hit.injury
  if (
    !applyCondition(c, e.serial + 1, now, name + (injury ? ' · ' + injury : ''), -hit.damage, hit.radiation)
  )
    return
  e.serial++
  if (injury) c.injury = injury
  return c.history[0]
}
