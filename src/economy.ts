import { supplies, supplyRoll } from './condition.ts'
import { archives, result, type Channel, type Round } from './holo.ts'
import { outfits } from './wardrobe.ts'
import { summary, applyCondition, ceiling, initialCondition, outings, rules, validateCondition, type Condition } from './condition.ts'
// All prices and effects come from the installed catalog, never from a save.
const boosts = { STR:['STR'], INT:['INT'], buff:['STR','END'], mint:['INT','CHA'] } as const
type Effect = keyof typeof boosts | 'collect' | 'heal' | 'clean'
export function stats(effect: Effect) {
  return Object.hasOwn(boosts,effect) ? boosts[effect as keyof typeof boosts] as readonly string[] : []
}
type Category = 'Overseer' | 'Apparel' | 'Medical Supplies' | 'Field Equipment' | 'Special Orders' | 'Exchange' | 'Challenge' | 'Archives'
function supply(id: string, name: string, category: Category, price: number, effect: Effect, rarity = 'Common') {
  const stackable = effect !== 'collect'
  const description =
    category === 'Apparel'
      ? 'Wear on STAT · cosmetic'
      : effect === 'heal' ? 'Restore ' + rules.healing + ' game HP'
      : effect === 'clean' ? 'Remove ' + rules.treatment + ' game RAD'
      : stackable
        ? '+' + rules.modifier + ' ' + stats(effect).join('/') + ' for ' + rules.duration/60000 + ' min · game only'
        : 'Collection only · no device effect'
  return { id, name, category, price, effect, rarity, stackable, description }
}
export const shop = [
  ...archives.map(t => ({ ...supply(t.id, t.name + ' ARCHIVE', 'Archives', t.price, 'collect'), description: 'HOLO · ' + t.title })),
  supply('stim', 'Stimpak', 'Medical Supplies', 50, 'heal'),
  supply('rad', 'RadAway', 'Medical Supplies', 50, 'clean'),
  supply('buff', 'Buffout', 'Medical Supplies', 100, 'buff'),
  supply('mint', 'Mentats', 'Medical Supplies', 100, 'mint'),
  supply('cram', 'Cram', 'Field Equipment', 10, 'collect'),
  supply('water', 'Purified Water', 'Field Equipment', 10, 'collect'),
  supply('kit', 'Repair Kit', 'Field Equipment', 35, 'collect'),
  supply('seal', 'Knight Insignia', 'Special Orders', 75, 'collect', 'Rare'),
  ...outfits.map((i) => supply(i.id, i.name, 'Apparel', 25, 'collect', 'Rare')),
]
export const pool = [
  supply('ration', 'Trail Ration', 'Exchange', 10, 'STR'),
  supply('journal', 'Field Journal', 'Exchange', 10, 'INT'),
  supply('plate', 'Steel Nameplate', 'Exchange', 25, 'collect', 'Rare'),
  supply('relay', 'Relay Badge', 'Exchange', 30, 'collect', 'Rare'),
  supply('chart', 'Star Chart', 'Exchange', 35, 'collect', 'Rare'),
  supply('patch', 'Sentry Patch', 'Exchange', 25, 'collect', 'Rare'),
  supply('brew', 'Scribe Brew', 'Exchange', 10, 'INT'),
  supply('bar', 'Caravan Bar', 'Exchange', 10, 'STR'),
  supply('token', 'Vault Token', 'Exchange', 30, 'collect', 'Rare'),
  supply('pin', 'Signal Pin', 'Exchange', 25, 'collect', 'Rare'),
  supply('coin', 'Paladin Coin', 'Exchange', 45, 'collect', 'Rare'),
  supply('sigil', 'Ranger Sigil', 'Exchange', 30, 'collect', 'Rare'),
  supply('flag', 'Outpost Flag', 'Exchange', 40, 'collect', 'Rare'),
]
const catalog = new Map([...shop, ...pool].map(i => [i.id, i]))
export const item = (id: string) => catalog.get(id)
export const aidGroups = {
  MEDICAL: ['stim', 'rad', 'kit'],
  CHEMS: ['buff', 'mint'],
  FOOD: ['ration', 'bar', 'cram'],
  DRINKS: ['brew', 'water'],
  'SURVIVAL TRACKERS': [],
} as const
type Entry = {
  result?: string
  id: string
  time: number
  day: string
  kind: 'reward' | 'undo' | 'purchase' | 'use'
  amount: number
  source: string
  balance: number
}
type Stock = { week: string; ids: string[]; sold: string[] }
type Owned = { id: string; quantity: number; source: Category }
type Boost = { id: string; start: number; end: number }
export type Economy = {
  rounds: number
  scores: Partial<Record<Channel, { played:number; wins:number; best:number; last:number }>>
  condition: Condition
  ledger: Entry[]
  earned: number
  spent: number
  serial: number
  owned: Owned[]
  effects: Boost[]
  stock: Stock
}
export type Wallet = { caps: number; economy?: Economy }

