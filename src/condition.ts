// Fictional game state only. No telemetry, location or clock-based decay.
export const rules = {
  hp: 100, rad: 100, threshold: 60, penalty: 25, healing: 35, treatment: 50,
  duration: 30 * 60_000, modifier: 2,
}
export const outings = [
  { id: 'trail', name: 'Scout the trail', damage: 10, radiation: 0 },
  { id: 'ruins', name: 'Explore the ruins', damage: 20, radiation: 30 },
  { id: 'rest', name: 'Safe rest', damage: -25, radiation: 0 },
] as const
type Event = { id: number; time: number; name: string; hp: number; rad: number; deltaHP: number; deltaRAD: number }
export type Condition = { version: 1; hp: number; base: number; rad: number; history: Event[] }
export const initialCondition = (): Condition => ({version:1, hp:rules.hp, base:rules.hp, rad:0, history:[]})
export const ceiling = (c: Condition) => Math.max(1, c.base - (c.rad >= rules.threshold ? rules.penalty : 0))
export function validateCondition(c: Condition, serial: number) {
  if (!c || c.version !== 1 || !Number.isSafeInteger(c.base) || c.base < 1 ||
      !Number.isSafeInteger(c.hp) || c.hp < 0 || c.hp > ceiling(c) ||
      !Number.isSafeInteger(c.rad) || c.rad < 0 || c.rad > rules.rad ||
      !Array.isArray(c.history) || c.history.length > 100 ||
      c.history.some((v,i) => !v || typeof v.name !== 'string' ||
        ![v.id,v.time,v.hp,v.rad,v.deltaHP,v.deltaRAD].every(Number.isSafeInteger) ||
        v.id < 1 || v.id > serial || (i > 0 && v.id >= c.history[i-1].id)))
    throw Error('Invalid condition')
}
export function applyCondition(c: Condition, id: number, time: number, name: string, hp: number, rad: number) {
  if (id <= (c.history[0]?.id ?? 0)) return false
  const oldHP = c.hp, oldRAD = c.rad
  c.rad = Math.min(rules.rad, Math.max(0, oldRAD + rad))
  c.hp = Math.min(ceiling(c), Math.max(0, oldHP + hp))
  if (oldHP === c.hp && oldRAD === c.rad) return false
  c.history.unshift({id,time,name,hp:c.hp,rad:c.rad,deltaHP:c.hp-oldHP,deltaRAD:c.rad-oldRAD})
  c.history.length = Math.min(100,c.history.length)
  return true
}
export function summary(c: Condition) {
  return 'HP ' + c.hp + '/' + ceiling(c) + ' · RAD ' + c.rad + '/' + rules.rad
}
