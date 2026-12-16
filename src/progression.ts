import { post, type Wallet } from './economy.ts'
// The save keeps cumulative counts plus seven local calendar days of net activity.
// Keep the original payout on reversible actions so new bonuses never inflate refunds.
export type Metrics = ReturnType<typeof emptyMetrics>
export type Activity = Exclude<keyof Metrics, 'xp' | 'caps'>
export type Credit = { event?: string; day: string; xp: number; caps: number }
export type Progress = {
  total: Metrics
  days: Record<string, Metrics>
  perks: string[]
  bestStreak: number
}
export type Talent = {
  id: string; name: string; category: string; level: number; effect: string
  requires?: readonly [number, number]
}
export const catalog: readonly Talent[] = [
  { id: 'scout', name: 'Scout', category: 'Quests', level: 2, effect: '+5 XP per quest' },
  { id: 'saver', name: 'Saver', category: 'Habits', level: 2, effect: '+3 Caps per check-in' },
  { id: 'scholar', name: 'Scholar', category: 'Focus', level: 3, effect: '+5 XP per session' },
  { id: 'runner', name: 'Courier', category: 'Tasks', level: 4, requires: [5, 5], effect: '+1 XP per task' },
  { id: 'broker', name: 'Broker', category: 'Quests', level: 5, requires: [3, 6], effect: '+4 Caps per quest' },
  { id: 'grit', name: 'Iron Will', category: 'Habits', level: 6, requires: [2, 6], effect: '+3 XP from day 3' },
  { id: 'tinker', name: 'Tinker', category: 'Focus', level: 7, requires: [4, 6], effect: '+4 Caps per session' },
  { id: 'ranger', name: 'Ranger', category: 'Quests', level: 8, requires: [1, 7], effect: '+6 XP on 25+ XP jobs' },
  { id: 'lucky', name: 'Lucky Seven', category: 'Habits', level: 9, requires: [6, 7], effect: '+7 Caps each 7th day' },
  { id: 'vault', name: 'Vault Chief', category: 'Focus', level: 10, requires: [0, 7], effect: '+6 XP with daily bonus' },
]

export function emptyMetrics() {
  return { xp: 0, caps: 0, quests: 0, tasks: 0, habits: 0, markers: 0, focus: 0, unlocks: 0 }
}
export function newProgress(): Progress {
  return { total: emptyMetrics(), days: {}, perks: [], bestStreak: 0 }
}
export function dayKey(d = new Date()) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}
function weekStart() {
  const d = new Date()
  d.setDate(d.getDate() - 6)
  return dayKey(d)
}
export function recent(p: Progress) {
  const sum = emptyMetrics()
  const from = weekStart(),
    today = dayKey()
  for (const [day, row] of Object.entries(p.days)) {
    if (day < from || day > today) continue
    for (const k of Object.keys(sum) as (keyof Metrics)[]) sum[k] += row[k]
  }
  return sum
}

type Player = Wallet & { special?: number[]; xp: number; caps: number; progress: Progress }
export const levelOf = (s: Player) => 1 + Math.floor(s.xp / 100)
// Net levels attributable to the retained seven-day credits, including undo.
export function recentLevels(s: Player, week: Metrics) {
  return levelOf(s) - Math.floor(Math.max(0, s.xp - week.xp) / 100) - 1
}
export const points = (s: Player) => Math.max(0, levelOf(s) - 1 - s.progress.perks.length)

export function perkStatus(s: Player, perk: (typeof catalog)[number]) {
  const slot = s.progress.perks.indexOf(perk.id)
  if (perk.requires && (s.special?.[perk.requires[0]] ?? 5) < perk.requires[1])
    return slot >= 0 ? 'PAUSED' : 'LOCKED'
  if (slot >= 0) return slot < levelOf(s) - 1 && levelOf(s) >= perk.level ? 'ACTIVE' : 'PAUSED'
  return levelOf(s) < perk.level ? 'LOCKED' : points(s) ? 'UNLOCK' : 'NO POINTS'
}

export function unlock(s: Player, perk: (typeof catalog)[number]) {
  if (perkStatus(s, perk) !== 'UNLOCK') return
  s.progress.perks.push(perk.id)
  earn(s, 'unlocks')
}

export function dailyActive(p: Progress) {
  const today = p.days[dayKey()]
  return !!today && today.habits > 0 && today.quests > 0
}

// getRandomValues is also available in the HTTP development editor.
const eventId = () => crypto.getRandomValues(new Uint32Array(4)).join('-')
function record(s: Player, kind: Activity, credit: Credit, sign: 1 | -1) {
  if (credit.caps) {
    credit.event ??= eventId()
    if (
      !post(s, sign === 1 ? 'reward' : 'undo', credit.caps, kind, (sign === 1 ? 'earn:' : 'undo:') + credit.event)
    )
      return
  }
  const p = s.progress
  const from = weekStart()
  for (const day in p.days) if (day < from) delete p.days[day]
  const rows = [p.total]
  if (credit.day >= from) rows.push((p.days[credit.day] ??= emptyMetrics()))
  for (const row of rows) {
    row[kind] += sign
    row.xp += credit.xp * sign
    row.caps += credit.caps * sign
  }
  s.xp = Math.max(0, s.xp + sign * credit.xp)
}

export function payout(s: Player, kind: Activity, base = 0, streak = 0): Credit {
  const active = (id: string) => catalog.some((p) => p.id === id && perkStatus(s, p) === 'ACTIVE')
  const credit = { day: dayKey(), xp: base, caps: base }
  if (kind === 'quests' && active('scout')) credit.xp += 5
  if (kind === 'tasks' && active('runner')) credit.xp++
  if (kind === 'quests' && active('broker')) credit.caps += 4
  if (kind === 'quests' && base >= 25 && active('ranger')) credit.xp += 6
  if (kind === 'focus') {
    if (active('tinker')) credit.caps += 4
    if (dailyActive(s.progress) && active('vault')) credit.xp += 6
    if (active('scholar')) credit.xp += 5
    if (dailyActive(s.progress)) credit.xp += 5
  }
  if (kind === 'habits') {
    if (streak >= 3 && active('grit')) credit.xp += 3
    if (streak > 0 && streak % 7 === 0 && active('lucky')) credit.caps += 7
    if (active('saver')) credit.caps += 3
    if (streak >= 3) credit.xp += 2
  }
  return credit
}

export function earn(s: Player, kind: Activity, base = 0, streak = 0, event?: string): Credit {
  const credit = payout(s, kind, base, streak)
  if (event) credit.event = event
  if (kind === 'habits') s.progress.bestStreak = Math.max(s.progress.bestStreak, streak)
  record(s, kind, credit, 1)
  return credit
}
export function undo(s: Player, kind: Activity, credit: Credit | undefined, legacy = 0) {
  if (credit) record(s, kind, credit, -1)
  else {
    // Completions from older saves predate the activity counters.
    s.xp = Math.max(0, s.xp - legacy)
    if (legacy) post(s, 'undo', legacy, kind, 'legacy:' + eventId())
  }
}

export function milestones(p: Progress): [string, number, number][] {
  return [
    ['Quest runner', p.total.quests, 5],
    ['Step by step', p.total.tasks, 10],
    ['Explorer', p.total.markers, 3],
    ['On a roll', p.bestStreak, 3],
    ['Deep focus', p.total.focus, 1],
  ]
}