function local(d: Date) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-')
}
function rotation(now: Date): Stock {
  // Use calendar dates, not elapsed hours (a week may include a DST transition).
  const friday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 2) % 7))
  const week = local(friday)
  const index = Math.floor(Date.parse(week) / 604800000)
  const ids = Array.from(
    { length: 6 },
    (_, i) => pool[(((index * 6 + i) % pool.length) + pool.length) % pool.length].id,
  )
  return { week, ids, sold: [] }
}
export function nextFriday(e: Economy) {
  const [y, m, d] = e.stock.week.split('-').map(Number)
  return new Date(y, m - 1, d + 7)
}
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0
export function migrate(w: Wallet, now = new Date()) {
  if (!Number.isSafeInteger(w.caps)) throw Error('Invalid Caps')
  if (w.economy === undefined)
    w.economy = { rounds: 0, scores: {}, condition: initialCondition(), ledger: [], earned: w.caps, spent: 0, serial: 0, owned: [], effects: [], stock: rotation(now) }
  const e = w.economy
  if (
    !e ||
    !integer(e.serial) ||
    !integer(e.spent) ||
    !Number.isSafeInteger(e.earned) ||
    !Array.isArray(e.ledger) ||
    e.ledger.length > 100 ||
    e.ledger.some(
      (t) =>
        !t ||
        typeof t.id !== 'string' ||
        !Number.isSafeInteger(t.amount) ||
        typeof t.source !== 'string' ||
        !Number.isSafeInteger(t.balance),
    ) ||
    !Array.isArray(e.owned) ||
    e.owned.some((o) => !o || typeof o.id !== 'string' || !integer(o.quantity)) ||
    !Array.isArray(e.effects) ||
    e.effects.some((b) => !b || typeof b.id !== 'string' || !integer(b.start) || !integer(b.end) || b.end <= b.start) ||
    !e.stock ||
    !/^\d{4}-\d\d-\d\d$/.test(e.stock.week) ||
    !Array.isArray(e.stock.sold) ||
    !Array.isArray(e.stock.ids) ||
    e.stock.ids.length !== 6 ||
    new Set(e.stock.ids).size !== 6 ||
    e.stock.ids.some((id) => item(id)?.category !== 'Exchange')
  )
    throw Error('Invalid economy')
  e.rounds ??= 0
  e.scores ??= {}
  if (!integer(e.rounds) || typeof e.scores !== "object" || Array.isArray(e.scores) ||
      Object.values(e.scores).some(r => !r || ![r.played,r.wins,r.best,r.last].every(integer))) throw Error("Invalid challenges")
  if (e.condition === undefined) e.condition = initialCondition()
  validateCondition(e.condition,e.serial)
  return e
}
export function refresh(e: Economy, now = new Date()) {
  const stock = rotation(now)
  const changed = stock.week > e.stock.week
  if (changed) e.stock = stock // never roll back stock on westbound travel
  const count = e.effects.length
  e.effects = e.effects.filter((b) => b.end > now.getTime())
  return changed || count !== e.effects.length
}
export function bonus(e: Economy, stat: string, at = Date.now()) {
  return e.effects.some(b => b.start <= at && b.end > at &&
    stats(item(b.id)?.effect ?? 'collect').includes(stat)) ? rules.modifier : 0
}
// Apply to the same transaction as the condition change, once per serial.
export function awardSupply(e: Economy, balance: number, id: string, time = Date.now()) {
  const key = 'field:' + e.serial
  if (!supplies.pool.some(key => key === id) || e.ledger.some(t => t.id === key)) return false
  const owned = e.owned.find(o => o.id === id)
  if ((owned?.quantity ?? 0) + supplies.quantity > 9) return false
  if (owned) owned.quantity += supplies.quantity
  else e.owned.push({ id, quantity: supplies.quantity, source: 'Field Equipment' })
  e.ledger.unshift({ id:key, kind:'reward', source:id, time, day:local(new Date(time)),
    amount:0, balance, result:'FIELD DROP ×' + supplies.quantity })
  e.ledger.length = Math.min(100,e.ledger.length)
  return true
}
export function expedition(w: Wallet, id: string, serial: number, now = Date.now()) {
  const event = outings.find(x => x.id === id)
  const live = migrate(w)
  if (!event || live.serial !== serial || (!live.condition.hp && event.damage > 0)) return
  const economy = JSON.parse(JSON.stringify(live)) as Economy
  if (!applyCondition(economy.condition, ++economy.serial, now, event.name, -event.damage, event.radiation, event.id==='rest')) return
  // A mission's preview and confirmation must show the same drop. Seed from the
  // pre-mission serial and mission ID instead of rerolling on every render.
  let seed = (serial + 1) * 2654435761
  for (const ch of id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  let reward: string | undefined
  const candidate = event.id !== 'rest' && supplyRoll(supplies.fieldChance, random)
  if (candidate && awardSupply(economy,w.caps,candidate,now)) reward = candidate
  return { caps:w.caps, economy, reward }
}
export function post(
  w: Wallet,
  kind: Exclude<Entry['kind'], 'use'>,
  amount: number,
  source: string,
  id: string,
  time = Date.now(),
) {
  const e = migrate(w)
  if (
    !['reward', 'undo', 'purchase'].includes(kind) ||
    !id ||
    !integer(amount) ||
    !amount ||
    e.ledger.some((t) => t.id === id)
  )
    return false
  if (kind === 'purchase' && w.caps < amount) return false
  const balance = w.caps + (kind === 'reward' ? amount : -amount)
  if (!Number.isSafeInteger(balance)) return false
  w.caps = balance
  if (kind === 'purchase') e.spent += amount
  else e.earned += kind === 'reward' ? amount : -amount
  e.ledger.unshift({ kind, amount, source, id, time, day: local(new Date(time)), balance })
  e.ledger.length = Math.min(100, e.ledger.length)
  return true
}
export function available(w: Wallet, id: string, use: boolean, now = Date.now()) {
  const e = migrate(w),
    i = item(id),
    n = e.owned.find((o) => o.id === id)?.quantity ?? 0
  if (!i) return 'UNKNOWN ITEM'
  if (use) {
    if (!n) return 'NONE OWNED'
    if (!i.stackable) return 'COLLECTION ONLY'
    if (i.effect === 'heal' && e.condition.hp >= ceiling(e.condition)) return 'HP AT MAXIMUM'
    if (i.effect === 'clean' && !e.condition.rad) return 'NO RAD'
    if (e.effects.some(b => b.id === id && b.end >= now + rules.duration)) return 'ALREADY ACTIVE'
    return ''
  }
  if (i.category === 'Exchange' && (!e.stock.ids.includes(id) || e.stock.sold.includes(id))) return 'SOLD OUT'
  if (n >= (i.stackable ? 9 : 1)) return 'LIMIT REACHED'
  return w.caps < i.price ? 'INSUFFICIENT CAPS' : ''
}
// Prepare a complete snapshot. The caller publishes it only after the storage write succeeds.
export function prepare(w: Wallet, id: string, use: boolean, serial: number, week: string, now = Date.now()) {
  const draft = { caps: w.caps, economy: JSON.parse(JSON.stringify(migrate(w))) as Economy }
  const e = draft.economy,
    i = item(id)
  refresh(e, new Date(now))
  if (!i || serial !== e.serial || week !== e.stock.week || available(draft, id, use, now)) return
  const o = e.owned.find((o) => o.id === id)
  e.serial++
  if (use) {
    if (!o || !i.stackable) return
    if (i.effect === 'heal' || i.effect === 'clean') {
      if (!applyCondition(e.condition,e.serial,now,i.name,i.effect === 'heal' ? rules.healing : 0,
        i.effect === 'clean' ? -rules.treatment : 0)) return
    } else {
      if (!stats(i.effect).length) return
      e.effects = e.effects.filter(b => b.id !== id)
      e.effects.push({ id, start:now, end:now + rules.duration })
    }
    o.quantity--
    const result = stats(i.effect).length ? i.description : summary(e.condition)
    e.ledger.unshift({ kind:'use', id:'use:' + e.serial, time:now, day:local(new Date(now)),
      source:id, amount:0, balance:draft.caps, result })
    e.ledger.length = Math.min(100, e.ledger.length)
  } else {
    if (!post(draft, 'purchase', i.price, id, 'buy:' + e.serial, now)) return
    if (o) o.quantity++
    else e.owned.push({ id, quantity: 1, source: i.category })
    if (i.category === 'Exchange') e.stock.sold.push(id)
  }
  return draft
}

// While the one storage write is in flight, a timer can finish or a quest can
// change. Keep those credits after the purchase and rebase their balances.
export function publish(
  w: Wallet,
  draft: NonNullable<ReturnType<typeof prepare>>,
  before: string | undefined,
  prior: number,
) {
  const live = w.economy!
  const boundary = live.ledger.findIndex((t) => t.id === before)
  const changes = live.ledger.slice(0, boundary < 0 ? live.ledger.length : boundary)
  const cost = prior - draft.caps
  draft.economy.ledger = [
    ...changes.map((t) => ({ ...t, balance: t.balance - cost })),
    ...draft.economy.ledger,
  ].slice(0, 100)
  draft.economy.earned = live.earned
  w.caps -= cost
  w.economy = draft.economy
  return cost
}

// Phone-only catalog grants do not reroll stock, create rewards or spend Caps.
export function grant(w: Wallet, id: string, quantity: number) {
  const i = item(id)
  if (!i || !integer(quantity) || !quantity) return
  const economy = JSON.parse(JSON.stringify(migrate(w))) as Economy
  const owned = economy.owned.find((o) => o.id === id)
  if ((owned?.quantity ?? 0) + quantity > (i.stackable ? 9 : 1)) return
  if (owned) owned.quantity += quantity
  else economy.owned.push({ id, quantity, source: 'Overseer' })
  economy.serial++
  return { caps: w.caps, economy }
}
export function equipped(w: Wallet, id?: string) {
  if (!id || !outfits.some((i) => i.id === id)) return ''
  return w.economy?.owned.some((o) => o.id === id && o.quantity > 0) ? id : ''
}

// One challenge number per finished round, independent of other wallet changes.
export function finishRound(w: Wallet, round: Round, now = Date.now()) {
  const outcome = result(round)
  const live = migrate(w)
  if (!outcome || round.serial !== live.rounds) return
  const economy = structuredClone(live)
  economy.serial++
  economy.rounds++
  const record = (economy.scores[round.level] ??= { played: 0, wins: 0, best: 0, last: 0 })
  record.played++
  record.last = outcome.score
  record.best = Math.max(record.best, outcome.score)
  if (outcome.won) {
    record.wins++
    const tape = archives.find((t) => t.level === round.level)
    if (tape && !economy.owned.some((o) => o.id === tape.id && o.quantity)) {
      economy.owned.push({ id: tape.id, quantity: 1, source: 'Challenge' })
      economy.ledger.unshift({
        id: 'unlock:' + tape.id,
        kind: 'reward',
        source: tape.id,
        time: now,
        day: local(new Date(now)),
        amount: 0,
        balance: w.caps,
      })
      economy.ledger.length = Math.min(100, economy.ledger.length)
    }
  }
  return { caps: w.caps, economy }
}
