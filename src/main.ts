import { Nearby, endpoints } from './nearby'
import { fetchRoads } from './roadFetch'
import { atlasMode } from './providers'
import { services as registry, masked, probe, type Credential } from './services'
import { locationChange, powerPolicy, profile, profiles, type Profile } from './power'
import { aidGroups } from './economy'
import { providers, preference, router, destination, coordinates, type Source, type Provider } from './providers'
import { lockToken, unlockToken, type LockedToken } from './mapToken'
import { streets, type Street } from './streets'
import type { Point, Plan } from './guidance'
import { game, utilities, archives, channels, levels, tune, play, result, likeness, type Round } from './holo'
import { finishRound } from './economy'
import {Inbox,inboxVisible,canConfirm,type Review,defaults,clean,preview,draftId,type Chat,type Preferences,type Privacy} from './messages'
/// <reference types="vite/client" />
import {
  waitForEvenAppBridge, ImuReportPace,
  TextContainerProperty,
  TextContainerUpgrade,
  ImageContainerProperty,
  ImageRawDataUpdate,
  ImageRawDataUpdateResult,
  MenuContainerProperty,
  MenuItemProperty,
  AudioInputSource,
  CreateStartUpPageContainer,
  RebuildPageContainer,
  OsEventTypeList,
  AppLocationAccuracy,
  type AppLocation,
  type EvenHubEvent,
} from '@evenrealities/even_hub_sdk'
import { catalog, dailyActive, dayKey, earn, emptyMetrics, levelOf, milestones, newProgress,
  perkStatus, payout, points, recent, recentLevels, undo, unlock, type Credit, type Progress } from './progression'
import { rollHazard,applyHazard,rules, outings, summary, ceiling } from './condition'
import { type Economy, expedition, stats, migrate, refresh, shop, bonus, available, prepare, publish, item, nextFriday } from './economy'
import { version } from '../app.json'
import { TABS, TAB_WIDTH, CLOCK_X, CLOCK_WIDTH, tabStrip, clockStrip, calendarDirection } from './hudHeader'
import { listenOffline } from './offlineSpeech'
import { RoadMap } from './road'
import { geometry,locate,streetRoute,schematic,smooth,validFix,type Route,type View } from './guidance'
import { directionsUrl, remember, mph, turnArrow, type Mode as TravelMode } from './navigation'
import { setupTerminal } from './terminal'
import { latestFrame, changedFields } from './frameQueue'
import { drawFieldPanel, type FieldHour, type Icon, type Sky } from './icons'
import { statPair } from './statPanel'
import {sections as INV_SECTIONS,mapMenu,navigationMenu,navigationActions,toggleStatus,migrateKeys,type Keys,type Service,type Status} from './console'
import {artwork,dress,outfits} from './wardrobe'
import {pool,grant,equipped,awardSupply} from './economy'
import { drawCondition } from './scoutReference'
import { BOOT_FRAMES } from './bootFrames'
import { getTextWidth } from '@evenrealities/pretext'
import { normalize, parseCommand, speechGuard, matches, toBytes, rms16, wav16, transcribe, VOICE_PRESETS, type VoiceCmd, type TabName } from './voice'
import { playerName, mediaBridgeKeyAccepted, mediaHandshakeProtocols, mediaHandshakeAccepted, mediaSnapshotAccepted, playbackPosition, mediaSnapshotUsable, mediaWireCommand } from './mediaBridge'

/* ───────────────────────── types & constants ───────────────────────── */

type Task = { checkedRisk?:boolean; credit?: Credit; id: number; text: string; done: boolean }
type Quest = { checkedRisk?:boolean; credit?: Credit; id: number; title: string; done: boolean; doneAt: number | null; main: boolean; due: number | null; tasks: Task[] }
type Perk = { credit?: Credit; id: number; name: string; streak: number; last: string }
type Waypoint = { id: number; name: string; lat: number; lng: number }
type Note = { id: number; text: string; done: boolean }
type CalEvent = {
  done?: boolean
  id: number; title: string; start: number; end: number | null; allDay: boolean
  rrule?: string; exdates?: number[]; src: 'manual' | 'ics'
}
type Gear = { id: number; name: string; oz: number; packed: boolean } // weight stored in ounces
type ShopItem = { id: number; text: string; state: 'open' | 'bought' | 'missing' }
type ShopList = { id: number; name: string; items: ShopItem[] }
type AidItem = { id: number; name: string; target: number; count: number; day: string }
type Save = {
  power?: Profile
  mapProvider?:Provider
  roadSource?: 'auto' | 'file' | 'off'
  allowRoads?: boolean
  roadLight?: boolean
  roadHost?: string
  boxAtlas?: boolean
  lockedKeys?: Partial<Record<Service,LockedToken>>
  lockedBox?:LockedToken
  rememberPlaces?:boolean
  autoReroute?:boolean
  hazards?:boolean
  economy?: Economy
  view?:View
  messaging?: Preferences
  turnsOnly?: boolean
  keys?: Keys
  outfit?:string
  progress: Progress
  recentPlaces?: string[]; favorites?: string[]
  helperKey: string
  radio: boolean
  timer: CD
  focus: CD
  recordsVersion: 1
  aidVersion: 1
  quests: Quest[]; perks: Perk[]; waypoints: Waypoint[]; notes: Note[]
  gear: Gear[]; lists: ShopList[]; aid: AidItem[]; events: CalEvent[]
  special: number[]; trackedId: number | null
  caps: number; xp: number; nextId: number; timerMin: number; focusMin: number
  overlay: boolean // show running timers / due reminders in the corner while the HUD is hidden
  compass: boolean // keep GPS running for the compass strip
  voice: { cloud?: boolean; preset: 'openai' | 'groq'; key: string; rate: number; source: 'glasses' | 'phone' } // speech-to-text settings
}

const KEY = 'pipboy.v1'
const T = { STAT: 0, INV: 1, DATA: 2, MAP: 3, RADIO: 4, SYSTEM: 5, MSG: 6 } as const
const SECTIONS = ['QUESTS', 'OBJECTIVES', 'CAL', 'LISTS', 'NOTES'] as const
const SPECIAL = ['STR', 'PER', 'END', 'CHA', 'INT', 'AGI', 'LCK'] as const
const SPECIAL_FULL = ['Strength', 'Perception', 'Endurance', 'Charisma', 'Intelligence', 'Agility', 'Luck']
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const ROWS = 5 // list rows under the title line. Lower this if text clips on your glasses.
const DEBUG = import.meta.env.DEV // shows the last input event in the footer during `npm run dev`

const seed = (): Save => ({
  recordsVersion: 1, aidVersion: 1, progress: newProgress(), radio: false, helperKey: '',
  timer: { state: 'idle', end: 0, left: 0 }, focus: { state: 'idle', end: 0, left: 0 },
  quests: [], perks: [],
  waypoints: [], notes: [], gear: [], events: [],
  lists: [{ id: 150, name: 'Shopping', items: [] }],
  aid: [{ id: 160, name: 'Water', target: 8, count: 0, day: '' }, { id: 161, name: 'Meals', target: 3, count: 0, day: '' }],
  special: [5, 5, 5, 5, 5, 5, 5], trackedId: null,
  caps: 0, xp: 0, nextId: 200, timerMin: 25, focusMin: 25, overlay: true, compass: true, voice: { preset: 'openai', key: '', rate: 16000, source: 'glasses' },
})

const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d) }

const bridge = await waitForEvenAppBridge()
// A regular browser has no Even host. Use its own origin's storage for local
// tasks only. Never pretend to have a HUD, device, or synced phone data.
const inEven = typeof (window as Window & { flutter_inappwebview?: { callHandler?: unknown } })
  .flutter_inappwebview?.callHandler === 'function'
if(!inEven) document.getElementById('overseer')?.remove()
const openPhone = setupTerminal()
const browserKey = 'piplink.browser.v1'

let storage = 'READY'
let needsRecords = false
let needsCondition = false
async function load(): Promise<Save> {
  try {
    const raw = inEven ? await bridge.getLocalStorage(KEY) : localStorage.getItem(browserKey)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid save')
      if (!('quests' in parsed) || !('caps' in parsed)) throw Error('Missing player data')
      const s = { ...seed(), ...parsed } as Save
      if (!s.progress?.total || !s.progress.days || !Array.isArray(s.progress.perks)
        || !s.voice || !s.timer || !s.focus) throw new Error('Incomplete save')
      if (!Array.isArray(s.special) || s.special.length !== 7 || !s.special.every(Number.isFinite)) throw Error('Invalid attributes')
      s.quests = s.quests.map(q => ({ ...q, tasks: q.tasks ?? [], due: q.due ?? null, doneAt: q.doneAt ?? (q.done ? Date.now() : null) })) // saves from before subtasks / due times
      for (const q of s.quests) {
        if (q.done) q.checkedRisk = true
        for (const t of q.tasks) if (t.done) t.checkedRisk = true
      }
      // INV always stored these arrays at the root. Keep them in place for DATA.
      needsRecords = parsed.recordsVersion === undefined || parsed.aidVersion === undefined
      // Version 1 retains the original counter array, including intentionally empty lists.
      if (s.aidVersion !== 1 || !Array.isArray(s.aid) || (parsed.aidVersion && !parsed.aid)
        || new Set(s.aid.map(a => a.id)).size !== s.aid.length
        || s.aid.some(a => !Number.isSafeInteger(a.id) || typeof a.name !== 'string'
          || !Number.isInteger(a.target) || a.target < 1 || a.target > 99
          || !Number.isSafeInteger(a.count) || a.count < 0 || typeof a.day !== 'string')) throw Error('Invalid trackers')
      if (s.recordsVersion !== 1 || !Array.isArray(s.notes) || !Array.isArray(s.lists)) throw Error('Invalid records')
      // reminders used to live in INV: they are quests with a due time now
      type OldNote = { id: number; text: string; done: boolean; kind?: string; due?: number | null }
      const old: OldNote[] = s.notes
      for (const n of old.filter(x => x.kind === 'reminder')) {
        s.quests.push({ id: n.id, title: n.text.slice(0, 40), done: n.done, doneAt: n.done ? Date.now() : null, main: false, due: n.due ?? null, tasks: [] })
      }
      s.notes = old.filter(x => x.kind !== 'reminder')
      needsCondition = s.economy?.condition === undefined
      migrate(s)
      return s
    }
  } catch { storage = 'LOAD FAILED' }
  return seed()
}
const S: Save = await load()
S.power = profile(S.power)
S.roadSource ??= S.boxAtlas ? 'file' : 'auto'
S.keys = inEven ? migrateKeys(S.keys, S.voice.preset, S.voice.key) : {}
S.voice.key = ''
const unlocked: Keys = {}
const keyFor = (id: Service) => unlocked[id] || S.keys?.[id] || ''
const speechKey = () => keyFor(S.voice.preset) || ''
const newWallet=needsCondition || !S.economy
migrate(S)
async function persist(state: Save) {
  if (inEven) {
    if (!(await bridge.setLocalStorage(KEY, JSON.stringify(state)))) throw Error('Storage rejected')
  } else
    localStorage.setItem(
      browserKey,
      JSON.stringify({ ...state, keys: {}, voice: { ...state.voice, key: '' }, helperKey: '', radio: false }),
    )
}

// Serialize writes so a slow bridge cannot overwrite a newer snapshot.
let writing = false
let pending = false
async function save() {
  if (storage === 'LOAD FAILED') return // never overwrite an unreadable save with sample data
  pending = true
  if (writing) return
  writing = true
  while (pending) {
    pending = false
    storage = 'SAVING'
    try {
      await persist(S)
      storage='SAVED'
    } catch { storage = 'SAVE FAILED' }
  }
  writing = false
  // The mutation already rendered its content. Only storage controls changed.
  renderStorage()
  refreshClocks()
  void render()
}

/* ───────────────────────── game logic ───────────────────────── */

const level = () => levelOf(S)
const perkDoneToday = (p: Perk) => p.last === dayKey()
const perkStreak = (p: Perk) => (p.last === dayKey() || p.last === yesterdayKey() ? p.streak : 0)

function payQuest(q: Quest) {
  if (q.done) q.credit = earn(S, 'quests', questPay(q))
  else { undo(S, 'quests', q.credit, questPay(q)); delete q.credit }
}

const questPct = (q: Quest) =>
  q.tasks.length ? Math.round((100 * q.tasks.filter(t => t.done).length) / q.tasks.length) : q.done ? 100 : 0
const questPay = (q: Quest) => (q.main ? 25 : 10)

/** A quest with tasks is complete exactly when every task is done; completing or reopening it moves caps and XP. */
function settleQuest(q: Quest) {
  if (!q.tasks.length) return
  const all = q.tasks.every(t => t.done)
  if (all !== q.done) {
    q.done = all
    if (all) q.checkedRisk = true // The last task already rolls once.
    q.doneAt = all ? Date.now() : null
    payQuest(q)
  }
}
const pendingHits: (() => void)[] = []
function completionRisk(record: Task | Quest) {
  const hit = rollHazard(record, !!S.hazards)
  if (!hit) return
  const name = ('tasks' in record ? 'Quest' : 'Task') + ' #' + record.id
  const apply = () => {
    const event = applyHazard(wallet(), name, hit)
    if (event) {
      const drop = hit.loot && awardSupply(wallet(), S.caps, hit.loot)
      const msg = event.name + ' · HP ' + event.deltaHP + ' · RAD +' + event.deltaRAD + (drop ? ' · ITEM ' + (item(hit.loot!)?.name ?? hit.loot) : '')
      say('hazardStatus', msg)
      voiceSay(msg)
    }
  }
  // A purchase may still be committing a snapshot. Apply to the winning
  // wallet before the pending quest save, including if the purchase fails.
  if (busy) pendingHits.push(apply)
  else apply()
}

function toggleQuest(id: number) { // only for quests without tasks
  const q = S.quests.find(x => x.id === id); if (!q || q.tasks.length) return
  q.done = !q.done; q.doneAt = q.done ? Date.now() : null
  payQuest(q)
  if (q.done) completionRisk(q)
  changed()
}

/** Finished quests leave the glasses right away, stay on the phone, and are deleted 2 days after completion (rewards are kept). */
const QUEST_KEEP_MS = 2 * 24 * 3600 * 1000
const activeQuests = () => S.quests.filter(q => !q.done)
function purgeDoneQuests(): boolean {
  const before = S.quests.length
  S.quests = S.quests.filter(q => !(q.done && q.doneAt != null && Date.now() - q.doneAt >= QUEST_KEEP_MS))
  return S.quests.length !== before
}
const keepLabel = (q: Quest) => {
  if (!q.done || q.doneAt == null) return ''
  const h = Math.max(0, Math.ceil((QUEST_KEEP_MS - (Date.now() - q.doneAt)) / 3600000))
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h`
}
function toggleTask(qid: number, tid: number) {
  const q = S.quests.find(x => x.id === qid); const t = q?.tasks.find(x => x.id === tid)
  if (!q || !t) return
  t.done = !t.done
  if (t.done) { t.credit = earn(S, 'tasks'); completionRisk(t) }
  else { undo(S, 'tasks', t.credit); delete t.credit }
  settleQuest(q); changed()
}
function addTask(qid: number, text: string) {
  const q = S.quests.find(x => x.id === qid); text = text.trim()
  if (!q || !text) return
  q.tasks.push({ id: S.nextId++, text: text.slice(0, 40), done: false }); settleQuest(q); changed()
}
function localDateTimeValue(ms: number | null) {
  if (ms == null) return ''
  const d = new Date(ms)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function editQuestDue(id: number, value: string) {
  const q = S.quests.find(x => x.id === id); if (!q) return
  const due = value ? new Date(value).getTime() : null
  if (value && (due == null || !Number.isFinite(due))) { say('hazardStatus', 'Invalid quest date/time.'); return }
  q.due = due; changed()
}
function deleteTask(qid: number, tid: number) {
  const q = S.quests.find(x => x.id === qid); if (!q) return
  q.tasks = q.tasks.filter(t => t.id !== tid); settleQuest(q); changed()
}
function addQuest(title: string, main: boolean, due: number | null = null) {
  title = title.trim(); if (!title) return
  S.quests.push({ id: S.nextId++, title: title.slice(0, 40), done: false, doneAt: null, main, due, tasks: [] })
  changed()
}
function deleteQuest(id: number) {
  S.quests = S.quests.filter(x => x.id !== id)
  if (qOpen === id) qOpen = null
  changed()
}
function togglePerk(id: number) {
  const p = S.perks.find(x => x.id === id); if (!p) return
  if (perkDoneToday(p)) {
    p.streak = Math.max(0, p.streak - 1)
    p.last = p.streak ? yesterdayKey() : ''
    undo(S, 'habits', p.credit, 5)
    delete p.credit
  } else {
    p.streak = p.last === yesterdayKey() ? p.streak + 1 : 1
    p.last = dayKey()
    p.credit = earn(S, 'habits', 5, p.streak)
  }
  changed()
}
function addPerk(name: string) {
  name = name.trim(); if (!name) return
  S.perks.push({ id: S.nextId++, name: name.slice(0, 30), streak: 0, last: '' })
  changed()
}
function deletePerk(id: number) { S.perks = S.perks.filter(x => x.id !== id); changed() }
function setSpecial(i: number, v: number) { S.special[i] = Math.max(1, Math.min(10, v)); changed() }

/* ───────────────────────── inventory: gear, shopping, aid, notes ───────────────────────── */

/** A quest is due when it has a due time that has passed and is not finished (this replaced INV reminders). */
const isDue = (q: Quest) => !q.done && q.due != null && q.due <= Date.now()
function fmtDue(ms: number) {
  const d = new Date(ms)
  return dayKey(d) === dayKey()
    ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
    : `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

// notes
const notesSorted = () => [...S.notes].sort((a, b) => Number(a.done) - Number(b.done) || b.id - a.id)
function addNote(text: string) {
  text = text.trim(); if (!text) return
  S.notes.push({ id: S.nextId++, text: text.slice(0, 80), done: false }); changed()
}
/** One note per non-empty line; leading list markers ("- ", "* ", "[ ] ", "1. ") are stripped. */
function importNotes(blob: string): number {
  let n = 0
  for (const raw of blob.split(/\r?\n/)) {
    const text = raw.replace(/^\s*(?:[-*•]|\d+[.)])?\s*(?:\[[ xX]?\])?\s*/, '').trim()
    if (!text) continue
    S.notes.push({ id: S.nextId++, text: text.slice(0, 80), done: false }); n++
  }
  if (n) changed()
  return n
}
function toggleNote(id: number) { const n = S.notes.find(x => x.id === id); if (n) { n.done = !n.done; changed() } }
function deleteNote(id: number) { S.notes = S.notes.filter(x => x.id !== id); changed() }

// gear / EDC checklist: weights are entered by you and stored in ounces
const UNIT_OZ = { oz: 1, lb: 16, g: 0.035274, kg: 35.274 } as const
const GEAR_PRESETS: { name: string; oz: number }[] = [ // rough ballpark weights; edit to match your own items
  { name: 'Phone', oz: 7 }, { name: 'Wallet', oz: 3 }, { name: 'Keys', oz: 3 }, { name: 'Flashlight', oz: 4 },
  { name: 'Multi-tool', oz: 6 }, { name: 'Power bank', oz: 10 }, { name: 'Earbuds', oz: 2 },
  { name: 'Pen', oz: 1 }, { name: 'Small first-aid kit', oz: 6 }, { name: 'Water bottle (empty)', oz: 8 },
]
const fmtWt = (oz: number) => (oz >= 16 ? `${(oz / 16).toFixed(1)} LB` : `${Math.round(oz * 10) / 10} OZ`)
function gearTotals() {
  const packed = S.gear.filter(g => g.packed)
  return { n: S.gear.length, nPacked: packed.length,
    packedOz: packed.reduce((a, g) => a + g.oz, 0), totalOz: S.gear.reduce((a, g) => a + g.oz, 0) }
}
function addGear(name: string, oz: number) {
  name = name.trim(); if (!name || !Number.isFinite(oz) || oz < 0) return
  S.gear.push({ id: S.nextId++, name: name.slice(0, 30), oz, packed: false }); changed()
}
function toggleGear(id: number) { const g = S.gear.find(x => x.id === id); if (g) { g.packed = !g.packed; changed() } }
function deleteGear(id: number) { S.gear = S.gear.filter(x => x.id !== id); changed() }

// DATA lists: each item cycles open -> bought -> missing
function addList(name: string) {
  name = name.trim(); if (!name) return
  S.lists.push({ id: S.nextId++, name: name.slice(0, 24), items: [] }); changed()
}
function deleteList(id: number) { S.lists = S.lists.filter(l => l.id !== id); if (openList === id) { openList = null } changed() }
function addShopItem(listId: number, text: string) {
  const l = S.lists.find(x => x.id === listId); text = text.trim()
  if (!l || !text) return
  l.items.push({ id: S.nextId++, text: text.slice(0, 40), state: 'open' }); changed()
}
function cycleShopItem(listId: number, itemId: number) {
  const it = S.lists.find(x => x.id === listId)?.items.find(x => x.id === itemId); if (!it) return
  it.state = it.state === 'open' ? 'bought' : it.state === 'bought' ? 'missing' : 'open'; changed()
}
function deleteShopItem(listId: number, itemId: number) {
  const l = S.lists.find(x => x.id === listId); if (!l) return
  l.items = l.items.filter(i => i.id !== itemId); changed()
}
const listLeft = (l: ShopList) => l.items.filter(i => i.state === 'open').length

// aid: daily counters that reset each day (manual: the SDK exposes no health data)
const aidCount = (a: AidItem) => (a.day === dayKey() ? a.count : 0)
function bumpAid(id: number) {
  const a = S.aid.find(x => x.id === id); if (!a) return
  const c = aidCount(a)
  a.day = dayKey(); a.count = c >= a.target ? 0 : c + 1; changed()
}
function addAid(name: string, target: number) {
  name = name.trim(); if (!name) return
  S.aid.push({ id: S.nextId++, name: name.slice(0, 24), target: Math.max(1, Math.min(99, Math.round(target) || 1)), count: 0, day: '' }); changed()
}
function deleteAid(id: number) { S.aid = S.aid.filter(x => x.id !== id); changed() }

/* ───────────────────────── utilities: flashlight ───────────────────────── */

// The Even SDK has no flashlight API, and a plugin cannot bring its own WebView (it runs inside Even's). Two routes:
//  1. the WebView camera torch: open the rear camera and switch its torch constraint on (needs a WebView that supports it);
//  2. the optional ROB-CO Link helper app (android-torchbridge/), which turns the LED on natively through Android's
//     CameraManager and answers on http://127.0.0.1:8081. It needs no camera permission and no WebView support.
const TORCH_HELPER = 'http://127.0.0.1:8081'
type Torch = { kind: 'webview'; track: MediaStreamTrack; video: HTMLVideoElement } | { kind: 'helper' }
let torch: Torch | null = null
let torchMsg = ''
let torchBusy = false

type HelperReply = { heading?: number; directions?: string; message?: string; app?: string; session?: string; error?: string; ready?: boolean; text?: string; uncertain?: boolean; version?: number; torch?: boolean; on?: boolean; ring?: boolean }
let torchTimeout: number | undefined
async function helper(path: string, key = S.helperKey, route=""): Promise<HelperReply | null> {
  if (!key) return null
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 3000)
  try {
    const r = await fetch(`${TORCH_HELPER}${path}`, {
      method: path === '/status' || path.startsWith('/speech/') ? 'GET' : 'POST',
      cache: 'no-store', redirect: 'error', signal: controller.signal,
      headers: { 'X-Pip-Key': key, ...(route?{'X-Pip-Route':route}:{}) },
    })
    return r.ok ? await r.json() : null
  } catch { return null }
  finally { clearTimeout(timeout) }
}

async function findPhone() {
  if (!inEven || !S.helperKey) { voiceSay('PAIR ROB-CO LINK ON PHONE'); return }
  const reply = await helper('/ring')
  voiceSay(reply?.ring ? 'ALARM REQUESTED' : 'CHECK ROB-CO LINK ON PHONE')
}

function dropVideo(v?: HTMLVideoElement) { if (v) { v.srcObject = null; v.remove() } }

async function webviewTorch(): Promise<{ ok: true; track: MediaStreamTrack; video: HTMLVideoElement } | { ok: false; reason: string }> {
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, reason: 'PHONE CAMERA UNAVAILABLE' }
  let reason = 'FLASHLIGHT FAILED'
  // rear camera first; some phones only honour the torch on a camera that is also streaming into a video element
  for (const video of [{ facingMode: { exact: 'environment' } }, { facingMode: { ideal: 'environment' } }]) {
    let stream: MediaStream | null = null
    let el: HTMLVideoElement | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video })
      const track = stream.getVideoTracks()[0]
      el = document.createElement('video')
      el.muted = true; el.playsInline = true; el.srcObject = stream
      el.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none'
      document.body.appendChild(el)
      await el.play().catch(() => {})
      await track.applyConstraints({ advanced: [{ torch: true } as MediaTrackConstraintSet] })
      // advanced constraints fail silently when unsupported, so confirm from the track's actual settings
      const set = track.getSettings() as { torch?: boolean }
      const cap = (track.getCapabilities?.() ?? {}) as { torch?: boolean }
      if (set.torch === true || (set.torch === undefined && cap.torch === true)) return { ok: true, track, video: el }
      reason = 'PHONE TORCH UNAVAILABLE'
    } catch (e) {
      const n = (e as { name?: string }).name
      reason = n === 'NotAllowedError' ? 'CAMERA PERMISSION DENIED' : n === 'NotReadableError' ? 'CAMERA IS BUSY IN ANOTHER APP'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? reason : 'FLASHLIGHT FAILED'
      console.error('torch attempt failed', n, e)
      if (n === 'NotAllowedError' || n === 'NotReadableError') { stream?.getTracks().forEach(t => t.stop()); dropVideo(el); return { ok: false, reason } }
    }
    stream?.getTracks().forEach(t => t.stop()); dropVideo(el)
  }
  return { ok: false, reason }
}

async function setTorch(on: boolean) {
  if (!inEven) { voiceSay('OPEN IN EVEN FOR FLASHLIGHT'); return }
  if (torchBusy || (on && torch)) return
  torchBusy = true; render(); renderPhone()
  try {
    if (!on) {
      if (torch?.kind === 'webview') { torch.track.stop(); dropVideo(torch.video) }
      else if (torch?.kind === 'helper' && (await helper('/torch?on=0'))?.on !== false) {
        torchMsg = 'OFF UNCONFIRMED. CHECK PHONE.'
        return
      }
      torch = null; torchMsg = ''
      return
    }
    const w = await webviewTorch()
    if (w.ok) {
      w.track.onended = () => {
        if (torch?.kind === 'webview' && torch.track === w.track) {
          dropVideo(w.video); torch = null; render(); renderPhone()
        }
      }
      torch = { kind: 'webview', track: w.track, video: w.video }; torchMsg = ''
      return
    }
    if (!S.helperKey) { torchMsg = `${w.reason}. PAIR ROB-CO LINK.`; return }
    const h = await helper('/torch?on=1') // fall back to the ROB-CO Link helper app if it is running
    if (h?.on) { torch = { kind: 'helper' }; torchMsg = ''; return }
    torchMsg = h === null ? `${w.reason}. HELPER APP NOT RUNNING.` : `${w.reason}. HELPER COULD NOT SWITCH ON THE LED.`
  } finally {
    clearTimeout(torchTimeout)
    if (on && torch) torchTimeout = window.setTimeout(() => void setTorch(false), 120000)
    torchBusy = false; render(); renderPhone()
  }
}

/* ───────────────────────── calendar ───────────────────────── */

const DAY_MS = 86400000
const DOW3 = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const dayStart = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }
const addDays = (t: number, n: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime() }
const addMonths = (t: number, n: number) => {
  const d = new Date(t)
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate() // clamp 31 Jan + 1 month to the end of Feb
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)).getTime()
}

function tzOffsetMs(utc: number, tz: string): number {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const p: Record<string, string> = {}
  for (const x of f.formatToParts(new Date(utc))) p[x.type] = x.value
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - utc
}
function tzToEpoch(y: number, mo: number, d: number, h: number, mi: number, sec: number, tz: string): number {
  const wall = Date.UTC(y, mo - 1, d, h, mi, sec)
  try { let t = wall - tzOffsetMs(wall, tz); t = wall - tzOffsetMs(t, tz); return t }
  catch { return new Date(y, mo - 1, d, h, mi, sec).getTime() } // unknown zone name: treat as local time
}
function parseIcsDate(val: string, params: Record<string, string>): { t: number; allDay: boolean } | null {
  const m = val.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/)
  if (!m) return null
  const y = +m[1], mo = +m[2], d = +m[3]
  if (m[4] === undefined) return { t: new Date(y, mo - 1, d).getTime(), allDay: true }
  const h = +m[4], mi = +m[5], sec = +(m[6] ?? 0)
  if (m[7]) return { t: Date.UTC(y, mo - 1, d, h, mi, sec), allDay: false }
  if (params.TZID) return { t: tzToEpoch(y, mo, d, h, mi, sec, params.TZID), allDay: false }
  return { t: new Date(y, mo - 1, d, h, mi, sec).getTime(), allDay: false }
}
const icsText = (v: string) => v.replace(/\\[nN]/g, ' ').replace(/\\([,;\\])/g, '$1')

/** Parses .ics text (Google Calendar export or "secret address in iCal format" file) into events. */
function parseICS(text: string): Omit<CalEvent, 'id'>[] {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')
  type D = { t: number; allDay: boolean }
  type Raw = { uid?: string; title: string; start?: D; end?: D; rrule?: string; ex: number[]; recur?: number; cancelled: boolean }
  const raws: Raw[] = []
  let cur: Raw | null = null
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = { title: '', ex: [], cancelled: false }; continue }
    if (line === 'END:VEVENT') { if (cur) raws.push(cur); cur = null; continue }
    if (!cur) continue
    const colon = line.indexOf(':'); if (colon < 0) continue
    const [name, ...ps] = line.slice(0, colon).split(';')
    const params: Record<string, string> = {}
    for (const p of ps) { const [k, v] = p.split('='); if (k) params[k.toUpperCase()] = (v ?? '').replace(/"/g, '') }
    const val = line.slice(colon + 1)
    switch (name.toUpperCase()) {
      case 'UID': cur.uid = val.trim(); break
      case 'SUMMARY': cur.title = icsText(val); break
      case 'DTSTART': cur.start = parseIcsDate(val, params) ?? undefined; break
      case 'DTEND': cur.end = parseIcsDate(val, params) ?? undefined; break
      case 'RRULE': cur.rrule = val.trim(); break
      case 'EXDATE': for (const v of val.split(',')) { const d = parseIcsDate(v, params); if (d) cur.ex.push(d.t) } break
      case 'RECURRENCE-ID': { const d = parseIcsDate(val, params); if (d) cur.recur = d.t; break }
      case 'STATUS': if (val.trim().toUpperCase() === 'CANCELLED') cur.cancelled = true; break
    }
  }
  // edited or cancelled single instances of a repeating event: hide the original instance on the master
  for (const r of raws) {
    if (r.recur == null) continue
    const master = raws.find(m => m.uid === r.uid && m.rrule && m.recur == null)
    if (master) master.ex.push(r.recur)
  }
  const out: Omit<CalEvent, 'id'>[] = []
  for (const r of raws) {
    if (!r.start || r.cancelled) continue
    out.push({
      title: (r.title || '(no title)').slice(0, 80), start: r.start.t, allDay: r.start.allDay,
      end: r.end ? r.end.t : r.start.allDay ? r.start.t + DAY_MS : null,
      rrule: r.recur == null ? r.rrule : undefined, exdates: r.ex.length ? r.ex : undefined, src: 'ics',
    })
    if (out.length >= 3000) break
  }
  return out
}

type Rule = { freq: string; interval: number; count: number; until: number; byday: number[] }
const WD: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }
function parseRule(r: string): Rule | null {
  const m: Record<string, string> = {}
  for (const part of r.replace(/^RRULE:/i, '').split(';')) { const [k, v] = part.split('='); if (k && v) m[k.toUpperCase()] = v }
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(m.FREQ)) return null
  let until = 0
  if (m.UNTIL) { const u = parseIcsDate(m.UNTIL, {}); if (u) until = u.allDay ? u.t + DAY_MS - 1 : u.t }
  return {
    freq: m.FREQ, interval: Math.max(1, parseInt(m.INTERVAL) || 1), count: parseInt(m.COUNT) || 0, until,
    byday: (m.BYDAY ?? '').split(',').map(x => WD[x.replace(/^[+-]?\d+/, '')]).filter(x => x !== undefined),
  }
}

/** Start times of one event inside [from, to). Supports DAILY / WEEKLY (BYDAY) / MONTHLY (same day) / YEARLY with INTERVAL, COUNT, UNTIL, EXDATE. */
function occurrences(ev: CalEvent, from: number, to: number): number[] {
  const dur = ev.end != null ? ev.end - ev.start : ev.allDay ? DAY_MS : 0
  const hit = (t: number) => (dur > 0 ? t < to && t + dur > from : t >= from && t < to)
  const rule = ev.rrule ? parseRule(ev.rrule) : null
  if (!rule) return hit(ev.start) ? [ev.start] : []
  const out: number[] = []
  const ex = ev.exdates ?? []
  const b = new Date(ev.start)
  const h = b.getHours(), mi = b.getMinutes(), sec = b.getSeconds()
  let n = 0, guard = 0
  const take = (t: number): boolean => { // false = stop generating
    if (t < ev.start) return true
    if (rule.until && t > rule.until) return false
    if (rule.count && ++n > rule.count) return false
    if (t >= to) return false
    if (hit(t) && !ex.some(x => Math.abs(x - t) < 60000)) out.push(t)
    return true
  }
  if (rule.freq === 'DAILY') {
    for (let i = 0; guard++ < 20000; i += rule.interval)
      if (!take(new Date(b.getFullYear(), b.getMonth(), b.getDate() + i, h, mi, sec).getTime())) break
  } else if (rule.freq === 'WEEKLY') {
    const days = rule.byday.length ? [...rule.byday].sort((x, y) => x - y) : [b.getDay()]
    const sunday = b.getDate() - b.getDay()
    outer: for (let w = 0; guard++ < 5000; w += rule.interval)
      for (const wd of days) if (!take(new Date(b.getFullYear(), b.getMonth(), sunday + w * 7 + wd, h, mi, sec).getTime())) break outer
  } else if (rule.freq === 'MONTHLY') {
    for (let i = 0; guard++ < 2000; i += rule.interval) {
      const t = new Date(b.getFullYear(), b.getMonth() + i, b.getDate(), h, mi, sec)
      if (t.getDate() !== b.getDate()) continue // e.g. the 31st in a 30-day month
      if (!take(t.getTime())) break
    }
  } else {
    for (let i = 0; guard++ < 500; i += rule.interval) {
      const t = new Date(b.getFullYear() + i, b.getMonth(), b.getDate(), h, mi, sec)
      if (t.getDate() !== b.getDate()) continue
      if (!take(t.getTime())) break
    }
  }
  return out
}

type Occ = { title: string; start: number; end: number | null; allDay: boolean; quest?: boolean }
function occurrencesBetween(from: number, to: number): Occ[] {
  const out: Occ[] = []
  for (const ev of S.events) {
    for (const t of occurrences(ev, from, to)) out.push({ title: (ev.done ? "■ " : "") + ev.title, start: t, end: ev.end != null ? t + (ev.end - ev.start) : null, allDay: ev.allDay })
  }
  for (const q of S.quests) if (!q.done && q.due != null && q.due >= from && q.due < to) out.push({ title: q.title, start: q.due, end: null, allDay: false, quest: true })
  return out.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start)
}
let evVersion = 0
let memoVer = -1
const dayMemo = new Map<string, Occ[]>()
function eventsOnDay(t: number): Occ[] {
  if (memoVer !== evVersion) { dayMemo.clear(); memoVer = evVersion }
  const k = dayKey(new Date(t))
  let r = dayMemo.get(k)
  if (!r) { const st = dayStart(t); r = occurrencesBetween(st, addDays(st, 1)); dayMemo.set(k, r) }
  return r
}
const occLabel = (o: Occ) => {
  const d = new Date(o.start)
  return `${o.allDay ? 'ALL DAY' : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`} ${o.quest ? '[Q] ' : ''}${o.title}`
}

function addEvent(title: string, start: number, end: number | null, allDay: boolean, repeat: string) {
  title = title.trim(); if (!title || !Number.isFinite(start)) return
  const st = allDay ? dayStart(start) : start
  const en = allDay ? (end != null && Number.isFinite(end) ? dayStart(end) + DAY_MS : st + DAY_MS) : end != null && Number.isFinite(end) && end > st ? end : null
  S.events.push({ id: S.nextId++, title: title.slice(0, 80), start: st, end: en, allDay, src: 'manual',
    rrule: repeat ? `FREQ=${repeat}` : undefined })
  changed()
}
function deleteEvent(id: number) { S.events = S.events.filter(e => e.id !== id); changed() }
function importICS(text: string): number {
  const parsed = parseICS(text)
  if (!parsed.length) return 0
  S.events = S.events.filter(e => e.src !== 'ics') // re-importing replaces the previous import
  for (const e of parsed) S.events.push({ ...e, id: S.nextId++ })
  changed(); return parsed.length
}
function clearImported(): number {
  const n = S.events.filter(e => e.src === 'ics').length
  S.events = S.events.filter(e => e.src !== 'ics'); changed(); return n
}

/* ───────────────────────── map & compass logic (no API key needed) ───────────────────────── */

let fix: AppLocation | null = null
let course: number | null = null
let courseTime = 0
let anchor: AppLocation | null = null
let phoneHeading: number | null = null
let fieldTime = 0
let directions = ''
let polling = false
const fieldFresh = () => Date.now() - fieldTime < 3500 && !!S.helperKey && !hidden
const magnetic = () => fieldFresh() && S.compass ? phoneHeading : null
const currentCourse = () => magnetic() ?? (Date.now() - courseTime <= 30000 ? course : null)
async function pollField() {
  if (!wantsGPS() || !S.helperKey || polling || voiceState !== 'idle') return
  const demand = power()
  const notification = demand.viewing && selectedProvider()==='google' && !route
  if ((!demand.heading && !notification) || Date.now() < nextHeading) return
  nextHeading = Date.now() + (demand.heading || 3000)
  polling = true
  const key = S.helperKey
  const map = notification
  try {
    const result = await helper(map ? '/map' : '/heading', key)
    if (!power().viewing || S.helperKey !== key) return
    if (!result) { nextHeading = Date.now()+10000; return }
    fieldTime = Date.now()
    phoneHeading = typeof result?.heading === 'number' && result.heading >= 0 && result.heading < 360 ? smooth(magnetic(),result.heading) : null
    directions = map && tab === T.MAP && typeof result?.directions === 'string' ? result.directions.replace(/\s+/g,' ') : ''
    render()
  } finally { polling = false }
}

let locOn = false
let highLocation = false
let locationInterval = 0
let stillSince = 0
let nextHeading = 0
let locating = false
let gpsError = false
let fixTime = 0
const staleFix = () => Date.now() - fixTime > 30000
const gpsStatus = () => locating ? 'WAIT' : gpsError ? 'UNAVAILABLE' : !locOn ? 'OFF' : !fix ? 'SEARCH' : staleFix() ? 'STALE' : 'FIX'
const linked = () => !['disconnected','connectionFailed','connecting'].includes(deviceLink)
function power() {
  return powerPolicy(profile(S.power), {
    foreground: !document.hidden, connected: linked(),
    hudMap: tab === T.MAP && !hidden && !stopped,
    phoneMap: phoneMapOpen && !stopped,
    navigation: liveRoute(), stationary: !!stillSince && Date.now()-stillSince >= 20000,
    compass: S.compass,
  })
}
let phoneMapOpen = false
const wantsGPS = () => inEven && power().interval > 0

const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const compass = (deg: number) => DIRS[Math.round(((deg % 360) + 360) % 360 / 45) % 8]
const rad = (d: number) => (d * Math.PI) / 180

function noteFix(l: AppLocation) {
  weakFix=!validFix(l,Date.now())
  if(weakFix){progress=undefined;course=null;anchor=null;return}
  if (staleFix()) { anchor = null; course = null }
  fixTime = l.timestamp == null ? Date.now() : l.timestamp < 1e11 ? l.timestamp*1000 : l.timestamp
  fix = l
  stillSince = l.speed != null && l.speed >= 0 && l.speed < 0.5 ? stillSince || Date.now() : 0
  if(pendingPreview && tab===T.MAP && !hidden && !document.hidden)void requestRoute(routeInput.value,travelMode,true)
  updateMatch()
  if (typeof l.heading === 'number' && Number.isFinite(l.heading) && l.heading >= 0 && l.heading < 360 && l.speed !== 0) {
    course = smooth(course,l.heading)
  } else {
    // Some phones supply coordinates without a course. Ignore movement inside the accuracy radius.
    if (!anchor) { anchor = l; return }
    const threshold = Math.max(10, (anchor.accuracy ?? 0) + (l.accuracy ?? 0))
    if (distanceM(anchor.latitude, anchor.longitude, l.latitude, l.longitude) < threshold) return
    course = bearingDeg(anchor.latitude, anchor.longitude, l.latitude, l.longitude)
  }
  anchor = l
  courseTime = fixTime
}

function distanceM(a: number, b: number, c: number, d: number) {
  const dLat = rad(c - a), dLon = rad(d - b)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}
function bearingDeg(a: number, b: number, c: number, d: number) {
  const y = Math.sin(rad(d - b)) * Math.cos(rad(c))
  const x = Math.cos(rad(a)) * Math.sin(rad(c)) - Math.sin(rad(a)) * Math.cos(rad(c)) * Math.cos(rad(d - b))
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}
const fmtDist = (m: number) => (m < 160 ? `${Math.round(m * 3.281)} FT` : `${(m / 1609.34).toFixed(1)} MI`)

function relArrow(brg: number) {
  const lastHeading = currentCourse()
  if (lastHeading == null) return ''
  const diff = (brg - lastHeading + 360) % 360
  return diff < 45 || diff >= 315 ? '▲' : diff < 135 ? '▶' : diff < 225 ? '▼' : '◀'
}
function wpInfo(w: Waypoint) {
  if (!fix || !fresh()) return { dist: '--', dir: '', arrow: '' }
  const m = distanceM(fix.latitude, fix.longitude, w.lat, w.lng)
  const b = bearingDeg(fix.latitude, fix.longitude, w.lat, w.lng)
  return { dist: fmtDist(m), dir: compass(b), arrow: relArrow(b) }
}

/** Accepts "lat,lng" or a full Google Maps link containing coordinates. Short links (maps.app.goo.gl) can't be resolved offline. */
function parseCoords(text: string): { lat: number; lng: number } | null {
  let t = text.trim()
  try { t = decodeURIComponent(t) } catch { /* keep raw */ }
  const pats = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /[?&](?:query|destination|q|ll)=(-?\d+\.?\d*),(-?\d+\.?\d*)/,
    /^\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*$/,
  ]
  for (const p of pats) {
    const m = t.match(p)
    if (m) {
      const lat = parseFloat(m[1]), lng = parseFloat(m[2])
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng }
    }
  }
  return null
}
function addWaypoint(name: string, lat: number, lng: number) {
  earn(S, 'markers')
  S.waypoints.push({ id: S.nextId++, name: (name.trim() || `MARKER ${S.waypoints.length + 1}`).slice(0, 30), lat, lng })
  changed()
}
function deleteWaypoint(id: number) {
  S.waypoints = S.waypoints.filter(w => w.id !== id)
  if (S.trackedId === id) S.trackedId = null
  changed()
}
async function markHere(name = ''): Promise<boolean> {
  let f = fresh() ? fix : null
  if (!f) { try { f = await bridge.getAppLocation({ accuracy: AppLocationAccuracy.Medium, timeoutMs: 4000 }) } catch { /* no permission */ } }
  if (!f || !validFix(f,Date.now())) return false
  noteFix(f)
  addWaypoint(name, f.latitude, f.longitude)
  return true
}

bridge.onAppLocationChanged(l => {
  if (!wantsGPS()) return
  noteFix(l)
  if (!gpsError) void syncLocation()
  if (power().viewing) { void render(); renderMapPanel() }
})

// Serialize transitions. The user can hide the HUD during a slow permission prompt.
async function syncLocation() {
  const next = power()
  if (!next.viewing) { fieldTime = 0; phoneHeading = null; directions = '' }
  if (!inEven || locating || !locationChange(locOn ? locationInterval : 0, highLocation, next)) return
  const accuracy = next.high ? AppLocationAccuracy.High : AppLocationAccuracy.Medium
  locating = true
  gpsError = false
  const start = wantsGPS()
  try {
    if (start) {
      if (locOn) {
        if (!(await bridge.stopAppLocationUpdates())) {
          gpsError = true
          return
        }
        locOn = false
        if (!wantsGPS()) return
      }
      if (!fresh()) {
        const f = await bridge
          .getAppLocation({ accuracy, timeoutMs: 4000 })
          .catch(() => null)
        if (!wantsGPS()) return
        if (f) noteFix(f)
      }
      highLocation = next.high
      locationInterval = next.interval
      locOn = await bridge.startAppLocationUpdates({
        accuracy,
        intervalMs: next.interval,
        distanceFilter: 0,
      })
      gpsError = !locOn
    } else {
      gpsError = !(await bridge.stopAppLocationUpdates())
      locOn = gpsError
    }
  } catch {
    gpsError = true
  } finally {
    locating = false
    if (!wantsGPS()) {
      stillSince = fieldTime = 0
      phoneHeading = null
      fix = null
      course = null
      anchor = null
    }
    render()
    renderPhone()
    if (start !== wantsGPS() || (!gpsError && locationChange(locOn ? locationInterval : 0,highLocation,power()))) void syncLocation()
  }
}

/* ───────────────────────── weather (Open-Meteo, no API key) ───────────────────────── */

type Weather = {
  at: number; temp: number; feels: number; humidity: number; wind: number; code: number; precipNow: number
  popNext6: number; temp6: number
  night: boolean; hours: FieldHour[]; sunrise: string; sunset: string
  days: { label: string; hi: number; lo: number; pop: number; code: number }[]
}
let weather: Weather | null = null
let wxState: 'idle' | 'loading' | 'error' | 'nolocation' = 'idle'
let wxTried = 0
const WX_STALE_MS = 20 * 60 * 1000
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

function wxText(code: number): string {
  if (code === 0) return 'CLEAR'
  if (code === 1) return 'MOSTLY CLEAR'
  if (code === 2) return 'PARTLY CLOUDY'
  if (code === 3) return 'OVERCAST'
  if (code === 45 || code === 48) return 'FOG'
  if (code >= 51 && code <= 57) return 'DRIZZLE'
  if (code === 66 || code === 67) return 'FREEZING RAIN'
  if (code >= 61 && code <= 65) return 'RAIN'
  if (code >= 80 && code <= 82) return 'SHOWERS'
  if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) return 'SNOW'
  if (code >= 95) return 'THUNDERSTORM'
  return 'UNKNOWN'
}
const wxIsSnow = (c: number) => [71, 73, 75, 77, 85, 86].includes(c)
const wxIsWet = (c: number) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95

async function fetchWeather() {
  if (wxState === 'loading') return
  wxTried = Date.now(); wxState = 'loading'; render()
  try {
    let f = fresh() ? fix : null
    if (!f) f = await bridge.getAppLocation({ accuracy: AppLocationAccuracy.Medium, timeoutMs: 5000 })
    if (!f) { wxState = 'nolocation'; return }
    noteFix(f)
    const q = new URLSearchParams({
      latitude: f.latitude.toFixed(2), longitude: f.longitude.toFixed(2), // rounded to ~1 km before leaving the phone
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day',
      hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
      temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', precipitation_unit: 'inch',
      timezone: 'auto', forecast_days: '4',
    })
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`)
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const j = await r.json()
    const c = j.current
    const nowHour = String(c.time).slice(0, 13) + ':00'
    let idx = (j.hourly.time as string[]).findIndex(t => t >= nowHour)
    if (idx < 0) idx = 0
    const pops = (j.hourly.precipitation_probability as (number | null)[]).slice(idx, idx + 6).map(x => x ?? 0)
    const temps = (j.hourly.temperature_2m as number[]).slice(idx, idx + 6)
    weather = {
      night: c.is_day === 0, sunrise: j.daily.sunrise[0]?.slice(11,16) || '--', sunset: j.daily.sunset[0]?.slice(11,16) || '--',
      hours: temps.map((temp,i) => ({
        temp, hour: j.hourly.time[idx+i].slice(11,13),
        pop: j.hourly.precipitation_probability[idx+i], sky: skyOf(j.hourly.weather_code[idx+i], j.hourly.is_day[idx+i] === 0),
      })),
      at: Date.now(), temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m,
      wind: c.wind_speed_10m, code: c.weather_code, precipNow: c.precipitation,
      popNext6: pops.length ? Math.max(...pops) : 0, temp6: temps.length ? temps[temps.length - 1] : c.temperature_2m,
      days: (j.daily.time as string[]).map((t, i) => ({
        label: i === 0 ? 'TODAY' : i === 1 ? 'TOMORROW' : DOW[new Date(`${t}T12:00:00`).getDay()],
        hi: j.daily.temperature_2m_max[i], lo: j.daily.temperature_2m_min[i],
        pop: j.daily.precipitation_probability_max[i] ?? 0, code: j.daily.weather_code[i],
      })),
    }
    wxState = 'idle'
  } catch (e) {
    console.error('weather fetch failed', e); wxState = 'error'
  } finally { render(); renderPhone() }
}

/** Plain rule-of-thumb clothing advice from the feels-like temperature, rain chance and wind, plus the icons to draw for it. */
function outfit(w: Weather): { text: string; icons: Icon[] } {
  const t = Math.min(w.feels, w.temp6)
  let base: string
  let icons: Icon[]
  if (t >= 85) { base = 'light shorts, a tee and a hat'; icons = ['tee', 'shorts', 'cap'] }
  else if (t >= 70) { base = 'a tee and light pants or shorts'; icons = ['tee', 'shorts'] }
  else if (t >= 55) { base = 'a long sleeve or light layer with pants'; icons = ['longsleeve', 'pants'] }
  else if (t >= 40) { base = 'a jacket over a layer, with pants'; icons = ['jacket', 'pants'] }
  else if (t >= 25) { base = 'a warm coat, hat and gloves'; icons = ['coat', 'beanie', 'gloves'] }
  else { base = 'a heavy coat, thermal base layer, hat and gloves'; icons = ['coat', 'beanie', 'gloves'] }
  const bring: string[] = []
  let note = ''
  if (w.code >= 95) { note = ' Storms nearby: stay inside if you can.'; icons.push('bolt') }
  else if (wxIsSnow(w.code) || (w.popNext6 >= 40 && w.feels <= 32)) { bring.push('waterproof boots'); icons.push('boots') }
  else if (w.popNext6 >= 40 || wxIsWet(w.code)) { bring.push('a rain shell or umbrella'); icons.push('umbrella') }
  if (w.wind >= 20) { bring.push('a windbreaker'); icons.push('windbreaker') }
  if (w.feels >= 80) { bring.push('sunscreen and water'); icons.push('sun') }
  if (w.feels - w.temp6 >= 10) { bring.push('an extra layer for later'); icons.push('longsleeve') }
  const text = `Wear ${base}.${bring.length ? ` Bring ${bring.join(', ')}.` : ''}${note}`
  return { text, icons: [...new Set(icons)].slice(0, 6) }
}

const skyOf = (code: number, night = false): Sky =>
  night && code <= 1 ? 'night' :
  code <= 1 ? 'clear' : code === 2 ? 'partly' : code === 3 ? 'cloud' : code === 45 || code === 48 ? 'fog'
  : wxIsSnow(code) ? 'snow' : code >= 95 ? 'storm' : wxIsWet(code) ? 'rain' : 'cloud'

// ROB-CO Link (Android) shares active media sessions through a local, paired WebSocket bridge.
const BRIDGE_URL = 'ws://127.0.0.1:8082/'

type Media = {
  title: string; artist: string; isPlaying: boolean
  position: number; duration: number; speed: number
  volume: number | null; sourceApp: string | null
  version: string | null
  at: number // when this snapshot arrived, so position can advance locally between pushes
}
let media: Media | null = null
let ws: WebSocket | null = null
let wsState: 'connecting' | 'open' | 'closed' = 'closed'
let wsRetryAt = 0
let retryDelay = 5000
let sentVisible: boolean | null = null
let lastCmd = ''
let bridgeProblem = ''
let helperVerified: boolean | null = null

const CTRL: { label: string; cmd: string }[] = [
  { label: '◀10', cmd: 'seek_backward:10' },
  { label: '◀◀', cmd: 'prev' },
  { label: '▶', cmd: 'play_pause' }, // shows II while playing (see radioText)
  { label: '▶▶', cmd: 'next' },
  { label: '10▶', cmd: 'seek_forward:10' },
  { label: 'V-', cmd: 'vol_down' },
  { label: 'V+', cmd: 'vol_up' },
]
let ctrlIdx = 2

function enableRadio(enabled: boolean) {
  S.radio = enabled
  bridgeProblem = ''
  const old = ws
  ws = null; media = null; wsState = 'closed'; sentVisible = null
  old?.close()
  if (enabled) connectBridge()
  changed()
  renderPhone()
}

function connectBridge() {
  if (!inEven || !S.radio || document.hidden) return
  if (!mediaBridgeKeyAccepted(S.helperKey)) { wsState = 'closed'; return }
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return
  wsRetryAt = Date.now() + retryDelay
  retryDelay = Math.min(60000,retryDelay*2)
  let sock: WebSocket
  const protocols = mediaHandshakeProtocols(S.helperKey)
  try { sock = new WebSocket(BRIDGE_URL, protocols) } catch (e) { wsState = 'closed'; bridgeProblem = `WebSocket setup failed: ${(e as Error).message}`; return }
  ws = sock; wsState = 'connecting'; bridgeProblem = 'Waiting for ROB-CO Link handshake'
  const deadline = window.setTimeout(() => {
    if (ws === sock && wsState === 'connecting') {
      bridgeProblem = 'Handshake timed out after 6 seconds'
      sock.close()
      renderPhone()
    }
  }, 6000)
  sock.onopen = () => {
    if (ws !== sock) return
    clearTimeout(deadline)
    if (!mediaHandshakeAccepted(sock.protocol, protocols)) {
      bridgeProblem = 'Unexpected ROB-CO Link protocol'
      sock.close()
      return
    }
    retryDelay = 5000
    wsState = 'open'; bridgeProblem = ''; sentVisible = null; syncBridgeVisibility(); render(); renderPhone()
  }
  sock.onmessage = ev => {
    if (ws !== sock || wsState !== 'open' || typeof ev.data !== 'string') return
    try {
      const m = JSON.parse(ev.data) as unknown
      if (mediaSnapshotAccepted(m) && typeof m.error === 'string') {
        playerErrorUntil = Date.now()+4000
        renderRouteRadio()
        say('radioMsg', 'No active player or unsupported control.')
        voiceSay('CHECK PLAYER OR CONTROL')
        return
      }
      if (!mediaSnapshotUsable(m)) { bridgeProblem = 'ROB-CO Link sent invalid media data'; sock.close(); renderPhone(); return }
      media = {
        title: m.title,
        artist: m.artist,
        isPlaying: m.isPlaying,
        position: m.position,
        speed: typeof m.speed === 'number' && Number.isFinite(m.speed) ? m.speed : 1,
        duration: m.duration,
        volume: typeof m.volume === 'number' && Number.isFinite(m.volume) ? m.volume : null,
        sourceApp: typeof m.sourceApp === 'string' && m.sourceApp ? playerName(m.sourceApp, typeof m.sourceLabel === 'string' ? m.sourceLabel : undefined) : null,
        version: '1', at: Date.now(),
      }
      render(); renderRadioPhone()
    } catch { /* ignore non-JSON frames */ }
  }
  sock.onclose = ev => {
    clearTimeout(deadline)
    if (ws !== sock) return
    if (wsState === 'connecting') bridgeProblem = ev.code === 1006
      ? 'Handshake failed: check same phone, bridge running, code and local-network access'
      : `Bridge closed during handshake (${ev.code})`
    ws = null; media = null; wsState = 'closed'; sentVisible = null; render(); renderPhone()
  }
  sock.onerror = () => { bridgeProblem = 'WebSocket failed; check ROB-CO Link is running on this phone'; renderPhone() }
}

/** Request a fresh player snapshot on visibility changes. */
function syncBridgeVisibility() {
  if (!ws || wsState !== 'open' || ws.readyState !== WebSocket.OPEN) return
  const want = !document.hidden && ((!hidden && linked() && (tab===T.RADIO || panelOpen)) || !$('radioState').closest('section')?.hidden)
  if (sentVisible === want) return
  const mapped = mediaWireCommand(want ? 'ui_visible' : 'ui_hidden')
  if (mapped) { ws.send(JSON.stringify(mapped)); sentVisible = want }
}

function sendBridgeMessage(message: string): boolean {
  if (!ws || wsState !== 'open' || ws.readyState !== WebSocket.OPEN) { lastCmd = 'NOT CONNECTED'; render(); return false }
  const mapped = mediaWireCommand(message)
  if (!mapped) { lastCmd = 'UNSUPPORTED COMMAND'; render(); return false }
  ws.send(JSON.stringify(mapped)); lastCmd = message
  window.setTimeout(() => {
    if (ws?.readyState === WebSocket.OPEN && !hidden) {
      const refresh = mediaWireCommand('ui_visible')
      if (refresh) ws.send(JSON.stringify(refresh))
    }
  }, 500)
  return true
}

function sendCmd(cmd: string): boolean { return sendBridgeMessage(cmd) }

function mediaPosition(): number {
  if (!media) return 0
  return playbackPosition(media.position, media.duration, media.isPlaying ? media.speed : 0, Date.now() - media.at)
}
const clockMs = (ms: number) => {
  const t = Math.floor(ms / 1000), h = Math.floor(t / 3600)
  return h ? `${h}:${pad2(Math.floor((t % 3600) / 60))}:${pad2(t % 60)}` : `${Math.floor(t / 60)}:${pad2(t % 60)}`
}

/* ───────────────────────── batteries ───────────────────────── */

let glassesBattery: number | undefined
let glassesCharging = false
let glassesWearing: boolean | undefined
// Status for another serial number does not identify its model.
let deviceLink = ''
let accessory: { battery?: number; charging?: boolean } | null = null
let phoneBattery: number | undefined
let phoneBatteryNote = 'Checking…'
function clearCompanionBattery() {}

/** The phone's battery is not part of the Even SDK, so this relies on the WebView's Battery Status API (Chromium/Android). */
async function initPhoneBattery() {
  const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; addEventListener: (t: string, f: () => void) => void }> }
  if (!nav.getBattery) { phoneBatteryNote = 'Not available in this WebView.'; return }
  try {
    const b = await nav.getBattery()
    const upd = () => { phoneBattery = Math.round(b.level * 100); phoneBatteryNote = `Phone battery: ${phoneBattery}%`; render(); renderPhone() }
    b.addEventListener('levelchange', upd)
    upd()
  } catch { phoneBatteryNote = 'Battery API blocked.' }
}

/* ───────────────────────── view state ───────────────────────── */

let tab = 0
const cursor = TABS.map(() => 0) // per-tab selection (DATA uses dcur instead)
let statusTitle: Status = 'STATUS'

// boot sequence: plays once at launch while input is ignored
let booting = true
let bootStep = 0
const BOOT_N = 10
const BOOT_LINES = [`STORAGE   ${storage}`, `QUESTS    ${activeQuests().length} OPEN`, `HABITS    ${S.perks.length}`, `LEVEL     ${level()}`]
let bootSkip = false // any input during boot skips the animation
let bootPic = true   // false if the glasses refuse the boot pictures: text-only boot
let hidden = false // HUD hidden: glasses show only the optional corner readout
let lastInput = ''

// DATA tab: five sub-sections, plus a task view for one open quest
let dataSec = 0
const dcur = [0, 0, 0]
let qOpen: number | null = null
let tcur = 0

// DATA > CAL
let calDay = dayStart(Date.now())
let calEdit = false
let calStep: 1 | 7 | 30 = 1
let calCur = 0
let calView: 'main' | 'agenda' = 'main'
let agCur = 0

let invSec = 0
const icur = [0, 0, 0]
let apPage = 0 // APPAREL page: 0 now, 1 forecast, 2 what to wear
type Holo = 'shop' | 'menu' | 'clock' | 'utils' | 'camera'
let holo: Holo = 'menu'
let openList: number | null = null
const hcur = { lists: 0, items: 0, clock: 0, notes: 0, utils: 0, camera: 0 }

type CD = { state: 'idle' | 'run' | 'pause' | 'done'; end: number; left: number }
const cdTimer = S.timer
const cdFocus = S.focus
const cdShown = (cd: CD, min: number) =>
  cd.state === 'run' ? cd.end - Date.now() : cd.state === 'pause' ? cd.left : min * 60000
function cdGo(cd: CD, min: number) {
  if (cd.state === 'idle') { cd.end = Date.now() + min * 60000; cd.state = 'run' }
  else if (cd.state === 'run') { cd.left = cd.end - Date.now(); cd.state = 'pause' }
  else if (cd.state === 'pause') { cd.end = Date.now() + cd.left; cd.state = 'run' }
  else cd.state = 'idle'
}
type Mode = 'timer' | 'stopwatch' | 'focus'
const MODES: Mode[] = ['timer', 'stopwatch', 'focus']
const MODE_LABEL: Record<Mode, string> = { timer: 'TIMER', stopwatch: 'STOPWATCH', focus: 'FOCUS' }
let timeMode: Mode = 'timer'
let swState: 'idle' | 'run' | 'pause' = 'idle'
let swStart = 0
let swElapsed = 0
let swLaps: number[] = []
const swNow = () => (swState === 'run' ? Date.now() - swStart : swElapsed)


const bar = (v: number, max: number, w = 14) => {
  const n = Math.max(0, Math.min(w, Math.round((v / max) * w)))
  return '━'.repeat(n) + '─'.repeat(w - n)
}
const pad2 = (n: number) => String(n).padStart(2, '0')
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`
}
const hms = (ms: number) => {
  const t = Math.floor(ms / 1000), h = Math.floor(t / 3600)
  return h ? `${h}:${pad2(Math.floor((t % 3600) / 60))}:${pad2(t % 60)}` : `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`
}
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)

/* Text is fitted by real pixel width (firmware font metrics) so lines use the whole screen instead of a fixed character count. */
const BODY_PX = 556 // usable width inside the body container (576 minus border and padding, with a little safety)
const CUR_W = getTextWidth('▶ ') // room reserved for the list cursor
const wPx = (t: string) => getTextWidth(t)
function fitPx(t: string, px: number): string {
  if (px <= 0) return ''
  if (wPx(t) <= px) return t
  let lo = 0, hi = t.length
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (wPx(t.slice(0, mid).trimEnd() + '…') <= px) lo = mid; else hi = mid - 1 }
  return t.slice(0, lo).trimEnd() + '…'
}
/** left + text (shortened only if it must be) + right, all within px. */
const fit = (left: string, text: string, right = '', px = BODY_PX) => left + fitPx(text, px - wPx(left) - wPx(right)) + right
function wrapPx(t: string, px: number, maxLines: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const word of t.split(/\s+/).filter(Boolean)) {
    let wd = word
    while (wPx(wd) > px) { // a single word wider than a whole line
      if (cur) { lines.push(cur); cur = '' }
      let k = wd.length
      while (k > 1 && wPx(wd.slice(0, k)) > px) k--
      lines.push(wd.slice(0, k)); wd = wd.slice(k)
    }
    if (!cur) cur = wd
    else if (wPx(`${cur} ${wd}`) <= px) cur += ` ${wd}`
    else { lines.push(cur); cur = wd }
  }
  if (cur) lines.push(cur)
  if (lines.length <= maxLines) return lines
  const keep = lines.slice(0, maxLines - 1)
  keep.push(fitPx(lines.slice(maxLines - 1).join(' '), px)) // the last allowed line carries the rest, ending in an ellipsis
  return keep
}

function listWindow(total: number, sel: number, rows = ROWS) {
  const start = Math.max(0, Math.min(sel - Math.floor(rows / 2), total - rows))
  return { start, end: Math.min(total, start + rows) }
}

/* ───────────────────────── screens ───────────────────────── */

function bootText(): string {
  // start the text just right of the picture: picture edge + 8 px gap - the body's own border + padding (5 px), in real space widths
  const pad = bootPic ? ' '.repeat(Math.ceil((IMG_BOX.boot.x + IMG_BOX.boot.w + 8 - 5) / SPACE_W)) : ''
  const shown = Math.min(BOOT_LINES.length, Math.floor(bootStep / 2))
  const lines = [`PIP-BOY TASK.IO  v${version}`, ...BOOT_LINES.slice(0, shown)]
  while (lines.length < 5) lines.push(' ')
  lines.push(bootStep >= BOOT_N ? '■ SYSTEM READY' : `${bar(bootStep, BOOT_N, 14)} ${Math.round((100 * bootStep) / BOOT_N)}%`)
  return lines.map(l => (l.trim() ? pad + l : l)).join('\n')
}

function bodyText(): string {
  if (booting) return bootText()
  return screenText().split('\n').map(line => fitPx(line, BODY_PX)).join('\n')
}

function screenText(): string {
  switch (tab) {
    case T.MSG: return mailText()
    case T.STAT: return statText()
    case T.DATA: return dataText()
    case T.INV: return invText()
    case T.MAP: return mapText()
    case T.SYSTEM: return ['SYSTEM  v' + version, ...plainRows(systemOptions(), cursor[T.SYSTEM], ROWS)].join('\n')
    default: return radioText()
  }
}

function systemOptions() {
  return [
    `COMPASS ${S.compass ? 'ON' : 'OFF'} GPS ${gpsStatus()}${magnetic() != null ? ' · MAG' : S.compass && gpsStatus() === 'FIX' ? currentCourse() == null ? ' · MOVE' : ' · ' + compass(currentCourse()!) : ''}`,
    `OVERLAY ${S.overlay ? 'ON' : 'OFF'}`,
    `RADIO ${S.radio ? wsState.toUpperCase() : 'OFF'}`,
    !S.voice.cloud ? 'VOICE OFFLINE · PHONE' : `VOICE ${S.voice.source.toUpperCase()}  ${speechKey() ? S.voice.preset.toUpperCase() : 'NO KEY'}`,
    `STORAGE ${storage}`,
    'POWER · ' + S.power,
  ]
}

function characterPages() {
  const p = S.progress, today = p.days[dayKey()] ?? emptyMetrics(), week = recent(p)
  const focus = payout(S, 'focus', 15)
  const ready = S.perks.filter(h => !perkDoneToday(h) && perkStreak(h) >= 2).length
  const effects = catalog.filter(c => perkStatus(S, c) === 'ACTIVE')
  return [
    ['CHARACTER  //  GAME', summary(wallet().condition), `QUEST TODAY  ${today.quests ? 'DONE' : 'OPEN'}`,
      `HABIT TODAY  ${today.habits ? 'DONE' : 'OPEN'}`,
      dailyActive(p) ? 'FOCUS +5 XP UNTIL MIDNIGHT' : 'DO BOTH FOR +5 FOCUS XP',
      wallet().condition.hp ? `BEST STREAK  ${p.bestStreak} DAYS` : 'RECOVER IN DATA > FIELD'],
    [`CHARACTER PERKS   ${points(S)} PT`, ...catalog.map(c => `${c.name}  LV${c.level}  ${perkStatus(S, c)}`), 'CHOOSE ON PHONE'],
    ['MILESTONES', ...milestones(p).map(([name, n, goal]) => `${n >= goal ? '★' : '○'} ${name}  ${n}/${goal}`)],
    ['STATS   TOTAL / LAST 7 DAYS', `XP  ${S.xp} / ${week.xp}`, `EARNED  ${wallet().earned} / ${week.caps}`,
      `QUESTS  ${p.total.quests} / ${week.quests}`, `TASKS  ${p.total.tasks} / ${week.tasks}`, `HABITS  ${p.total.habits} / ${week.habits}`],
    ['ACTIVE EFFECTS',
      ...catalog.map(c => effects.includes(c) ? c.name + '  ' + c.effect : c.name + '  ' + perkStatus(S, c)),
      `FOCUS NOW  ${focus.xp} XP / ${focus.caps} CAPS`,
      `STREAK +2 XP  ${ready} READY TODAY`],
    ['PROGRESS   TOTAL / LAST 7 DAYS', `LEVEL / GAIN  ${level()} / +${recentLevels(S, week)}`,
      `UNLOCKS  ${p.total.unlocks} / ${week.unlocks}`, `FOCUS  ${p.total.focus} / ${week.focus}`,
      `MARKERS  ${p.total.markers} / ${week.markers}`],
    ['S.P.E.C.I.A.L.   EDIT ON PHONE',
      ...[0,2,4,6].map(i => SPECIAL.slice(i,i+2).map((name,j) =>
        name + ' ' + (S.special[i+j] + bonus(wallet(),name))).join('     '))],
  ]
}
let characterPage = 0
function statText(): string {
  if (characterPage) return characterPages()[characterPage - 1].join('\n')
  const openQ = activeQuests().length
  const pd = S.perks.filter(perkDoneToday).length
  const dueN = S.quests.filter(isDue).length
  const carry = gearTotals().packedOz
  const game = S.economy!.condition
  return [
    statPair(statusTitle, `LVL  ${level()}`),
    statPair(statusTitle !== 'CHARACTER STATUS' ? 'PHONE ' + (phoneBattery == null ? '--' : phoneBattery + '%') : `HP   ${game.hp}/${ceiling(game)}`, `XP  ${S.xp % 100}/100`),
    statPair(statusTitle !== 'CHARACTER STATUS' ? 'G2 ' + (glassesBattery == null ? '--' : glassesBattery + '%') : `RAD  ${game.rad}/${rules.rad}`, `CAPS  ${S.caps}`),
    statPair(`QUESTS  ${openQ}`, `DAILY  ${pd}/${S.perks.length}`),
    game.injury ? statPair('INJURY',game.injury.toUpperCase()) : statPair(dueN ? `! ${dueN} DUE` : 'CARRY', fmtWt(carry)),
    statPair('▶ TOGGLE', '▼ CONDITION'),
  ].join('\n')
}

const sectionStrip = () => SECTIONS.map(s => s === 'OBJECTIVES' ? 'OBJ' : s).map((s, i) => (i === dataSec ? `[${s}]` : s)).join('  ')
const nextSectionLabel = () => `NEXT SECTION: ${SECTIONS[(dataSec + 1) % SECTIONS.length]}`

function timeItems(first = nextSectionLabel()): string[] {
  const nextMode = MODE_LABEL[MODES[(MODES.indexOf(timeMode) + 1) % MODES.length]]
  const head = [first, `MODE: ${MODE_LABEL[timeMode]}  ▶ ${nextMode}`]
  if (timeMode === 'stopwatch') {
    const go = swState === 'idle' ? 'START' : swState === 'run' ? 'PAUSE' : 'RESUME'
    return [...head, go, 'RESET', 'LAP']
  }
  const cd = timeMode === 'timer' ? cdTimer : cdFocus
  const go = cd.state === 'idle' ? 'START' : cd.state === 'run' ? 'PAUSE' : cd.state === 'pause' ? 'RESUME' : 'DISMISS'
  return [...head, go, 'RESET', '+5 MIN', '-5 MIN']
}

function dataCount(): number {
  if (dataSec === 0) return qOpen !== null ? (S.quests.find(q => q.id === qOpen)?.tasks.length ?? 0) + 1 : 1 + activeQuests().length
  if (dataSec === 1) return 1 + S.perks.length
  return timeItems().length
}

function dataText(): string {
  if (dataSec === 0) {
    if (qOpen !== null) {
      const q = S.quests.find(x => x.id === qOpen)
      if (q) {
        const pct = questPct(q)
        const head = fit(q.main ? '★ ' : '', q.title, ` ${bar(pct, 100, 8)} ${pct}%`)
        const items = [...q.tasks.map(t => fit(`${t.done ? '■' : '□'} `, t.text, '', BODY_PX - CUR_W)), '◀ BACK']
        const { start, end } = listWindow(items.length, tcur)
        return [head, ...items.slice(start, end).map((it, i) => `${start + i === tcur ? '▶' : ' '} ${it}`)].join('\n')
      }
    }
    const act = activeQuests()
    const strip = `${sectionStrip()}   ${act.length} OPEN`
    const items = [nextSectionLabel(), ...act.map(q => {
      const extra = (q.due ? ` ${fmtDue(q.due)}` : '') + (q.tasks.length ? ` ${questPct(q)}%` : '')
      return fit(`${q.done ? '■' : '□'} ${q.main ? '★ ' : ''}${isDue(q) ? '! ' : ''}`, q.title, extra, BODY_PX - CUR_W)
    })]
    const { start, end } = listWindow(items.length, dcur[0])
    const rows = items.slice(start, end).map((it, i) => `${start + i === dcur[0] ? '▶' : ' '} ${it}`)
    if (!act.length) rows.push('  NO OPEN QUESTS.')
    return [strip, ...rows].join('\n')
  }
  if (dataSec === 1) {
    const pd = S.perks.filter(perkDoneToday).length
    const strip = `${sectionStrip()}   ${pd}/${S.perks.length}`
    const items = [nextSectionLabel(), ...S.perks.map(p => fit(`${perkDoneToday(p) ? '■' : '□'} `, p.name, `  ${perkStreak(p)}d`, BODY_PX - CUR_W))]
    const { start, end } = listWindow(items.length, dcur[1])
    const rows = items.slice(start, end).map((it, i) => `${start + i === dcur[1] ? '▶' : ' '} ${it}`)
    if (!S.perks.length) rows.push('  NO OBJECTIVES. ADD ON PHONE.')
    return [strip, ...rows].join('\n')
  }
  return dataSec === 2 ? calText() : recordText()
}

const CAL_ITEMS = ['CHANGE DATE', 'TODAY', 'AGENDA']
const stepLabel = () => (calStep === 30 ? 'MONTH' : calStep === 7 ? 'WEEK' : 'DAY')

function calText(): string {
  const evs = eventsOnDay(calDay)
  const d = new Date(calDay)
  const dateLabel = `${DOW3[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
  if (calView === 'agenda') {
    const labels = ['◀ BACK', ...evs.map(occLabel)]
    const c = Math.min(agCur, labels.length - 1)
    return [`AGENDA  ${dateLabel}`, ...(evs.length ? expandList(labels, c, ROWS) : ['▶ ◀ BACK', ' ', 'NO EVENTS THIS DAY.'])].join('\n')
  }
  // week strip, Sunday first; a ● marks days that have something on them
  const sun = addDays(calDay, -d.getDay())
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = addDays(sun, i)
    const tok = `${'SMTWTFS'[i]}${new Date(t).getDate()}${eventsOnDay(t).length ? '●' : ''}`
    return t === calDay ? `[${tok}]` : tok
  }).join(' ')
  const head = calEdit ? `◀ ${dateLabel} ▶   ±${stepLabel()}` : `${dateLabel}   ${evs.length} EVENT${evs.length === 1 ? '' : 'S'}`
  const lines = evs.length ? evs.slice(0, 2).map(e => fitPx(occLabel(e), BODY_PX)) : ['NO EVENTS']
  while (lines.length < 2) lines.push(' ')
  if (evs.length > 2) lines[1] = fit('', occLabel(evs[1]), `  +${evs.length - 2} MORE`)
  const items = [nextSectionLabel(), ...CAL_ITEMS]
  const ctl = calEdit ? '▲ EARLIER   ▼ LATER   ● NEXT STEP' : `${items[calCur]}`
  return [sectionStrip(), week, head, ...lines, `▶ ${ctl}`].join('\n')
}
/** Timer / stopwatch / focus screen, shared by the DATA tab and the INV clock holotape (same state, same controls). */
function timeScreen(strip: string, first: string, cur: number): string {
  let big: string, sub: string
  if (timeMode === 'stopwatch') {
    big = hms(swNow())
    sub = swLaps.length ? `LAP ${swLaps.length}   ${hms(swLaps[swLaps.length - 1])}` : 'NO LAPS'
  } else {
    const focus = timeMode === 'focus'
    const cd = focus ? cdFocus : cdTimer
    const min = focus ? S.focusMin : S.timerMin
    const shown = cdShown(cd, min)
    big = mmss(shown)
    sub = cd.state === 'done' ? (focus ? '■ TIME UP  +15 CAPS' : '■ TIME UP')
      : cd.state === 'idle' ? `${focus ? 'V.A.T.S. FOCUS' : 'SET'}: ${min} MIN`
      : bar(shown, min * 60000, 18)
  }
  const items = timeItems(first)
  const { start, end } = listWindow(items.length, cur, 3)
  const rows = items.slice(start, end).map((it, i) => `${start + i === cur ? '▶' : ' '} ${it}`)
  return [strip, `        ${big}`, sub, ...rows].join('\n')
}

function timePress(c: number) {
  if (c === 1) { timeMode = MODES[(MODES.indexOf(timeMode) + 1) % MODES.length]; return }
  if (timeMode === 'stopwatch') {
    if (c === 2) {
      if (swState === 'idle') { swStart = Date.now(); swState = 'run' }
      else if (swState === 'run') { swElapsed = Date.now() - swStart; swState = 'pause' }
      else { swStart = Date.now() - swElapsed; swState = 'run' }
    } else if (c === 3) { swState = 'idle'; swElapsed = 0; swLaps = [] }
    else if (c === 4 && swState !== 'idle') swLaps = [...swLaps.slice(-19), swNow()]
    return
  }
  const focus = timeMode === 'focus'
  const cd = focus ? cdFocus : cdTimer
  const key = focus ? 'focusMin' : 'timerMin'
  if (c === 2) { cdGo(cd, S[key]); void save() }
  else if (c === 3) { cd.state = 'idle'; void save() }
  else if (c === 4 && cd.state === 'idle') { S[key] = Math.min(180, S[key] + 5); save() }
  else if (c === 5 && cd.state === 'idle') { S[key] = Math.max(5, S[key] - 5); save() }
}

const LINE_CHARS = 40 // rough number of characters that fit on one body line; raise or lower to taste

function wrapText(t: string, w: number, maxLines: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const word of t.split(/\s+/).filter(Boolean)) {
    let wd = word
    while (wd.length > w) { // hard-split a word that is longer than a whole line
      if (cur) { lines.push(cur); cur = '' }
      lines.push(wd.slice(0, w)); wd = wd.slice(w)
    }
    if (!cur) cur = wd
    else if (cur.length + 1 + wd.length <= w) cur += ' ' + wd
    else { lines.push(cur); cur = wd }
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    const k = lines.slice(0, maxLines)
    const l = k[maxLines - 1]
    k[maxLines - 1] = (l.length >= w ? l.slice(0, w - 1) : l) + '…'
    return k
  }
  return lines
}

/** Selected entry shows in full (wrapped over up to 3 lines); the rest are single lines using the whole width. */
function expandList(labels: string[], c: number, budget: number): string[] {
  const sel = wrapPx(labels[c], BODY_PX - CUR_W, 3)
  const rem = budget - sel.length
  let before = Math.min(Math.floor(rem / 2), c)
  let after = Math.min(rem - Math.floor(rem / 2), labels.length - 1 - c)
  const spare = rem - before - after // hand unused slots to whichever side still has entries
  if (spare > 0) {
    const a = Math.min(spare, labels.length - 1 - c - after)
    after += a; before += Math.min(spare - a, c - before)
  }
  const out: string[] = []
  for (let i = c - before; i < c; i++) out.push('  ' + fitPx(labels[i], BODY_PX - CUR_W))
  sel.forEach((l, i) => out.push(i === 0 ? `▶ ${l}` : `    ${l}`))
  for (let i = c + 1; i <= c + after; i++) out.push('  ' + fitPx(labels[i], BODY_PX - CUR_W))
  return out
}

/** Plain scrolling list with a ▶ cursor. */
function plainRows(labels: string[], c: number, rows: number): string[] {
  const { start, end } = listWindow(labels.length, c, rows)
  return labels.slice(start, end).map((l, i) => `${start + i === c ? '▶' : ' '} ${l}`)
}

const invStrip = () => INV_SECTIONS.map(x => x === 'UTILITIES' ? 'UTIL' : x).map((x, i) => (i === invSec ? `[${x}]` : x)).join(' ')
const nextInvLabel = () => `NEXT SECTION: ${INV_SECTIONS[(invSec + 1) % INV_SECTIONS.length]}`

function invText(): string {
  switch (invSec) {
    case 0: return gearText()
    case 1: return apparelText()
    case 2: return aidText()
    default: return holoText()
  }
}

function gearText(): string {
  const t = gearTotals()
  const stat = `CARRY ${fmtWt(t.packedOz)}  PACKED ${t.nPacked}/${t.n}  ALL ${fmtWt(t.totalOz)}`
  const rows = plainRows(['UNPACK ALL', nextInvLabel(), ...S.gear.map(g => fit(`${g.packed ? '■' : '□'} `, g.name, ` ${fmtWt(g.oz)}`, BODY_PX - CUR_W))], icur[0], 4)
  if (!S.gear.length) rows.push('  ADD GEAR ON YOUR PHONE')
  return [invStrip(), stat, ...rows].join('\n')
}

const AP_PX = 260

/** The glasses have a single font (no bold), so headers are CAPITALS and their values are lowercase / numbers. */
function apparelText(): string {
  const foot = `▶ NEXT: ${INV_SECTIONS[(invSec + 1) % INV_SECTIONS.length]}  ▲▼ ${apPage + 1}/3`
  if (wxState === 'nolocation') return [invStrip(), 'no location fix.', 'allow location for the app,', 'then come back to this page.', ' ', foot].join('\n')
  if (!weather) {
    const msg = wxState === 'error' ? 'weather fetch failed. retrying.' : 'fetching weather…'
    return [invStrip(), msg, ' ', ' ', ' ', foot].join('\n')
  }
  const w = weather
  let lines: string[]
  if (apPage === 0) {
    lines = [wxText(w.code) + '  ' + Math.round(w.temp) + '°F',
      'FEELS ' + Math.round(w.feels) + '°  RH ' + Math.round(w.humidity) + '%',
      'WIND ' + Math.round(w.wind) + ' MPH',
      '↑ ' + w.sunrise + '   ↓ ' + w.sunset]
  } else if (apPage === 1) {
    lines = w.days.slice(0,4).map((d,i) =>
      (i ? d.label.slice(0,3) : 'DAY') + '  ' + Math.round(d.lo) + '–' + Math.round(d.hi) + '°  ' + d.pop + '%')
  } else {
    lines = wrapPx(outfit(w).text, AP_PX, 4)
  }
  lines = lines.map(line => fitPx(line, AP_PX))
  while (lines.length < 4) lines.push(' ')
  const label = ['CONDITIONS', 'LOW / HIGH     NEXT 6 HOURS', 'FIELD OUTFIT'][apPage]
  return ['APPAREL  //  ' + label, ...lines.slice(0, 4), foot].join('\n')
}

function aidText(): string {
  const active = wallet().effects.filter(b => b.start <= Date.now() && b.end > Date.now())
  const game = fit('GAME ', summary(wallet().condition), ' · ' + active.length + ' BOOSTS', BODY_PX)
  const items = [nextInvLabel(), ...S.aid.map(a => fit('', a.name, `  ${aidCount(a)}/${a.target}  ${bar(aidCount(a), a.target, 6)}`, BODY_PX - CUR_W))]
  return [invStrip(), game, ...plainRows(items, icur[2], 4)].join('\n')
}

function holoText(): string {
  if(holo==='shop') return shopText()
  if (holo === 'clock') return timeScreen('UTIL · CLOCK', '◀ BACK', hcur.clock)
  if (holo === 'camera') {
    const rows = plainRows(['◀ BACK', 'TAKE PHOTO', 'START VIDEO', 'STOP VIDEO', 'FLIP CAMERA'], hcur.camera, 5)
    return ['ROB-CO  //  CAMERA', ...rows].join('\n')
  }
  if (holo === 'utils') {
    const flash = torchBusy ? 'FLASHLIGHT  …' : `FLASHLIGHT  ${torch ? '■ ON' : '□ OFF'}`
    const rows = plainRows([nextInvLabel(), flash, 'CLOCK', 'FIND PHONE', 'OPEN CAMERA'], hcur.utils, 5)
    const msg = hcur.utils >= 4 ? ['KEEP VIEWFINDER OPEN'] : hcur.utils === 3 ? [S.helperKey ? 'PRESS TO SOUND ALARM' : 'PAIR ROB-CO LINK ON PHONE'] : hcur.utils === 2 ? ['TIMER · STOPWATCH · FOCUS'] : torchMsg ? wrapPx(torchMsg, BODY_PX, 2) : torch ? ['PHONE LIGHT IS ON. PRESS TO TURN OFF.'] : ['PRESS TO TURN ON YOUR PHONE LIGHT.']
    return [invStrip(), ...rows, ...msg].join('\n')
  }
  return libraryText()
}

function recordText(): string {
  if (dataSec === 3 && openList === null) {
    const labels = [nextSectionLabel(), ...S.lists.map(l => fit('', l.name, `  ${listLeft(l)}/${l.items.length} LEFT`, BODY_PX - CUR_W))]
    return ['DATA / LISTS · EDIT ON PHONE', ...plainRows(labels, hcur.lists, ROWS)].join('\n')
  }
  if (dataSec === 3) {
    const l = S.lists.find(x => x.id === openList)
    if (!l) return 'LIST NOT FOUND'
    const b = l.items.filter(i => i.state === 'bought').length
    const m = l.items.filter(i => i.state === 'missing').length
    const sym = { open: '□', bought: '■', missing: 'X' } as const
    const labels = ['◀ BACK', ...l.items.map(i => fit(`${sym[i.state]} `, i.text, '', BODY_PX - CUR_W))]
    const rows = plainRows(labels, hcur.items, ROWS)
    if (!l.items.length) rows.push('  ADD ITEMS ON YOUR PHONE')
    return [fit('', l.name, `  ${b} BOUGHT  ${m} MISSING  ${listLeft(l)} LEFT`), ...rows].join('\n')
  }
  // notes
  const notes = notesSorted()
  const labels = [nextSectionLabel(), ...notes.map(n => `${n.done ? '■' : '□'} ${n.text}`)]
  const c = Math.min(hcur.notes, labels.length - 1)
  const head = `DATA / NOTES · EDIT ON PHONE ${notes.length ? `${Math.min(c, notes.length)}/${notes.length}` : ''}`
  if (!notes.length) return [head, '▶ ' + nextSectionLabel(), ' ', 'NO NOTES YET.', 'ADD NOTES ON YOUR PHONE.'].join('\n')
  return [head, ...expandList(labels, c, ROWS)].join('\n')
}

let navChoice = 0
let mapPage: 'controls' | 'menu' | 'navigator' | 'markers' | 'favorites' | 'recentPlaces' = 'menu'
let placeCursor = 0
const selectedProvider = () => preference(S.mapProvider, !!(keyFor("maps") || S.lockedKeys?.maps))
const sourceInfo = () => providers[selectedProvider()]
let boxToken = ''
let atlas: Street[] = []
const nearby = new Nearby()
let imported: Street[] = []
const noRoads: Street[] = []
const autoRoads = () => S.roadSource === 'auto' && S.allowRoads === true
const roadHost = () => endpoints.find(e=>e===S.roadHost) ?? endpoints[0]
const roadLight = () => !!S.roadLight || S.power === 'POWER SAVER'
function refreshRoads() {
  if (!autoRoads() || layer()==='off') { nearby.stop(); return }
  const active = power().viewing && !S.turnsOnly && !stopped &&
    (localMap() || (linked() && !hidden && tab===T.MAP && mapPage==='navigator'))
  // Only a manually supplied origin can drive a standalone browser preview.
  const center = inEven ? fix && fresh() ? origin(fix) : undefined : localMap() ? previewOrigin : undefined
  if (!active || !center || !navigator.onLine || Math.abs(center.lat)>85) {
    nearby.stop()
    roadStatus(!active?'PAUSED':!center?'WAITING FOR GPS':Math.abs(center.lat)>85?'OUTSIDE COVERAGE':'OFFLINE')
    return
  }
  const area = {center, mode:travelMode, wide:mapScale>1, light:roadLight(), endpoint:roadHost()}
  const ticket = nearby.begin(area,Date.now())
  applyNearby()
  roadStatus('')
  if (ticket) void fetchRoads(nearby,area,ticket).then(valid=>{
    if (!valid) return
    applyNearby()
    roadStatus()
    renderMapPanel()
    void render()
  })
}
function applyNearby() {
  const roads=nearby.roads ?? noRoads
  if (atlas!==roads) setAtlas(roads)
}
let lastRoadState=''
function roadStatus(state=lastRoadState) {
  lastRoadState=state
  const text = S.roadSource==='off' ? 'ROADS OFF' : S.roadSource==='file' ?
    imported.length ? 'OFFLINE FILE' : 'IMPORT ROADS' :
    !S.allowRoads ? 'ENABLE IN SYSTEM → MAPS' : state ?
      state+(nearby.roads?' · CACHED':'') : nearby.describe(Date.now())
  say('cacheState',text)
  say('nearbyState',layer()==='off'?'':'OSM · '+text)
  return text
}

let mapScale = 1
let fromList: ReturnType<typeof destination> | undefined
let previewOrigin: Point | undefined
let pendingPreview = false
let routeRequest: AbortController | undefined
let rerouteAt = 0
let lostSince = 0
const localMap = () => selectedProvider() === 'osm'
const providerKey = () => (selectedProvider() === 'google' ? keyFor("maps") : boxToken)
function setupIssue() {
  switch (selectedProvider()) {
    case 'mapbox':
      return boxToken ? '' : 'Mapbox · enter or unlock a token in SYSTEM → API MANAGER.'
    case 'google':
      return keyFor("maps") ? '' : 'Google Maps · add a key in SYSTEM → API MANAGER.'
    case 'osm':
      return ''
    default:
      return sourceInfo().detail
  }
}
function choosePlace(value: string | Waypoint, source: Source) {
  if (liveRoute()) return 'STOP GUIDANCE BEFORE CHANGING DESTINATION'
  try {
    const place = destination(source, value)
    openPhone('MAP', 'NAVIGATOR')
    prepareRoute(place.target)
    fromList = place
    $('chosen').dataset.place = place.id
    say('chosen', place.label)
    $('returnPlace').hidden = false
    say(
      'returnPlace',
      'BACK · ' + (source === 'markers' ? 'MARKERS' : source === 'favorites' ? 'FAVORITES' : 'RECENT'),
    )
    void requestRoute(place.target, travelMode, true)
    return 'PREVIEW · ' + place.label
  } catch {
    return 'CHECK DESTINATION · EDIT ON PHONE'
  }
}
function returnToList() {
  if (!fromList) {
    mapPage = 'controls'
    voiceSay('NO ORIGIN LIST')
    return
  }
  pendingPreview = false
  mapPage = fromList.source
  openPhone('MAP', mapPage === 'markers' ? 'MARKERS' : 'NAVIGATOR')
  const list = mapPage === 'markers' ? 'wpList' : mapPage
  $(list).scrollIntoView({ block: 'center' })
  void render()
}
function resetPlace() {
  fromList = undefined
  $('returnPlace').hidden = true
  delete $('chosen').dataset.place
  say('chosen', '')
}
let atlasVersion = 0

let mapChoice = 0
let route: Route | undefined
let progress: ReturnType<typeof locate>
let routeVersion = 0
let lastMapSend = 0
let imageBusy = false
let phoneFrame = ''
let lastPhoneDraw = 0
let stopped = false
let navigating = false
let arrived = false
let radioIndex = 0
let panelOpen = false
let playerErrorUntil = 0
const liveRoute = () => !!route && navigating && !stopped && !arrived

function mapPlayer() {
  const connected = S.radio && wsState === 'open'
  const available = connected && !!media && !!(media.sourceApp || (media.title && media.title !== 'No Track'))
  const actions = navigationActions(available,media?.volume != null)
  if (radioIndex >= actions.length) radioIndex = 0
  const text = !connected ? 'RADIO DISCONNECTED' : !available ? 'NO ACTIVE PLAYER' :
    Date.now() < playerErrorUntil ? 'CHECK PLAYER OR CONTROL' :
    [media!.isPlaying ? 'ON AIR' : 'PAUSED', media!.title || media!.sourceApp, media!.artist].filter(Boolean).join(' · ')
  return {actions,text:text.replace(/\s+/g,' ')}
}
function openPanel(open: boolean) {
  panelOpen = open && liveRoute()
  radioIndex = playerErrorUntil = 0
  renderRouteRadio()
  void render()
}
function routeCommand(command: string) {
  if (!panelOpen || !liveRoute() || !mapPlayer().actions.some(a=>a[1]===command)) return
  if (!command) return openPanel(false)
  try { if (sendCmd(command)) return } catch { /* connection closed during dispatch */ }
  playerErrorUntil = Date.now()+4000
  renderRouteRadio()
  void render()
}
function renderRouteRadio() {
  const live = liveRoute()
  if (!live && $('routeRadio').hidden && !panelOpen) return
  $('routeRadio').hidden = !live
  if (!live) panelOpen = false
  const button = $('routePlayer')
  button.setAttribute('aria-expanded',String(panelOpen))
  say('routePlayer',panelOpen ? 'CLOSE RADIO' : 'RADIO')
  const {actions,text} = mapPlayer()
  say('routeTrack',panelOpen ? text : '')
  for (const [i,el] of Array.from($('routeActions').children).entries())
    (el as HTMLElement).hidden = !panelOpen || i+1 >= actions.length
}
function playerLine() {
  const {actions,text} = mapPlayer()
  return fitPx('RADIO  ['+actions[radioIndex][0]+']  '+text, BODY_PX)
}
let activePlace = ''
let previousProgress: number | undefined
let weakFix = false
const tilted = () => S.view === '3d'
const fresh = () => !!fix && !weakFix && Date.now() - fixTime <= 15000
// Only the local provider owns a G2 street layer. Never start a parallel router.
let plotRejected = false
const layer = () => atlasMode(selectedProvider(),!!S.boxAtlas)
const plotRoute = () => streetRoute(localMap() ? route : undefined)
const hasPlot = () => layer() !== 'off' && !S.turnsOnly && fresh() && mapPage === 'navigator' &&
  (!!plotRoute() || atlas.length > 0) && !stopped
const direction = () => (fresh() ? currentCourse() : null)
const radius = () => (travelMode === 'walking' ? 140 : 420) * (progress && progress.turn < 75 ? .55 : 1)
const origin = (pos: AppLocation) => ({ lat: pos.latitude, lng: pos.longitude })
function frameKey(pos: AppLocation) {
  const angle = direction()
  const grid = travelMode === 'walking' ? 3 : 8
  return [
    Math.round((pos.latitude * 111320) / grid),
    Math.round((pos.longitude * 111320 * Math.cos(rad(pos.latitude))) / grid),
    angle == null ? '-' : Math.round(angle / 8),
    S.view,
    routeVersion,atlasVersion,radius(),plotRadius(),mapScale,progress?.arrived,
    route ? (navigating?'active':'preview') : 'markers',
    progress?.index,
    S.trackedId,
    S.waypoints.map((w) => w.id),
  ].join(':')
}
function updateMatch() {
  if (!route || !fix || !fresh() || !navigating) {
    progress = undefined
    return
  }
  progress = locate(route, origin(fix), fix.accuracy ?? 25, previousProgress)
  if (progress?.arrived) { arrived = true; panelOpen = false }
  if (progress) previousProgress = progress.progress
}
function guide() {
  if (!power().viewing) return ['GUIDANCE ACTIVE · OPEN MAP']
  if (!fresh()) return [weakFix ? 'GPS WEAK · PAUSED' : 'WAITING FOR GPS']
  if (!progress) return ['OFF ROUTE', 'Recalculate on phone']
  if (progress.arrived) return ['ARRIVED', activePlace]
  const eta = Number.isFinite(progress.seconds)
    ? new Date(Date.now() + progress.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '--'
  return [
    fmtDist(progress.turn) + ' · ' + progress.instruction,
    fmtDist(progress.remaining) + ' left · ETA ' + eta,
    activePlace,
  ]
}
const radiusForAtlas = () => (travelMode === 'walking' ? 140 : 420) * mapScale
const plotRadius = () => (travelMode === 'walking' ? 140 : 420) * ((progress?.turn ?? Infinity)<75 ? .55 : 1) * mapScale
function routeStrip(c: CanvasRenderingContext2D, pos: AppLocation) {
  if (layer() === 'streets') {
    schematic(c, undefined, origin(pos), tilted() ? '3d' : '2d', direction(), radiusForAtlas(), undefined, atlas, true,undefined,roadLight())
    return
  }
  schematic(c, plotRoute(), origin(pos), tilted() ? '3d' : '2d', direction(), plotRadius(), progress, atlas,true,localDestination(),roadLight())
}
function clearRoute() {
  nearby.stop()
  routeRequest?.abort()
  routeRequest=undefined
  previewOrigin=undefined
  pendingPreview=false
  lostSince=rerouteAt=0
  setKids('alternatives')
  ++routeVersion
  $('browserRoute').hidden = true
  say('handoff', '')
  road.clear()
  route = undefined
  progress = undefined
  previousProgress = undefined
  activePlace = ''
  navigating = arrived = panelOpen = false
  void syncLocation()
  renderRouteRadio()
  say('routeStatus', '')
  renderMapPanel()
  void render()
}
function showMap() {
  hidden = false
  stopped = false
  setTab(T.MAP)
  mapPage = 'navigator'
  void syncLocation()
  void render()
  renderMapPanel()
}
function activatePlan(plan: Plan, destination: string, preview: boolean, start: Point) {
  route = geometry(plan)
  ++routeVersion
  previewOrigin = preview ? start : undefined
  previousProgress = undefined
  navigating = !preview
  arrived = false
  activePlace = destination
  void syncLocation()
  lostSince = 0
  road.plot(plan, preview)
  if (!preview) road.recenter()
  updateMatch()
  say(
    'routeStatus',
    (preview ? 'PREVIEW' : 'GUIDANCE') + ' · ' + fmtDist(route.length) + ' ' + plan.warnings.join(' '),
  )
  if (navigating) {
    setKids('alternatives')
    if (S.rememberPlaces) {
      S.recentPlaces = remember(S.recentPlaces ?? [], destination)
      void save()
    }
  }
  renderPlaces()
  renderMapPanel()
  void render()
}
async function requestRoute(target: string, travel: TravelMode, previewOnly = false, automatic = false) {
  const value = target.trim()
  const status = (msg: string) => {
    say('routeStatus', msg)
    void render()
  }
  if (!value) return status('Enter a destination first.')
  if (!automatic) showMap()
  if (previewOnly && liveRoute()) return status('Stop navigation before previewing another route.')
  const provider = selectedProvider()
  const issue = setupIssue()
  if (issue) return status(issue)
  let start = fix && fresh() ? origin(fix) : undefined
  try {
    if (provider === 'osm' && !coordinates(value))
      return status('OSRM needs latitude,longitude. Edit the destination or choose a marker.')
    if (!inEven && previewOnly) start = coordinates($<HTMLInputElement>('manualOrigin').value)
  } catch {
    return status('Check latitude and longitude.')
  }
  if (!start) {
    pendingPreview = inEven && previewOnly
    return status(
      inEven
        ? 'Waiting for a fresh GPS fix.'
        : 'Enter a starting coordinate to preview. Guidance requires Even GPS.',
    )
  }
  pendingPreview = false
  if (
    route &&
    activePlace === value &&
    !navigating &&
    !previewOnly &&
    inEven &&
    previewOrigin &&
    distanceM(start.lat, start.lng, previewOrigin.lat, previewOrigin.lng) < 50
  ) {
    routeRequest?.abort()
    activatePlan(route.plan, value, false, start)
    return
  }
  if (!localMap() && !road.ready) {
    const version = ++routeVersion
    road.connect(
      providerKey()!,
      start,
      () => {
        if (version === routeVersion && !stopped && tab === T.MAP && !document.hidden)
          void requestRoute(value, travel, previewOnly, automatic)
      },
      provider === 'mapbox',
    )
    return status('Loading ' + sourceInfo().name + '…')
  }
  routeRequest?.abort()
  const request = (routeRequest = new AbortController())
  const timeout = setTimeout(() => request.abort(), 20000)
  const ticket = ++routeVersion
  status(automatic ? 'REROUTING…' : 'Requesting ' + sourceInfo().name + ' route…')
  setKids('alternatives')
  try {
    const service = router(provider, boxToken, (a, b, m) => road.calculate(a, b, m))
    const plans = await service.routes(start, value, travel, request.signal)
    if (ticket !== routeVersion) return
    if (request.signal.aborted) throw Error('Request timed out')
    if (!previewOnly && (!fresh() || document.hidden || hidden || tab !== T.MAP))
      return status('Paused · check GPS and restart on MAP.')
    const choose = (i: number) => {
      activatePlan(plans[i], value, previewOnly, start!)
      if (previewOnly && plans.length > 1)
        setKids(
          'alternatives',
          ...plans.map((plan, j) => {
            const b = btn(
              'R' +
                (j + 1) +
                ' · ' +
                fmtDist(plan.meters ?? geometry(plan).length) +
                (plan.seconds ? ' / ' + Math.ceil(plan.seconds / 60) + ' MIN' : ''),
              () => choose(j),
            )
            b.setAttribute('aria-pressed', String(i === j))
            return b
          }),
        )
    }
    choose(0)
  } catch (error) {
    if (ticket !== routeVersion) return
    const message = request.signal.aborted
      ? 'Request timed out'
      : error instanceof Error
        ? error.message
        : 'Route unavailable'
    status((route ? 'STALE · previous route retained. ' : '') + message)
  } finally {
    clearTimeout(timeout)
    if (routeRequest === request) routeRequest = undefined
  }
}
function checkReroute() {
  if (!liveRoute() || !fresh() || progress || tab !== T.MAP || hidden || document.hidden) {
    lostSince = 0
    return
  }
  const now = Date.now()
  lostSince ||= now
  if (
    !S.autoReroute ||
    routeRequest ||
    now - lostSince < 8000 ||
    now < rerouteAt ||
    selectedProvider() === 'google'
  )
    return
  rerouteAt = now + 60000
  void requestRoute(activePlace, travelMode, false, true)
}

function mapText(): string {
  const lastHeading = direction()
  const hdg = lastHeading != null ? compass(lastHeading) : '--'
  const spd = mph(fresh() ? fix?.speed : undefined) + ' MPH'
  if (mapPage === 'controls') return ['NAVIGATOR', ...plainRows(navigationMenu(liveRoute()).map(item =>
    item === 'G2 MAP' ? (layer() !== 'off' ? 'G2 MAP · ' + (S.turnsOnly ? 'OFF' : 'ON') : 'G2 MAP · OSM ONLY') : item), navChoice, 5)].join('\n')
  if (mapPage === 'menu') return ['MAP  //  FIELD TERMINAL', ...plainRows(mapMenu, mapChoice, 5)].join('\n')
  if (mapPage === 'favorites' || mapPage === 'recentPlaces') {
    const places = S[mapPage] ?? []
    placeCursor = Math.min(placeCursor,places.length)
    return [mapPage === 'favorites' ? '★ FAVORITES' : 'RECENT DESTINATIONS',
      ...plainRows(['◀ NAVIGATOR', ...places], placeCursor, 4),
      places.length ? 'PRESS TO SET DESTINATION' : 'NO PLACES SAVED'].join('\n')
  }
  if (mapPage === 'navigator') {
    if (selectedProvider() === 'mapbox') {
      const status = stopped ? 'STOPPED' : !fresh() ? 'CHECK GPS' :
        navigating ? 'GUIDANCE ON PHONE' : route ? 'PREVIEW ON PHONE' : 'OPEN MAP ON PHONE'
      return ['MAPBOX  //  PHONE MAP', spd, status, S.boxAtlas ? !atlas.length ? roadStatus() : S.turnsOnly ? 'ATLAS OFF' : 'WAITING FOR GPS' : 'OPT IN TO LOCAL ATLAS',
        'PRESS FOR NAVIGATOR', panelOpen ? playerLine() : ''].join('\n')
    }
    if (route && navigating && (!localMap() || S.turnsOnly || panelOpen)) {
      const [cue,remaining] = guide()
      return [spd + '   '+sourceInfo().credit, ...wrapPx(cue,BODY_PX,2), fitPx(remaining || '', BODY_PX),
        panelOpen && liveRoute() ? playerLine() : fitPx(progress?.then ? 'Then ' + progress.then : '',BODY_PX), panelOpen ? 'SWIPE · PRESS TO SELECT' : 'PRESS FOR NAVIGATOR'].join('\n')
    }
    const turn = selectedProvider()==='google' && !route && !fromList && fieldFresh() && directions
    const status = stopped ? 'STOPPED' : !fresh() ? (weakFix ? 'GPS WEAK' : 'WAITING FOR GPS') : 'NAVIGATOR'
    return [status + '   ' + spd, ...wrapPx(turn || fromList?.label || activePlace || routeInput.value || 'Set destination on phone', BODY_PX, 3),
      fitPx(localMap() && !S.turnsOnly ? roadStatus() : turn || route ? sourceInfo().credit : $('routeStatus').textContent || '',BODY_PX), 'PRESS FOR NAVIGATOR'].join('\n')
  }
  const tracked = S.waypoints.find((w) => w.id === S.trackedId)
  let trackLine = 'PRESS MARKER TO PREVIEW'
  if (tracked) {
    const i = wpInfo(tracked)
    trackLine = fit('TRACK ', tracked.name, ` ${i.arrow} ${i.dist} ${i.dir}`)
  }
  const lines = [
    `MAP  ${fix && staleFix() ? 'STALE FIX · MARK TO REFRESH' : fix ? `${fix.latitude.toFixed(4)}, ${fix.longitude.toFixed(4)}` : gpsError ? 'CHECK LOCATION ACCESS' : 'NO SIGNAL'}`,
    `HDG ${hdg}    SPD ${spd}`,
    trackLine,
  ]
  const { start, end } = listWindow(2 + S.waypoints.length, cursor[T.MAP], 3)
  for (let i = start; i < end; i++) {
    const cur = i === cursor[T.MAP] ? '▶' : ' '
    if (i === 0) lines.push(`${cur} ◀ MAP MENU`)
    else if (i === 1) lines.push(`${cur} + MARK HERE`)
    else {
      const w = S.waypoints[i - 2],
        info = wpInfo(w)
      lines.push(
        `${cur} ${fit(`${w.id === S.trackedId ? '★' : '○'} `, w.name, ` #${w.id}  ${info.dist}`, BODY_PX - CUR_W)}`,
      )
    }
  }
  return lines.join('\n')
}

function radioText(): string {
  if (!S.radio) return 'RADIO OFF\nENABLE IN SYSTEM OR ON PHONE.\nREQUIRES ROB-CO LINK.'
  if (!S.helperKey) return 'PAIR ROB-CO LINK ON PHONE\nINV > UTILS'
  if (wsState !== 'open') {
    return [wsState === 'connecting' ? 'CONNECTING…' : 'OFFLINE', ' ',
      'ROB-CO LINK NOT FOUND.', 'OPEN IT ON THE PHONE, ALLOW', 'NOTIFICATION ACCESS, START THE BRIDGE.', ' '].join('\n')
  }
  const idle = !media || (!media.sourceApp && (!media.title || media.title === 'No Track'))
  const state = idle ? 'IDLE' : media!.isPlaying ? '▶ ON AIR' : 'PAUSED'
  const head = `${state}${media?.sourceApp ? `   ${fitPx(media.sourceApp.toUpperCase(), 280)}` : ''}`
  // every control is visible as a symbol; the selected one is bracketed. Play/pause shows the action a press will perform.
  const sym = (i: number) => (CTRL[i].cmd === 'play_pause' && media?.isPlaying ? 'II' : CTRL[i].label)
  const strip = centerLine(CTRL.map((_, i) => (i === ctrlIdx ? `[${sym(i)}]` : sym(i))).join('  '))
  if (idle) return [head, ' ', 'NOTHING PLAYING.', 'START MUSIC IN YOUR PLAYER APP.', ' ', strip].join('\n')
  const m = media!
  const title = wrapPx(m.title, BODY_PX, 2)
  const pos = mediaPosition()
  const bar16 = m.duration > 0 ? bar(pos, m.duration, 14) : '─'.repeat(14)
  const prog = `${clockMs(pos)} ${bar16} ${m.duration > 0 ? clockMs(m.duration) : 'LIVE'}${m.volume != null ? `   VOL ${m.volume}` : ''}`
  const artist = fitPx(m.artist && m.artist !== 'Unknown Artist' ? m.artist : '', BODY_PX)
  const lines = [head, ...title, artist || ' ', prog, strip]
  return lines.join('\n')
}

// Text containers have no alignment option and the font is proportional, so centring uses estimated glyph widths.
const textW = (t: string) => getTextWidth(t) // exact widths from the firmware font metrics (@evenrealities/pretext)
const SPACE_W = getTextWidth(' ')
const INNER_W = 568 // compass strip width minus border and padding
const centerLine = (t: string) => ' '.repeat(Math.max(0, Math.round((INNER_W - textW(t)) / 2 / SPACE_W))) + t

/** Fallout-style heading tape. The bracketed centre token (exact heading) sits on the strip's centre line. */
function compassText(): string {
  if (!power().viewing) return centerLine(liveRoute() ? 'GUIDANCE ACTIVE · OPEN MAP' : 'COMPASS STANDBY · OPEN MAP')
  if (!S.compass) return centerLine('COMPASS OFF  (ENABLE ON PHONE)')
  if (magnetic() == null && gpsError) return centerLine('CHECK LOCATION ACCESS')
  if (magnetic() == null && fix && staleFix()) return centerLine('WAITING FOR FRESH GPS')
  const lastHeading = currentCourse()
  if (lastHeading == null) return centerLine(locOn ? 'MOVE TO GET A GPS HEADING' : 'WAITING FOR GPS')
  const center = Math.round(lastHeading / 15) * 15
  const tok = (k: number) => {
    const d = (((center + 15 * k) % 360) + 360) % 360
    return d % 45 === 0 ? DIRS[d / 45] : '.'
  }
  const left = [-5, -4, -3, -2, -1].map(tok).join(' ') + ' '
  const right = ' ' + [1, 2, 3, 4, 5].map(tok).join(' ')
  const mid = `[${magnetic() == null ? 'GPS' : 'MAG'} ${compass(lastHeading)} ${String(Math.round(lastHeading) % 360).padStart(3, '0')}]`
  const pad = Math.max(0, Math.round((INNER_W / 2 - textW(left) - textW(mid) / 2) / SPACE_W))
  return ' '.repeat(pad) + left + mid + right
}

const headerText = () => tabStrip(tab)
const cornerText = () => clockStrip(new Date())
let voiceMsg = ''
let voiceUntil = 0
let voiceLog = ''
let voiceState: 'idle' | 'opening' | 'listening' | 'thinking' | 'web' | 'offline' = 'idle'
let voiceBuf: Uint8Array[] = []
const MIN_SPEECH_SECONDS = 0.06
let loudSamples = 0
let recordingRate = 16000
let recordingLimit: number | undefined
let quietLimit: number | undefined

const footerText = () => {
  if (voiceMsg && Date.now() < voiceUntil) return fitPx(voiceMsg, 560)
  const base = tab === T.DATA && dataSec === 2 && calEdit ? `▲▼ DATE ±${stepLabel()}  ● NEXT STEP`
    : tab === T.RADIO ? '▲▼ CONTROL  ● SEND  ◇◇ TAB  HOLD: HIDE'
    : '▲▼ MOVE  ● SELECT  ◇◇ TAB  HOLD: HIDE'
  return fitPx(DEBUG && lastInput ? `${base}  ${lastInput}` : base, 568)
}

/** Corner readout while the HUD is hidden: due reminders and every timer that is running, paused or finished. */
function overlayText(): string {
  if (!S.overlay) return ' '
  const lines: string[] = []
  const due = S.quests.filter(isDue).length
  if (due) lines.push(`! ${due} DUE`)
  const cdLine = (tag: string, cd: CD, min: number) => {
    if (cd.state === 'idle') return
    lines.push(`${tag} ${cd.state === 'done' ? 'DONE' : mmss(cdShown(cd, min))}${cd.state === 'pause' ? ' (P)' : ''}`)
  }
  cdLine('T', cdTimer, S.timerMin)
  if (swState !== 'idle') lines.push(`S ${hms(swNow())}${swState === 'pause' ? ' (P)' : ''}`)
  cdLine('F', cdFocus, S.focusMin)
  return lines.length ? lines.join('\n') : ' '
}

/* ───────────────────────── glasses rendering ───────────────────────── */

const C = { hdr: 1, clk: 2, body: 3, foot: 4, ovl: 5, cmp: 6 } as const
const IMG = { wx: 7, boot: 9, scout: 10 } as const
// Reserve the right column for the active image only.
const IMG_BOX = { wx: { x: 282, y: 70, w: 288, h: 114, name: 'wximg' },
  scout: { x: 216, y: 54, w: 144, h: 144, name: 'scout' },
  boot: { x: 8, y: 40, w: 164, h: 144, name: 'bootimg' } } as const
const NAME = { 1: 'hdr', 2: 'clk', 3: 'body', 4: 'foot', 5: 'ovl', 6: 'cmp' } as const
type CId = 1 | 2 | 3 | 4 | 5 | 6

const mk = (id: CId, x: number, y: number, w: number, h: number, content: string, o: Partial<TextContainerProperty> = {}) =>
  new TextContainerProperty({
    xPosition: x, yPosition: y, width: w, height: h,
    borderWidth: 0, borderColor: 8, borderRadius: 6, paddingLength: 6,
    containerID: id, containerName: NAME[id], content, isEventCapture: 0, ...o,
  })

// 576x288: header strip, body, compass strip, hint line
const hudObjects = () => [
  mk(C.hdr, 0, 0, TAB_WIDTH, 34, headerText(), { borderWidth: 1, paddingLength: 2 }),
  mk(C.clk, CLOCK_X, 0, CLOCK_WIDTH, 34, cornerText(), { borderWidth: 1, paddingLength: 2 }),
  mk(C.body, 0, 36, 576, 182, bodyText(), { borderWidth: 1, borderColor: 12, paddingLength: 4, isEventCapture: 1 }),
  mk(C.cmp, 0, 220, 576, 34, compassText(), { borderWidth: 1, borderColor: 10, paddingLength: 3 }),
  mk(C.foot, 0, 256, 576, 32, footerText(), { textColor: 2, paddingLength: 3 }),
]
// Hidden layout: one small borderless container in the top-right corner. It still captures input so you can bring the HUD back.
const hiddenObjects = () => [
  mk(C.ovl, 416, 0, 160, 104, overlayText(), { paddingLength: 4, isEventCapture: 1 }),
]
// Voice is deliberately last in the context menu for quick access without displacing core tabs.
const MENU_ITEMS = ['STAT', 'INV', 'DATA', 'MAP', 'RADIO', 'SYSTEM', 'MSG', 'VOICE'] as const
const menuObj = () => new MenuContainerProperty({ menuItems: MENU_ITEMS.map((n, i) => new MenuItemProperty({ itemName: n, itemID: i + 1 })) })

const imageObjectsFor = (l: Layout) => (l==='map'?[new ImageContainerProperty({
  xPosition:288,yPosition:144,width:288,height:144,containerID:11,containerName:'navmap'
})]:l === 'scout' ? [scoutImage()] : l === 'boot' ? [bootImage()] : l === 'wx' ? [wxImage()] : [])
const scoutImage = () => {
  const { x, y, w, h, name } = IMG_BOX.scout
  return new ImageContainerProperty({ xPosition: x, yPosition: y, width: w, height: h, containerID: IMG.scout, containerName: name })
}
const wxImage = () => new ImageContainerProperty({ xPosition: IMG_BOX.wx.x, yPosition: IMG_BOX.wx.y, width: IMG_BOX.wx.w, height: IMG_BOX.wx.h, containerID: IMG.wx, containerName: IMG_BOX.wx.name })
const bootImage = () => new ImageContainerProperty({ xPosition: IMG_BOX.boot.x, yPosition: IMG_BOX.boot.y, width: IMG_BOX.boot.w, height: IMG_BOX.boot.h, containerID: IMG.boot, containerName: IMG_BOX.boot.name })

/**
 * Which containers exist right now. A blank image container still hides the text underneath it, so picture containers are
 * only in the layout while they are used: the boot picture during boot, the scout on STAT and weather pictures on INV > APPAREL.
 */
type Layout = 'map' | 'scout' | 'boot' | 'hud' | 'wx' | 'hidden'
const wantLayout = (): Layout =>
  hidden ? 'hidden' : booting && bootPic ? 'boot'
  : !booting && tab===T.MAP && hasPlot() ? 'map'
  : !booting && tab === T.STAT && characterPage === 0 ? 'scout'
  : tab === T.INV && invSec === 1 && weather && wxState !== 'nolocation' ? 'wx' : 'hud'
function navContent(): Record<number, string> {
  const route = plotRoute()
  const p = navigating && route ? progress : undefined
  const time = (ms: number) => new Date(ms).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})
  const duration = p && Number.isFinite(p.seconds) ? Math.ceil(p.seconds / 60) : null
  const cue = layer() === 'streets' ? 'OSM STREETS · SEE PHONE FOR MAPBOX' : p?.instruction || (navigating ? 'Recalculate on phone' : activePlace || $('routeStatus').textContent || 'LOCAL ATLAS')
  const then = p?.then
  return {
    [C.hdr]: fitPx((p?.arrived ? 'ARRIVED' : p ? turnArrow(cue) + '  ' + fmtDist(p.turn) : navigating && route ? 'OFF ROUTE' : route ? 'PREVIEW' : 'FIELD ATLAS') + (tilted() ? '     3D' : '     2D'), 560),
    [C.body]: wrapPx(cue, 560, 2).join('\n'),
    [C.cmp]: plotRejected ? 'MAP SEND FAILED · RETRYING' : panelOpen && liveRoute() ? playerLine() : fitPx(then ? 'Then  ' + then : 'PRESS FOR NAVIGATOR', 560),
    [C.clk]: [mph(fix?.speed) + ' MPH', (route ? fmtDist(p?.remaining ?? route.length) : 'OSM') + (duration == null ? '' : ' · ' + duration + ' MIN'),
      duration == null ? 'ETA --' : 'ETA ' + time(Date.now() + p!.seconds * 1000)].map(x=>fitPx(x,272)).join('\n'),
    [C.foot]: fitPx((tilted() && direction()==null ? 'N UP · ' : '') + roadStatus(),272),
  }
}
function navObjects() {
  const data = navContent()
  return [
    mk(C.hdr,0,0,576,34,data[C.hdr],{paddingLength:2}),
    mk(C.body,0,34,576,68,data[C.body],{paddingLength:2,isEventCapture:1}),
    mk(C.cmp,0,102,576,38,data[C.cmp],{paddingLength:2}),
    mk(C.clk,0,144,284,106,data[C.clk],{paddingLength:2}),
    mk(C.foot,0,250,284,38,data[C.foot],{paddingLength:2}),
  ]
}
const hudContent = (): Record<number, string> => ({
  [C.hdr]: headerText(), [C.clk]: cornerText(), [C.body]: bodyText(), [C.cmp]: compassText(), [C.foot]: footerText(),
})

const created = inEven ? await bridge.createStartUpPageContainer(new CreateStartUpPageContainer({
  containerTotalNum: 6,
  textObject: hudObjects(),
  imageObject: imageObjectsFor('boot'),
  menuObject: menuObj(),
})).catch(() => null) : null
if (inEven && created !== 0) console.error('createStartUpPageContainer failed with code', created)

let last: Record<number, string> = hudContent()
let laidOut: Layout = 'boot'
const requestHud = latestFrame(async () => {
  dirty = false
  if (power().display) await push()
}, () => console.error('HUD update failed'))
let dirty = false

async function push() {
  const want = wantLayout()
  if (want !== laidOut) {
    // layout change = full rebuild (brief flicker); the new containers already carry current content
    const text = want === 'hidden' ? hiddenObjects() : want === 'map' ? navObjects() : hudObjects()
    const imgs = imageObjectsFor(want)
    const ok = await bridge.rebuildPageContainer(new RebuildPageContainer({
      containerTotalNum: text.length + imgs.length, textObject: text, ...(imgs.length ? { imageObject: imgs } : {}),
      ...(want === 'hidden' ? {} : { menuObject: menuObj() }), // no custom menu while hidden, so a hold can never wake the display
    }))
    if (!ok) { console.error('rebuildPageContainer failed for', want); return }
    laidOut = want
    // Cache the snapshot actually sent. Input can change while the bridge is busy.
    last = Object.fromEntries(text.map(t => [t.containerID, t.content ?? '']))
    for (const k of Object.keys(imgSent)) delete imgSent[Number(k)] // rebuilt image containers start empty
    if (want==='map') { lastMapSend=0; plotRejected=false }
    layoutEpoch++
    scheduleImage()
    return
  }
  const next = hidden ? { [C.ovl]: overlayText() } : want === 'map' ? navContent() : hudContent()
  for (const id of changedFields(last,next) as CId[]) {
    if (!power().display) return
    const updated = await bridge.textContainerUpgrade(new TextContainerUpgrade({
      containerID: id, containerName: NAME[id], content: next[id],
    }))
    if (updated) last[id] = next[id]
    if (dirty) return // finish against the newer snapshot
  }
  scheduleImage()
}

/* weather + outfit pictures: drawn on a canvas, sent as PNG bytes (the host converts them to 4-bit grey) */
const imgSent: Record<number, string> = {} // what each image container currently shows ('' = blank)

function fieldPanel(w: Weather) {
  return { temp:w.temp, sky:skyOf(w.code,w.night), hours:w.hours, days:w.days, icons:outfit(w).icons }
}
async function pngBytes(w: number, h: number, draw?: (c: CanvasRenderingContext2D) => void): Promise<Uint8Array> {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const c = cv.getContext('2d')!
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h) // black = transparent on the glasses
  c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 2; c.lineJoin = 'round'; c.lineCap = 'round'
  draw?.(c)
  const blob = await new Promise<Blob>((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/png'))
  return new Uint8Array(await blob.arrayBuffer())
}
/** Image updates must not overlap (SDK rule), so every send goes through one queue. */
let imgChain: Promise<unknown> = Promise.resolve()
function sendImage(id: number, name: string, bytes: Uint8Array): Promise<boolean> {
  const run = async () => {
    if (!power().display) return false
    try {
      const r = await bridge.updateImageRawData(new ImageRawDataUpdate({ containerID: id, containerName: name, imageData: bytes }))
      if (r !== ImageRawDataUpdateResult.success) { console.error('image update failed:', r); return false }
      return true
    } catch (e) { console.error('image update error', e); return false }
  }
  const p = imgChain.then(run, run)
  imgChain = p
  return p
}

// Prepare the small monochrome frame during boot and reuse it on subsequent visits.
let portraitFrame: Promise<Uint8Array> | undefined
let portraitId = ''
function portraitKey() {
  return S.economy!.condition.injury || equipped(S, S.outfit) || 'standard'
}
function preparePortrait() {
  const portrait = document.getElementById('scout') as HTMLImageElement
  const { w, h } = IMG_BOX.scout
  const key = portraitKey()
  if (portraitId !== key) {
    portraitFrame = undefined
    portraitId = key
  }
  return (portraitFrame ??= Promise.all([
    portrait.decode(),
    artwork(equipped(S, S.outfit), S.economy!.condition.injury),
  ])
    .then(([, art]) => pngBytes(w, h, (c) => drawCondition(c, portrait, art)))
    .catch((error) => {
      if (portraitId === key) portraitFrame = undefined
      throw error
    }))
}

if (inEven) void preparePortrait().catch(() => {})

let layoutEpoch = 0
let imageTimer = 0
const requestFrame = latestFrame(syncImages, error => console.error('Image update failed',error))
function scheduleImage() {
  clearTimeout(imageTimer)
  if (laidOut === 'map') void requestFrame()
  else if (laidOut === 'wx' || laidOut === 'scout') {
    // Let quick swipes pass before encoding or transferring a panel.
    imageTimer = window.setTimeout(requestFrame, laidOut === 'wx' ? 110 : 40)
  }
}
let panelReport: Weather | undefined
const panelFrames = new Map<number, Uint8Array>()
async function syncImages() {
  const layout = laidOut, epoch = layoutEpoch
  const current = () => epoch === layoutEpoch && layout === wantLayout() && power().display
  if (!current()) return
  if (laidOut === 'map' && fix) {
    const pos = fix
    const key = frameKey(pos)
    if (imageBusy || document.hidden || !hasPlot() || imgSent[11] === key) return
    const delay = lastMapSend + power().frame - Date.now()
    if (delay>0) {
      imageTimer=window.setTimeout(requestFrame,delay)
      return
    }
    lastMapSend = Date.now()
    imageBusy = true
    try {
      const bytes = await pngBytes(288, 144, (c) => routeStrip(c, pos))
      if (current() && fix && key === frameKey(fix)) {
        const accepted = await sendImage(11, 'navmap', bytes)
        if (current()) {
          plotRejected = !accepted
          if (accepted) imgSent[11] = key
          else delete imgSent[11]
        }
        say(
          'mapTiming',
          accepted
            ? 'G2 map request · ' + (Date.now() - lastMapSend) + ' ms · ' + bytes.length + ' bytes'
            : 'G2 map request rejected',
        )
      }
    } finally {
      imageBusy = false
    }
    return
  }
  if (laidOut === 'scout') {
    const key = portraitKey()
    if (imgSent[IMG.scout] === key) return
    const box = IMG_BOX.scout
    try {
      const bytes = await preparePortrait()
      if (current() && key === portraitKey() && await sendImage(IMG.scout, box.name, bytes) && current()) imgSent[IMG.scout] = key
    } catch (error) {
      console.error('CONDITION portrait unavailable', error)
    }
    return
  }
  if (laidOut !== 'wx' || !weather) return
  const page = apPage, report = weather, key = report.at + ':' + page
  if (imgSent[IMG.wx] === key) return
  const box = IMG_BOX.wx
  if (report !== panelReport) {
    panelFrames.clear()
    panelReport = report
  }
  let bytes = panelFrames.get(page)
  if (!bytes) {
    bytes = await pngBytes(box.w, box.h, c => drawFieldPanel(c,page,fieldPanel(report)))
    panelFrames.set(page,bytes)
  }
  if (current() && apPage === page && weather === report &&
      await sendImage(IMG.wx,box.name,bytes) && current()) imgSent[IMG.wx] = key
}

// serialises updates so two upgrades never overlap
async function render() {
  if (created !== 0) return
  if (mail && !mailVisible() && !sending) closeInbox()
  refreshRoads()
  if (!power().display) return
  dirty = true
  await requestHud()
}

/* ───────────────────────── input ───────────────────────── */

type Act = 'up' | 'down' | 'select' | 'next' | 'hide'

function toAct(ev: EvenHubEvent): { act: Act; label: string } | null {
  const sys = ev.sysEvent
  if (sys?.eventType === OsEventTypeList.LONG_PRESS_EVENT) return { act: 'hide', label: 'sys long' }

  const e = ev.textEvent ?? ev.listEvent
  if (e) {
    const label = `${ev.textEvent ? 'text' : 'list'}:${e.eventType ?? 'click'}`
    switch (e.eventType) {
      case OsEventTypeList.LONG_PRESS_EVENT: return { act: 'hide', label }
      case OsEventTypeList.SCROLL_TOP_EVENT: return { act: 'up', label }
      case OsEventTypeList.SCROLL_BOTTOM_EVENT: return { act: 'down', label }
      case OsEventTypeList.DOUBLE_CLICK_EVENT: return { act: 'next', label }
      case OsEventTypeList.CLICK_EVENT:
      case undefined: return { act: 'select', label }
    }
    return null
  }
  // Some sources (ring, temple) can arrive on sysEvent instead of the capturing container.
  if (sys) {
    const label = `sys:${sys.eventType ?? 'none'}/src${sys.eventSource ?? '-'}`
    switch (sys.eventType) {
      case OsEventTypeList.SCROLL_TOP_EVENT: return { act: 'up', label }
      case OsEventTypeList.SCROLL_BOTTOM_EVENT: return { act: 'down', label }
      case OsEventTypeList.DOUBLE_CLICK_EVENT: return { act: 'next', label }
      case OsEventTypeList.CLICK_EVENT: return { act: 'select', label }
      case undefined: if (sys.eventSource !== undefined) return { act: 'select', label }
    }
  }
  return null
}

function setTab(i: number) {
  if (i!==T.MAP)pendingPreview=false
  if (tab===T.MSG && review) {review=undefined;mailIndex=0;drawMail()}
  tab = ((i % TABS.length) + TABS.length) % TABS.length
  panelOpen = false
  mapPage = 'menu'; directions = ''
  if(tab===T.MAP){stopped=false;updateMatch()}
  scheduleTick(0)
  characterPage = 0; statusTitle = 'STATUS'; qOpen = null; holo = invSec === 4 ? 'utils' : 'menu'; calEdit = false; calView = 'main'
}
function switchTab(delta: number) { setTab(tab + delta) }

/** Moves a list cursor; swiping past the last row wraps to the top, and past the first row wraps to the bottom. */
const nav = (act: Act, c: number, n: number) =>
  n <= 0 ? 0 : act === 'up' ? (c <= 0 ? n - 1 : c - 1) : act === 'down' ? (c >= n - 1 ? 0 : c + 1) : c

function handle(act: Act) {
  if (hidden) { // while hidden only a double press wakes the HUD; single presses, long presses and swipes are ignored
    if (act === 'next') hidden = false
    return
  }
  if (act === 'hide') { hidden = true; if (tab===T.MSG) {review=undefined;mailIndex=0;drawMail()} return }
  if (act === 'next') return switchTab(1)

  if (tab === T.MSG) return mailInput(act)
  if (tab === T.SYSTEM) {
    const c = cursor[tab]
    cursor[tab] = nav(act, c, systemOptions().length)
    if (act !== 'select') return
    if (c === 0) S.compass = !S.compass
    if (c === 1) S.overlay = !S.overlay
    if (c === 2) return enableRadio(!S.radio)
    if (c === 3) return voiceSay('CONFIGURE VOICE ON PHONE')
    if (c === 5) return setPower(profiles[(profiles.indexOf(profile(S.power))+1)%profiles.length])
    if (c === 4 && storage === 'LOAD FAILED') return voiceSay('RESTART TO RETRY LOADING')
    changed()
    return
  }
  if (tab === T.STAT) {
    if (act !== 'select') characterPage = nav(act, characterPage, characterPages().length + 1)
    else if (characterPage) characterPage = 0
    else statusTitle = toggleStatus(statusTitle)
    return
  }

  if (tab === T.DATA) {
    if (dataSec >= 3) return recordInput(act)
    if (dataSec === 2) return handleCal(act)
    if (dataSec === 0 && qOpen !== null) { // task view for one quest
      const q = S.quests.find(x => x.id === qOpen)
      if (!q) { qOpen = null; return }
      tcur = nav(act, tcur, q.tasks.length + 1)
      if (act === 'select') { if (tcur === q.tasks.length) qOpen = null; else toggleTask(q.id, q.tasks[tcur].id) }
      return
    }
    dcur[dataSec] = nav(act, dcur[dataSec], dataCount())
    if (act !== 'select') return
    const c = dcur[dataSec]
    if (c === 0) { dataSec = (dataSec + 1) % SECTIONS.length; calEdit = false; calView = 'main'; return }
    if (dataSec === 0) {
      const q = activeQuests()[c - 1]; if (!q) return
      if (q.tasks.length) { qOpen = q.id; tcur = 0 } else toggleQuest(q.id)
    } else {
      const p = S.perks[c - 1]; if (p) togglePerk(p.id)
    }
    return
  }

  if (tab === T.INV) return handleInv(act)

  if (tab === T.RADIO) { // swipe picks a control, press sends it
    ctrlIdx = nav(act, ctrlIdx, CTRL.length)
    if (act === 'select') sendCmd(CTRL[ctrlIdx].cmd)
    return
  }

  if (tab === T.MAP && mapPage === 'menu') {
    mapChoice = nav(act, mapChoice, mapMenu.length)
    if (act === 'select') {
      mapPage = mapChoice ? 'markers' : 'controls'
      navChoice = 0
      placeCursor = 0
      cursor[T.MAP] = 0
      stopped = false
      updateMatch()
    }
    return
  }
  if (tab === T.MAP && mapPage === 'controls') {
    const navMenu = navigationMenu(liveRoute())
    navChoice = nav(act, Math.min(navChoice,navMenu.length-1), navMenu.length)
    if (act !== 'select') return
    switch (navMenu[navChoice]) {
      case 'RADIO': mapPage = 'navigator'; openPanel(true); break
      case 'VIEW GUIDANCE': mapPage = 'navigator'; break
      case 'RETURN TO LIST': returnToList(); break
      case 'FAVORITES': mapPage = 'favorites'; placeCursor = 0; break
      case 'RECENT': mapPage = 'recentPlaces'; placeCursor = 0; break
      case 'START / RECALCULATE': voiceSay(navigate(navigating ? 'recalculate' : 'start')); break
      case 'STOP NAVIGATION': voiceSay(navigate('stop')); break
      case 'G2 MAP': togglePlot(); break
      case 'BACK TO MAP': mapPage = 'menu'; break
    }
    return
  }
  if (tab === T.MAP && (mapPage === 'favorites' || mapPage === 'recentPlaces')) {
    const places = S[mapPage] ?? []
    placeCursor = nav(act, placeCursor, places.length + 1)
    if (act === 'select') {
      if (!placeCursor || !places[placeCursor-1]) mapPage = 'controls'
      else voiceSay(choosePlace(places[placeCursor-1],mapPage))
    }
    return
  }
  if (tab === T.MAP && mapPage === 'navigator') {
    if (panelOpen && liveRoute()) {
      const actions = mapPlayer().actions
      radioIndex = nav(act,radioIndex,actions.length)
      if (act === 'select') routeCommand(actions[radioIndex][1])
      return
    }
    if (act === 'select') { mapPage = 'controls'; navChoice = 0 }
    else {
      projection.value = act === 'up' ? '2d' : '3d'
      projection.dispatchEvent(new Event('change'))
    }
    return
  }
  // MAP list
  const n = 2 + S.waypoints.length
  const c = cursor[tab]
  cursor[tab] = nav(act, c, n)
  if (act !== 'select' || !n) return

  if (tab === T.MAP) {
    if (c === 0) mapPage = 'menu'
    else if (c === 1) void markHere().then(ok => voiceSay(ok ? 'MARKER SAVED' : 'NO GPS FIX. CHECK LOCATION.'))
    else if(S.waypoints[c-2])voiceSay(choosePlace(S.waypoints[c-2],'markers'))
  }
}

function handleCal(act: Act) {
  const evs = eventsOnDay(calDay)
  if (calView === 'agenda') {
    agCur = nav(act, agCur, 1 + evs.length)
    if (act === 'select' && agCur === 0) calView = 'main'
    return
  }
  if (calEdit) { // swipe moves the date, press widens the step (day -> week -> month) and then finishes
    const dir = calendarDirection(act)
    if (dir) calDay = calStep === 30 ? addMonths(calDay, dir) : addDays(calDay, dir * calStep)
    if (act === 'select') { if (calStep === 30) { calEdit = false; calStep = 1 } else calStep = calStep === 1 ? 7 : 30 }
    return
  }
  calCur = nav(act, calCur, 1 + CAL_ITEMS.length)
  if (act !== 'select') return
  if (calCur === 0) { dataSec = (dataSec + 1) % SECTIONS.length; calCur = 0 }
  else if (calCur === 1) { calEdit = true; calStep = 1 }
  else if (calCur === 2) calDay = dayStart(Date.now())
  else { calView = 'agenda'; agCur = 0 }
}

const nextInv = () => { invSec = (invSec + 1) % INV_SECTIONS.length; holo = invSec === 4 ? 'utils' : 'menu'; hcur.utils = 0; apPage = 0 }

function handleInv(act: Act) {
  if (invSec === 1) { // APPAREL: swipe = page, press = next section
    if (act === 'up') apPage = (apPage + 2) % 3
    if (act === 'down') apPage = (apPage + 1) % 3
    if (act === 'select') nextInv()
    return
  }
  if (invSec === 0 || invSec === 2) { // WEAPONS (gear) and AID: row 0 = next section
    const list = invSec === 0 ? S.gear : S.aid
    const offset = invSec === 0 ? 2 : 1
    icur[invSec] = nav(act, icur[invSec], offset + list.length)
    if (act !== 'select') return
    const c = icur[invSec]
    if (invSec === 0 && c === 0) { S.gear.forEach(g => g.packed = false); changed() }
    else if (c === (invSec === 0 ? 1 : 0)) nextInv()
    else if (invSec === 0) toggleGear(S.gear[c - offset].id)
    else bumpAid(S.aid[c - offset].id)
    return
  }
  if(holo==='shop') return shopInput(act)
  if (holo === 'menu') return libraryInput(act)
  if (holo === 'clock') {
    hcur.clock = nav(act, hcur.clock, timeItems('').length)
    if (act !== 'select') return
    if (hcur.clock === 0) holo = 'utils'
    else timePress(hcur.clock)
    return
  }
  if (holo === 'utils') {
    hcur.utils = nav(act, hcur.utils, 5)
    if (act !== 'select') return
    if (hcur.utils === 0) nextInv()
    else if (hcur.utils === 2) { holo = 'clock'; hcur.clock = 0 }
    else if (hcur.utils === 3) void findPhone()
    else if (hcur.utils === 4) { holo = 'camera'; hcur.camera = 1; void cameraAction('open') }
    else void setTorch(!torch)
    return
  }
  if (holo === 'camera') {
    hcur.camera = nav(act, hcur.camera, 5)
    if (act !== 'select') return
    if (!hcur.camera) {
      holo = 'utils'
    } else void cameraAction(['photo','video','stop','flip'][hcur.camera - 1])
    return
  }
}

function recordInput(act: Act) {
  if (dataSec === 3 && openList === null) {
    hcur.lists = nav(act, hcur.lists, 1 + S.lists.length)
    if (act !== 'select') return
    if (hcur.lists === 0) dataSec = (dataSec + 1) % SECTIONS.length
    else { openList = S.lists[hcur.lists - 1].id; hcur.items = 0 }
    return
  }
  if (dataSec === 3) {
    const l = S.lists.find(x => x.id === openList)
    if (!l) { openList = null; return }
    hcur.items = nav(act, hcur.items, 1 + l.items.length)
    if (act !== 'select') return
    if (hcur.items === 0) openList = null
    else cycleShopItem(l.id, l.items[hcur.items - 1].id)
    return
  }
  // notes
  const notes = notesSorted()
  hcur.notes = nav(act, hcur.notes, 1 + notes.length)
  if (act !== 'select') return
  if (hcur.notes === 0) dataSec = (dataSec + 1) % SECTIONS.length
  else toggleNote(notes[hcur.notes - 1].id)
}

let lastAct = ''
let lastActAt = 0
bridge.onEvenHubEvent(ev => {
  if (ev.sysEvent?.eventType === OsEventTypeList.IMU_DATA_REPORT) {
    const data = ev.sysEvent.imuData
    if (imuActive && data) say('motion','G2 XYZ · ' + [data.x,data.y,data.z].map(v => v?.toFixed(2) ?? '--').join(' / '))
    return
  }
  if (ev.audioEvent) { onAudio(ev.audioEvent); return }
  if (booting) { bootSkip = true; return }
  const mi = ev.menuItemClickEvent?.itemID
  if (mi) {
    if (hidden) return
    const item = MENU_ITEMS[mi - 1]
    if (item === 'VOICE') void startVoice()
    else if (item) setTab(TABS.indexOf(item))
    void syncLocation(); render(); renderMapPanel(); return
  }
  const r = toAct(ev)
  if (!r) return
  const now = Date.now()
  if (r.act === lastAct && now - lastActAt < 120) return // swallow duplicate deliveries
  lastAct = r.act; lastActAt = now
  lastInput = r.label
  const wasHidden = hidden
  handle(r.act)
  void syncLocation()
  render()
  // Mutating actions already refresh the editor. Cursor movement is HUD-only.
  if (hidden !== wasHidden) renderPhone()
  else if (r.act === 'select') { refreshClocks(); renderMapPanel() }
})

/* ───────────────────────── clocks & device ───────────────────────── */

async function subscribeDevice() {
  if (!inEven) return
  const info = await bridge.getDeviceInfo()
  deviceLink = info?.status?.connectType ?? ''
  glassesBattery = info?.status?.batteryLevel
  glassesCharging = !!info?.status?.isCharging
  glassesWearing = info?.status?.isWearing
  bridge.onDeviceStatusChanged(s => {
    if (info?.sn && s.sn === info.sn) {
      const before = linked()
      deviceLink = s.connectType
      if (linked() !== before) {
        layoutEpoch++
        if (linked()) { laidOut = 'boot'; last = {} }
        else { bootSkip = true; void stopMotion() }
        void syncLocation()
        syncBridgeVisibility()
      }
      glassesBattery = s.batteryLevel; glassesCharging = !!s.isCharging; glassesWearing = s.isWearing
    } else {
      accessory = { battery: s.batteryLevel, charging: !!s.isCharging }
    }
    render(); renderPhone()
  })
  renderPhone(); void render()
}

/* ───────────────────────── phone companion UI ───────────────────────── */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

function btn(label: string, onClick: () => void) {
  const b = document.createElement('button')
  b.textContent = label === 'X' ? '×' : label
  if (label === 'X') b.setAttribute('aria-label', 'Delete')
  b.onclick = onClick
  return b
}
function link(label: string, href: string) {
  const a = document.createElement('a'); a.textContent = label; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a
}
function row(text: string, done: boolean, ...extras: HTMLElement[]) {
  const el = document.createElement('li'); if (done) el.className = 'done'
  const t = document.createElement('span'); t.className = 't'; t.textContent = text
  el.append(t, ...extras); return el
}
function say(id: string, msg: string) {
  const el = $(id)
  if (el.textContent !== msg) el.textContent = msg
}

/**
 * Re-renders replace whole lists, which destroyed the focused "add task" input and dismissed the keyboard every time any
 * state changed (media updates, location, timers...). Now a list that contains the focused input is left alone and refreshed
 * once focus leaves, and typed-but-unsent text in keyed inputs survives a rebuild.
 */
let phonePending = false
const isTextField = (el: Element | null) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement
function setKids(id: string, ...kids: Node[]) {
  const el = $(id)
  if (isTextField(document.activeElement) && el.contains(document.activeElement)) { phonePending = true; return }
  const saved = new Map<string, string>()
  el.querySelectorAll<HTMLInputElement>('input[data-key]').forEach(i => saved.set(i.dataset.key!, i.value))
  el.replaceChildren(...kids)
  el.querySelectorAll<HTMLInputElement>('input[data-key]').forEach(i => {
    const v = saved.get(i.dataset.key!); if (v !== undefined) i.value = v
  })
}
document.addEventListener('focusout', () => window.setTimeout(() => {
  if (phonePending && !isTextField(document.activeElement)) { phonePending = false; renderPhone() }
}, 150))
// A deliberate submit must refresh even while the input owns focus. Clear the
// draft before rebuilding the list so setKids cannot copy it into the next row.
function entryRow(key: string, placeholder: string, submit: (text: string) => void) {
  const form = document.createElement('form')
  form.className = 'row'
  const field = document.createElement('input')
  field.type = 'text'; field.maxLength = 40; field.dataset.key = key
  field.placeholder = placeholder
  field.setAttribute('aria-label', placeholder)
  const add = document.createElement('button')
  add.textContent = '+'; add.setAttribute('aria-label', placeholder)
  form.append(field, add)
  form.onsubmit = e => {
    e.preventDefault()
    const text = field.value.trim()
    if (!text) return
    field.value = ''
    field.blur()
    submit(text)
    document.querySelector<HTMLInputElement>(`input[data-key="${key}"]`)?.focus()
  }
  return form
}

function questRow(q: Quest) {
  const pct = questPct(q)
  const dueTxt = (q.due ? ` · ${isDue(q) ? 'OVERDUE ' : 'due '}${fmtDue(q.due)}` : '') + (q.done ? ` · deletes in ${keepLabel(q)}` : '')
  const li = row(`${q.main ? '★ ' : ''}${q.title}${q.tasks.length ? ` (${pct}%)` : ''}${dueTxt}`, q.done,
    editText(q.title,40,v => q.title = v,'EDIT TITLE'),
    ...(q.tasks.length ? [] : [btn(q.done ? 'UNDO' : 'DONE', () => toggleQuest(q.id))]),
    btn('X', () => deleteQuest(q.id)))
  li.classList.add('quest')
  const dueEditor = document.createElement('input')
  dueEditor.type = 'datetime-local'
  dueEditor.value = localDateTimeValue(q.due)
  dueEditor.setAttribute('aria-label', 'Quest due date and time')
  dueEditor.title = 'Edit quest due date and time'
  dueEditor.addEventListener('change', () => editQuestDue(q.id, dueEditor.value))
  li.append(dueEditor)
  if (q.due != null) li.append(btn('CLEAR DATE', () => editQuestDue(q.id, '')))
  if (q.tasks.length) {
    const meter = document.createElement('meter')
    meter.max = 100; meter.value = pct
    meter.setAttribute('aria-label', 'Quest progress')
    li.append(meter)
  }
  const sub = document.createElement('div'); sub.className = 'sub-tasks'
  for (const t of q.tasks) {
    const tl = row(t.text, t.done, btn(t.done ? 'UNDO' : 'DONE', () => toggleTask(q.id, t.id)), editText(t.text,40,v => t.text = v), btn('X', () => deleteTask(q.id, t.id)))
    sub.append(tl)
  }
  sub.append(entryRow(`task-${q.id}`, 'Add task', text => addTask(q.id, text)))
  li.append(sub)
  return li
}

function countdownControls(which: 'focus' | 'timer') {
  const cd = S[which]
  const key = which === 'focus' ? 'focusMin' : 'timerMin'
  const display = document.createElement('output')
  const minutes = document.createElement('input')
  minutes.type = 'number'; minutes.min = '1'; minutes.max = '180'; minutes.value = String(S[key])
  minutes.setAttribute('aria-label', MODE_LABEL[which] + ' minutes')
  const controls = document.createElement('div')
  controls.className = 'row'
  const go = btn('START', () => {
    if (cd.state === 'idle') {
      if (!minutes.value || !minutes.reportValidity()) { minutes.focus(); return }
      S[key] = minutes.valueAsNumber
    }
    cdGo(cd, S[key]); changed()
  })
  const reset = btn('RESET', () => { cd.state = 'idle'; changed() })
  controls.append(minutes, 'MIN', go, reset)
  $(which + 'Clock').append(display, controls)
  minutes.onchange = () => {
    if (minutes.value && minutes.validity.valid && cd.state === 'idle') {
      S[key] = minutes.valueAsNumber
      changed()
    }
  }
  return () => {
    if (document.activeElement !== minutes) minutes.value = String(S[key])
    display.value = cd.state === 'done' ? 'COMPLETE' : mmss(cdShown(cd, S[key]))
    minutes.disabled = cd.state !== 'idle'
    go.textContent = { idle: 'START', run: 'PAUSE', pause: 'RESUME', done: 'DISMISS' }[cd.state]
    reset.disabled = cd.state === 'idle'
  }
}
const refreshFocus = countdownControls('focus')
const refreshTimer = countdownControls('timer')
$('swGo').onclick = () => { clockOp('stopwatch', swState === 'run' ? 'pause' : 'start'); renderPhone() }
$('swReset').onclick = () => { clockOp('stopwatch', 'reset'); renderPhone() }
$('lap').onclick = () => { clockOp('stopwatch', 'lap'); renderPhone() }

function refreshClocks() {
  if ($('elapsed').closest('section')?.hidden) return
  refreshFocus()
  refreshTimer()
  $('elapsed').textContent = hms(swNow())
  $('swGo').textContent = swState === 'run' ? 'PAUSE' : swState === 'pause' ? 'RESUME' : 'START'
  $<HTMLButtonElement>('lap').disabled = swState === 'idle'
  $('lapTimes').textContent = swLaps.map((t, i) => `LAP ${i + 1}  ${hms(t)}`).join(' · ')
}

const hazardSwitch=$<HTMLInputElement>('questHazards')
hazardSwitch.checked=!!S.hazards
const hazardLabel=()=>say('hazardStatus',S.hazards?'QUEST HAZARDS ON · 20% RISK · DAMAGE / RAD / INJURY / LOOT':'')
hazardSwitch.onchange=()=>{S.hazards=hazardSwitch.checked;hazardLabel();changed()}
hazardLabel()
let selectedTrip = ''
let lastField = ""
function renderField() {
  const e = wallet(), c = e.condition
  const fieldKey = [e.serial, selectedTrip, busy, storage === 'LOAD FAILED', c.hp, c.rad, c.base].join(':')
  if (lastField === fieldKey) return
  lastField = fieldKey
  const signed = (n: number) => (n > 0 ? '+' : '') + n
  say('statHP', c.hp + '/' + ceiling(c))
  say('statRAD', c.rad + '/' + rules.rad)
  const detail = summary(c) + (c.hp ? '' : ' · DOWN · Choose safe rest') +
    (ceiling(c) < c.base ? ' · RAD limits HP · base ' + c.base : '')
  say('fieldStatus',detail)
  say('packStatus',detail)
  say('gameStatus', (c.injury?'INJURY · '+c.injury+' · Safe rest in DATA → FIELD. ':'')+detail.slice(summary(c).length).replace(/^ · /,''))
  setKids('trips', ...outings.map(t => {
    const draft = expedition(S,t.id,e.serial)
    const preview = draft ? summary(draft.economy.condition) + (draft.reward ? ' · FIND ' + (item(draft.reward)?.name ?? draft.reward) : '') : t.damage < 0 ? 'HP at maximum' : 'Rest first'
    const active = selectedTrip === t.id
    const button = btn(active ? 'CONFIRM' : 'REVIEW', async () => {
      if (!active) { selectedTrip = t.id; say('fieldResult',''); renderField(); return }
      if (busy || writing || storage === 'LOAD FAILED') return say('fieldResult','Storage unavailable or busy')
      const next = expedition(S,t.id,e.serial)
      if (!next || selectedTrip !== t.id) return
      selectedTrip = ''
      say('fieldResult','Saving…')
      await commitPack(next,t.name + (next.reward ? ' · FOUND ' + (item(next.reward)?.name ?? next.reward) : ''))
      say('fieldResult',receipt)
    })
    button.disabled = !draft || busy || storage === 'LOAD FAILED'
    return row(t.name + ' · ' + preview,false,button,...(active ? [btn('CANCEL',()=>{selectedTrip='';renderField()})] : []))
  }))
  setKids('fieldHistory', ...c.history.map(v => row(new Date(v.time).toLocaleString() + ' · ' + v.name +
    ' · HP ' + signed(v.deltaHP) + ' · RAD ' + signed(v.deltaRAD) + ' → ' + v.hp + ' HP / ' + v.rad + ' RAD',false)))
}
function renderCharacter() {
  renderField()
  const p = S.progress, week = recent(p)
  $('statPhone').textContent = phoneBattery == null ? '--' : phoneBattery + '%'
  $('statG2').textContent = glassesBattery == null ? '--' : glassesBattery + '%'
  $('statOpen').textContent = String(activeQuests().length)
  $('statDaily').textContent = S.perks.filter(perkDoneToday).length + '/' + S.perks.length
  $('statCarry').textContent = fmtWt(gearTotals().packedOz)
  $('statLevel').textContent = 'LEVEL ' + level()
  const pages = characterPages()
  $('condition').textContent = pages[0].slice(1).join('\n')
  $('effects').textContent = pages[4].slice(1).join('\n')
  setKids('habitRewards', ...S.perks.filter(h => !perkDoneToday(h)).map(h => {
    const streak = perkStreak(h) + 1
    const reward = payout(S, 'habits', 5, streak)
    return row(`${h.name} · Day ${streak} · ${reward.xp} XP / ${reward.caps} Caps`, false)
  }))
  $('points').textContent = `Level ${level()} · ${points(S)} available points · 1 point per unlock`
  setKids('catalog', ...catalog.map(c => {
    const status = perkStatus(S, c)
    const button = btn(status, () => { unlock(S, c); changed() })
    button.disabled = status !== 'UNLOCK'
    return row(`${c.name} · ${c.category} · Level ${c.level} · ${c.effect}`, false, button)
  }))
  setKids('milestones', ...pages[2].slice(1).map(line => row(line, false)))
  const totals = { ...p.total, xp: S.xp, caps: wallet().earned }
  setKids('metrics', row(pages[5][1], false), ...(Object.keys(totals) as (keyof typeof totals)[]).map(k =>
    row(`${k==="caps"?"CAPS EARNED":k.toUpperCase()}   ${totals[k]} / ${week[k]}`, false)))
}

let shelf = 'QUARTERMASTER'
const shelves = ['QUARTERMASTER', 'EXCHANGE', 'PACK', 'LEDGER']
let selected = ''
let shopCursor = 0
let receipt = ''
let busy = false
const wallet = () => S.economy!
const countOf = (id: string) => wallet().owned.find((o) => o.id === id)?.quantity ?? 0
type Bay = { screen: string; page: number; cursor: number }
const phoneBay: Bay = { screen: '', page: 0, cursor: 0 }
const hudBay: Bay = { ...phoneBay }
let challenge: Round | undefined
let savingScore = false
function redrawBay() {
  renderLibrary()
  void render()
}

async function saveScore(round: Round) {
  if (busy || writing || storage === 'LOAD FAILED' || challenge !== round) return
  const draft = finishRound(S, round)
  if (!draft) return
  savingScore = true
  redrawBay()
  await commitPack(draft, 'SIGNAL LOCK · ' + round.level)
  savingScore = false
  redrawBay()
}

type BayAction = [label: string, run: () => void, detail?: string]
function libraryView(bay: Bay) {
  const phone = bay === phoneBay
  const actions: BayAction[] = []
  const go = (screen: string, page = 0, cursor = 0) => {
    bay.screen = screen
    bay.page = page
    bay.cursor = cursor
    redrawBay()
  }
  const back: BayAction = ['LIBRARY', () => go('')]
  const tape = archives.find((t) => t.id === bay.screen)
  if (tape) {
    const owned = wallet().owned.find((o) => o.id === tape.id && o.quantity)
    const status =
      owned?.source === 'Challenge' ? 'EARNED' : owned?.source === 'Overseer' ? 'ISSUED' : 'PURCHASED'
    const lines = owned
      ? [
          tape.faction + ' / ' + status,
          tape.game + ' · ' + tape.type,
          tape.title,
          tape.location,
          tape.canon + ' · ' + tape.summary,
          'PIP-OS label (non-canon) · ' + tape.classification,
        ]
      : [tape.title, 'LOCKED · Win ' + tape.level, 'or buy for ' + tape.price + ' Caps']
    actions.push(back)
    if (!owned)
      actions.push([
        'QUARTERMASTER',
        () => {
          if (phone) openPhone('INV', 'BOS')
          else holo = 'shop'
          changeShelf('QUARTERMASTER')
          inspect(tape.id)
        },
      ])
    if (phone) return { title: tape.name + ' / ARCHIVES', lines, actions }
    const text = lines.flatMap((line) => wrapPx(line, BODY_PX, 20))
    const pages = Math.ceil(text.length / 3)
    if (pages > 1)
      actions.push([
        'NEXT PAGE',
        () => {
          go(tape.id, (bay.page + 1) % pages, 1)
        },
      ])
    return {
      title: tape.name + ' / ' + (bay.page + 1) + ' OF ' + pages,
      lines: text.slice(bay.page * 3, bay.page * 3 + 3),
      actions,
    }
  }
  if (bay.screen === game.id) {
    actions.push(back)
    for (const level of levels) {
      const { length, count, tries } = channels[level]
      const record = wallet().scores[level]
      actions.push([
        level + ' · ' + length + 'L / ' + count + 'W / ' + tries + ' TRY',
        () => {
          challenge ??= tune(level, Math.floor(Math.random() * 4294967296), wallet().rounds)
          go('play')
        },
        'Best ' + (record?.best ?? 0) + ' · ' + (record?.wins ?? 0) + '/' + (record?.played ?? 0) + ' wins',
      ])
    }
    if (challenge) actions.splice(1, actions.length - 1, ['RESUME ' + challenge.level, () => go('play')])
    return {
      title: 'SIGNAL LOCK / PIP-OS ORIGINAL',
      lines: phone
        ? [
            'Find the password. Likeness counts letters in matching positions. Sweep reveals one position and clears duds.',
            'Letters / words / attempts',
            ...(challenge ? levels.map((l) => l + ' · ' + (wallet().scores[l]?.best ?? 0) + ' best') : []),
          ]
        : ['MATCH POSITIONS · SWEEP ONCE'],
      actions,
    }
  }
  const r = challenge
  if (bay.screen === 'play' && r) {
    const outcome = result(r)
    const title = 'SIGNAL LOCK / ' + r.level
    const target = archives.find((t) => t.level === r.level)!
    const saved = r.serial < wallet().rounds
    const history = r.history.map((w) => w + ' ' + likeness(w, r.answer) + '/' + r.answer.length)
    if (outcome) {
      if (saved)
        actions.push([
          'CONTINUE',
          () => {
            challenge = undefined
            for (const view of [phoneBay, hudBay])
              if (view.screen === 'play') Object.assign(view, { screen: game.id, cursor: 0 })
            redrawBay()
          },
        ])
      else if (!savingScore) actions.push(['RETRY SAVE', () => void saveScore(r)])
      const score = wallet().scores[r.level]
      return {
        title,
        lines: [
          (outcome.won ? 'LOCKED IN' : 'SIGNAL LOST') + ' · ' + r.answer,
          'SCORE ' + outcome.score + ' · BEST ' + (score?.best ?? 0),
          saved
            ? score!.wins + '/' + score!.played + ' WINS · SAVED'
            : savingScore
              ? 'SAVING'
              : 'UNSAVED · CHECK STORAGE',
          outcome.won && saved ? target.name + ' INSTALLED' : history.at(-1)!,
        ],
        actions,
      }
    }
    const choose = (key: string) => {
      if (challenge !== r) return
      challenge = play(r, key)
      hudBay.cursor = 0
      if (result(challenge)) void saveScore(challenge)
      redrawBay()
    }
    actions.push(['PAUSE', () => go('')])
    if (!r.swept) actions.push(['SWEEP DUDS', () => choose('SWEEP')])
    for (const word of r.choices) actions.push([word, () => choose(word)])
    const signal = r.swept ? ' · ' + [...r.answer].map((c, i) => (i === r.position ? c : '_')).join(' ') : ''
    return {
      title,
      lines: [
        r.left + ' TRIES' + signal,
        history.length ? (phone ? history : history.slice(-2)).join('  ') : 'LIKENESS · MATCHING POSITIONS',
      ],
      actions,
    }
  }
  if (!phone) actions.push([nextInvLabel(), nextInv])
  for (const tool of utilities)
    actions.push([
      tool.name,
      () => {
        if (phone) openPhone('INV', 'BOS')
        else holo = 'shop'
        changeShelf('QUARTERMASTER')
      },
      tool.description,
    ])
  actions.push([game.name, () => go(game.id), game.description])
  for (const a of archives)
    actions.push([
      a.name + (countOf(a.id) ? ' · READ' : ' · LOCKED ' + a.price + ' C'),
      () => go(a.id),
      countOf(a.id) ? a.title : a.method,
    ])
  return { title: phone ? 'PIP-OS / OFFLINE' : invStrip(), lines: [], actions }
}

function libraryInput(act: Act) {
  const { actions } = libraryView(hudBay)
  if (!actions.length) return
  hudBay.cursor = nav(act, hudBay.cursor, actions.length)
  if (act === 'select') actions[hudBay.cursor]?.[1]()
}

function libraryText() {
  const { title, lines, actions } = libraryView(hudBay)
  const rows = actions.map(([name, , detail], i) => {
    if (!hudBay.screen && i) {
      const tape = [...utilities, game, ...archives][i - 1]
      return (tape.category === 'ENTERTAINMENT' ? 'GAME' : tape.category.slice(0, 4)) + ' / ' + name
    }
    if (hudBay.screen === game.id && detail) return name.replace(' TRY', '') + ' ' + detail.split(' · ')[0]
    return name
  })
  return [
    title,
    ...lines.map((t) => fitPx(t, BODY_PX)),
    ...plainRows(
      rows.map((row) => fitPx(row, BODY_PX - CUR_W)),
      hudBay.cursor,
      5 - lines.length,
    ),
  ].join('\n')
}

function renderLibrary() {
  if ($('library').closest('section')?.hidden) return
  const { title, lines, actions } = libraryView(phoneBay)
  const view = document.createElement('div')
  view.className = phoneBay.screen === 'play' ? 'frequencies' : 'cartridges'
  const heading = (text: string) => {
    const el = document.createElement('strong')
    el.textContent = text
    view.append(el)
  }
  heading(title)
  for (const text of lines) {
    const p = document.createElement('p')
    p.textContent = text
    view.append(p)
  }
  const catalog = [...utilities, game, ...archives]
  actions.forEach(([name, run, detail], i) => {
    const tape = !phoneBay.screen && catalog[i]
    if (tape && tape.category !== catalog[i - 1]?.category)
      heading(tape.category + (tape.category === 'ARCHIVES' ? ' / CLASSIFIED' : ' / INCLUDED'))
    const button = btn(name, run)
    if (tape) button.dataset.icon = tape.icon
    if (detail) {
      const hint = document.createElement('small')
      hint.textContent = detail
      button.append(hint)
    }
    view.append(button)
  })
  setKids('library', view)
}
function stockIds() {
  if (shelf === 'LEDGER') return []
  if (shelf === 'PACK')
    return wallet()
      .owned.filter((o) => o.quantity)
      .map((o) => o.id)
  return shelf === 'EXCHANGE' ? wallet().stock.ids : shop.map((i) => i.id)
}
function changeShelf(name: string) {
  shelf = name
  selected = ''
  shopCursor = 0
  receipt = ''
  checkStock()
  renderShop()
  void render()
}
function checkStock() {
  if (!busy && refresh(wallet())) {
    selected = ''
    shopCursor = 0
    void save()
    renderPhone()
  }
}
function inspect(id: string) {
  selected = id
  shopCursor = 0
  receipt = ''
  renderShop()
  void render()
}
async function transact(id: string, serial: number, week: string) {
  if (busy || !selected || id !== selected) return
  checkStock()
  if (!selected) return
  if (writing || storage === 'LOAD FAILED') {
    receipt = writing ? 'SAVE BUSY · RETRY' : 'LOAD FAILED · LOCKED'
    renderShop()
    return
  }
  const use = shelf === 'PACK'
  const draft = prepare(S, id, use, serial, week)
  if (!draft) {
    receipt = available(S, id, use) || 'STOCK CHANGED · RETRY'
    selected = ''
    renderShop()
    return
  }
  await commitPack(draft,(use?'USED ':'BOUGHT ')+item(id)!.name + (use ? ' · ' + summary(draft.economy.condition) : ''))
}
async function commitPack(draft:NonNullable<ReturnType<typeof prepare>>,label:string) {
  selected = ''
  shopCursor = 0
  busy = writing = true
  storage = 'SAVING'
  receipt = 'SAVING…'
  renderShop()
  const before = wallet().ledger[0]?.id
  const prior = S.caps
  try {
    await persist({ ...S, ...draft })
    const cost = publish(S, draft, before, prior)
    receipt = label + (cost ? ' · −' + cost + ' CAPS' : '')
    storage = 'SAVED'
  } catch {
    storage = 'SAVE FAILED'
    receipt = 'SAVE FAILED · NO CHANGE'
  } finally {
    busy = writing = false
    for (const apply of pendingHits.splice(0)) apply()
    if (pending) void save()
    renderPhone()
    void render()
  }
}
function renderShop() {
  const e = wallet(),
    use = shelf === 'PACK'
  say('balance', S.caps + ' CAPS · ' + e.earned + ' NET EARNED · ' + e.spent + ' SPENT')
  say('receipt', receipt || (S.caps < 0 ? 'Undo balance · earn Caps before spending again.' : ''))
  const activeEffects = (
    e.effects
      .filter(b => b.start <= Date.now() && b.end > Date.now() && stats(item(b.id)?.effect ?? 'collect').length)
      .map(
        (b) => item(b.id)!.name + ' +' + rules.modifier + ' ' + stats(item(b.id)!.effect).join('/') + ' until ' + new Date(b.end).toLocaleTimeString(),
      )
      .join(' · ')
  )
  say('boosts',activeEffects)
  say('statBoosts',activeEffects)
  if ($('supplies').closest('section')?.hidden) return
  setKids(
    'shelves',
    ...shelves.map((s) => {
      const b = btn(s, () => changeShelf(s))
      b.setAttribute('aria-pressed', String(s === shelf))
      return b
    }),
  )
  say('merchant', shelf === 'EXCHANGE' ? 'WASTELAND EXCHANGE · Refresh ' + nextFriday(e).toLocaleString() : '')
  if (shelf === 'LEDGER') {
    const labels: Record<string, string> = { habits: 'Objective', quests: 'Quest', focus: 'Focus' }
    const rows = e.ledger.map((t) =>
      row(
        t.day +
          ' · ' +
          (t.kind === 'undo' ? 'Undo ' : t.kind === 'use' ? 'Used ' : '') +
          (item(t.source)?.name ?? labels[t.source] ?? t.source) +
          ' ' +
          (t.kind === 'use' ? '' : (t.kind === 'reward' ? '+' : '−') + t.amount) +
          ' → ' +
          t.balance,
        false,
      ),
    )
    setKids('supplies', ...(rows.length ? rows : [row('No transactions yet.', false)]))
    return
  }
  const rows = stockIds().map((id) => {
    const i = item(id)
    if (!i) return row('Unknown item · ' + id + ' × ' + countOf(id), false)
    const reason = available(S, id, use)
    const summary = i.name + ' · ' + (use ? '' : i.price + ' C · ') + countOf(id) + ' owned'
    if (selected !== id)
      return row(
        summary + (reason ? ' · ' + reason : ''),
        false,
        btn('INFO', () => inspect(id)),
      )
    const controls = [btn('BACK', () => inspect(''))]
    if (!reason)
      controls.push(btn(use ? 'CONFIRM USE' : 'CONFIRM BUY', () => void transact(id, e.serial, e.stock.week)))
    return row(
      summary + ' · ' + i.category + ' · ' + i.rarity + ' · ' + i.description + ' ' + reason,
      false,
      ...controls,
    )
  })
  setKids('supplies', ...(rows.length ? rows : [row('Pack empty. Visit the Quartermaster.', false)]))
}
function shopLines() {
  const e = wallet(),
    i = item(selected),
    use = shelf === 'PACK'
  if (i) return ['BACK', available(S, i.id, use) || (use ? 'CONFIRM USE' : 'CONFIRM BUY')]
  return [
    'BACK',
    'NEXT · ' + (shelf === 'QUARTERMASTER' ? 'EXCHANGE' : shelf === 'EXCHANGE' ? 'PACK' : 'QUARTERMASTER'),
    ...stockIds().map(
      (id) => (item(id)?.name ?? 'Unknown') + ' · ' + (use ? '×' + countOf(id) : item(id)?.price + ' C'),
    ),
  ]
}
function shopText() {
  const i = item(selected)
  const header = shelf + ' · ' + S.caps + ' CAPS'
  if (shelf === 'LEDGER')
    return [
      header,
      'EARNED ' + wallet().earned + ' · SPENT ' + wallet().spent,
      ...plainRows(shopLines(), shopCursor, 4),
    ].join('\n')
  const body = i
    ? [i.name + ' · ' + i.price + ' C · OWN ' + countOf(i.id), i.description, i.rarity]
    : [
        receipt ||
          (shelf === 'EXCHANGE'
            ? 'FRI ' + nextFriday(wallet()).toLocaleDateString()
            : 'BOS · ' + stockIds().length + ' ITEMS'),
      ]
  return [header, ...body, ...plainRows(shopLines(), shopCursor, 5 - body.length)].join('\n')
}
function shopInput(act: Act) {
  if (busy) return
  checkStock()
  shopCursor = nav(act, shopCursor, shopLines().length)
  if (act !== 'select') return
  if (selected) {
    if (!shopCursor) inspect('')
    else void transact(selected, wallet().serial, wallet().stock.week)
  } else if (!shopCursor) holo = 'menu'
  else if (shopCursor === 1) changeShelf(shelves[(shelves.indexOf(shelf) + 1) % 3])
  else inspect(stockIds()[shopCursor - 2] ?? '')
}
$('caps').onclick = () => {
  openPhone('INV', 'BOS')
  changeShelf('QUARTERMASTER')
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkStock()
})
window.addEventListener('pageshow', checkStock)

let phonePortrait = ''
function renderSuit() {
  const id = equipped(S, S.outfit)
  const injury = wallet().condition.injury
  const layer = $<HTMLCanvasElement>('suit')
  const key = portraitKey()
  if (phonePortrait !== key) {
    phonePortrait = key
    const c = layer.getContext('2d')!
    c.clearRect(0, 0, 384, 384)
    layer.dataset.outfit = id
    layer.dataset.injury = injury ?? ''
    delete layer.dataset.loaded
    void artwork(id, injury)
      .then((art) => {
        if (phonePortrait !== key) return
        dress(c, art)
        layer.dataset.loaded = key
      })
      .catch(() => {
        if (phonePortrait === key) phonePortrait = ''
      })
  }
  const choices = [{ id: '', name: 'Standard' }, ...outfits.filter((i) => equipped(S, i.id))]
  setKids(
    'wardrobe',
    ...choices.map((i) => {
      const b = btn(i.name, () => {
        S.outfit = i.id
        portraitFrame = undefined
        delete imgSent[IMG.scout]
        changed()
      })
      b.setAttribute('aria-pressed', String(id === i.id))
      return b
    }),
    btn('VISIT BOS', () => {
      openPhone('INV', 'BOS')
      changeShelf('QUARTERMASTER')
    }),
  )
}

if (inEven) {
  for (const [id, control] of [
    ['osCompass', 'compassChk'],
    ['osOverlay', 'overlayChk'],
    ['osRadio', 'radioChk'],
  ]) {
    $<HTMLInputElement>(id).onchange = () => $<HTMLInputElement>(control).click()
  }
  const targets = [
    ['DISPLAY & STORAGE', 'SYSTEM', 'DISPLAY'],
    ['VOICE', 'SYSTEM', 'VOICE'],
    ['API MANAGER', 'SYSTEM', 'API MANAGER'],
    ['RADIO', 'RADIO', 'PLAYER'],
    ['PAIRING & CAMERA', 'INV', 'UTILS'],
    ['SPECIAL', 'STAT', 'S.P.E.C.I.A.L.'],
    ['APPAREL', 'STAT', 'STATUS'],
    ['MAP & PLACES', 'MAP', 'MARKERS'],
    ['GEAR', 'INV', 'GEAR'],
    ['DAILY COUNTERS', 'INV', 'AID'],
    ['CLOCK', 'INV', 'UTILS'],
  ]
  setKids('settingsLinks', ...targets.map(([name, tab, label]) => btn(name, () => openPhone(tab, label))))
  const timer = $<HTMLInputElement>('osTimer'),
    focus = $<HTMLInputElement>('osFocus')
  function defaults() {
    timer.value = String(S.timerMin)
    focus.value = String(S.focusMin)
  }
  defaults()
  document.querySelector('#sections')!.addEventListener('click', () => {
    if (!$('overseer').hidden) defaults()
  })
  $('osApply').onclick = () => {
    if (S.timer.state !== 'idle' || S.focus.state !== 'idle') return say('osMsg', 'Reset both clocks first.')
    if (!timer.reportValidity() || !focus.reportValidity()) return
    S.timerMin = timer.valueAsNumber
    S.focusMin = focus.valueAsNumber
    changed()
    say('osMsg', 'Minutes applied. Check storage status.')
  }
  const select = $<HTMLSelectElement>('osCatalog')
  for (const i of [...shop, ...pool]) select.add(new Option(i.category + ' · ' + i.name, i.id))
  $('osIssue').onclick = async () => {
    if (busy || writing || storage === 'LOAD FAILED') return say('osMsg', 'Storage unavailable or busy.')
    const id = select.value,
      n = $<HTMLInputElement>('osQty').valueAsNumber
    const draft = grant(S, id, n)
    if (!draft) return say('osMsg', 'Check quantity and pack limit.')
    say('osMsg', 'Saving…')
    await commitPack(draft, 'ISSUED ' + n + ' × ' + item(id)!.name)
    say('osMsg', receipt)
  }
}

function editText(value: string, limit: number, apply: (text:string) => void, label = 'EDIT') {
  return btn(label, () => {
    const dialog = $('recordEdit') as HTMLDialogElement
    const input = $('recordText') as HTMLInputElement
    input.maxLength = Math.max(limit, value.length)
    input.value = value
    dialog.querySelector('form')!.onsubmit = event => {
      if ((event.submitter as HTMLButtonElement)?.value === 'save' && input.value.trim()) {
        apply(input.value.trim())
        changed()
      }
    }
    dialog.showModal()
  })
}

type AidGroup = keyof typeof aidGroups
let aidGroup: AidGroup = 'MEDICAL'
let reviewing = ''
function aidStatus() {
  const now = Date.now()
  const active = wallet().effects.filter(b => b.start <= now && now < b.end && item(b.id))
    .map(b => {
      const i = item(b.id)!
      return i.name + ' +' + rules.modifier + ' ' + stats(i.effect).join('/') + ' · ' + Math.ceil((b.end-now)/60000) + ' min'
    })
  say('aidStatus',[summary(wallet().condition), ...active].join(' · '))
}
window.setInterval(() => { if (!$('aidGame').closest('[hidden]')) aidStatus() }, 30000)
function renderAid() {
  const e = wallet()
  aidStatus()
  $('trackers').hidden = aidGroup === 'MEDICAL' || aidGroup === 'CHEMS'
  $('aidGame').hidden = aidGroup === 'SURVIVAL TRACKERS'
  setKids('aidCategories', ...(Object.keys(aidGroups) as AidGroup[]).map(group => {
    const tab = btn(group, () => {
      aidGroup = group
      reviewing = ''
      say('aidResult','')
      renderAid()
    })
    tab.setAttribute('aria-pressed',String(group === aidGroup))
    return tab
  }))
  const rows = aidGroups[aidGroup].filter(id => countOf(id)).map(id => {
    const i = item(id)!
    const detail = i.name + ' × ' + countOf(id) + ' · ' + i.description
    const reason = available(S,id,true)
    if (reason) return row(detail + ' · ' + reason,false)
    if (reviewing !== id) return row(detail,false,btn('REVIEW',() => {
      reviewing = id
      say('aidResult','')
      renderAid()
    }))
    const {serial, stock:{week}} = e
    const preview = prepare(S,id,true,serial,week)
    const confirm = btn('CONFIRM USE',async () => {
      if (reviewing !== id || busy || storage === 'LOAD FAILED') return
      if (writing) return say('aidResult','SAVE BUSY · RETRY')
      reviewing = ''
      const draft = prepare(S,id,true,serial,week)
      if (!draft) { renderAid(); say('aidResult','Inventory changed. Review again.'); return }
      say('aidResult','SAVING…')
      await commitPack(draft,'USED ' + i.name)
      say('aidResult',receipt)
    })
    confirm.disabled = busy || !preview || storage === 'LOAD FAILED'
    const after = stats(i.effect).length ? 'Refreshes without stacking' : preview && summary(preview.economy.condition)
    return row(detail + ' → ' + (after || 'Refresh inventory'),false,confirm,btn('CANCEL',() => { reviewing = ''; renderAid() }))
  })
  setKids('aidOwned', ...(rows.length ? rows : [row('No supplies here. Visit the Quartermaster.',false)]))
}
let lastSupply: string | undefined
function renderSupplyHistory() {
  const e = wallet()
  if (lastSupply === e.ledger[0]?.id) return
  lastSupply = e.ledger[0]?.id
  const history = e.ledger.filter(t => t.kind === 'purchase' || t.kind === 'use' || t.result === 'FIELD DROP ×1').map(t =>
    row(new Date(t.time).toLocaleString() + ' · ' + (t.result === 'FIELD DROP ×1' ? 'Found ' : t.kind === 'use' ? 'Used ' : 'Bought ') +
      (item(t.source)?.name ?? t.source) + ' · ' + (t.result ?? t.amount + ' Caps'),false))
  setKids('aidHistory',...history)
}

function renderStorage() {
  $<HTMLButtonElement>('retrySave').disabled = storage === 'LOAD FAILED'
  $<HTMLButtonElement>('rReconnect').disabled = !S.radio || !inEven
  $('storageWarning').textContent = storage === 'LOAD FAILED' ? 'Cannot read your save. Changes are temporary. Restart before editing.'
    : storage === 'SAVE FAILED' ? 'Save failed. Retry before closing the app.' : ''
  $('system').textContent = `v${version} · GPS ${gpsStatus()} · Storage ${storage}`
  $<HTMLInputElement>('radioChk').checked = S.radio
  $('voiceMsgPhone').textContent = voiceState !== 'idle' || Date.now() < voiceUntil ? voiceLog : ''
  $('voiceMode').textContent = S.voice.cloud ? 'ACTIVE · CLOUD / ' + S.voice.preset.toUpperCase() : 'ACTIVE · ANDROID OFFLINE'
  for (const name of ['maps','openai','groq'] as const) {
    const hasKey = !!(S.keys?.[name] || S.lockedKeys?.[name])
    const label = S.keys?.[name] ? 'LEGACY · '+masked(keyFor(name)) : keyFor(name) ? masked(keyFor(name)) : hasKey ? 'LOCKED' : 'EMPTY'
    say(name + 'State', !inEven ? 'EVEN ONLY' : storage === 'SAVE FAILED' ? 'CHECK SAVE' : label)
    const locked = !inEven || storage === 'LOAD FAILED' || busy || writing || voiceState !== 'idle'
    $<HTMLInputElement>(name+'Key').disabled = locked
    const unlock = document.getElementById(name+'Unlock') as HTMLButtonElement | null
    if (unlock) {
      unlock.hidden = !hasKey
      unlock.disabled = locked
      unlock.textContent = S.keys?.[name] ? 'ENCRYPT' : 'UNLOCK'
    }
    $<HTMLButtonElement>(name+'Save').disabled = locked
    $<HTMLButtonElement>(name+'Remove').disabled = locked || !hasKey
  }
  $('saveState').textContent = `${inEven ? 'EVEN' : 'LOCAL'} / ${storage}`
}

function renderPhone() {
  renderLibrary()
  renderSuit()
  if(inEven) {
    $<HTMLInputElement>('osCompass').checked=S.compass
    $<HTMLInputElement>('osOverlay').checked=S.overlay
    $<HTMLInputElement>('osRadio').checked=S.radio
  }
  renderShop()
  refreshClocks()
  renderCharacter()
  renderStorage()
  say('mapMode',layer() === 'streets' ? S.turnsOnly ? 'G2 · STATUS ONLY' : 'G2 · LOCAL STREETS' : S.turnsOnly ? 'G2 · TURNS ONLY' : 'G2 · ROUTE + TURNS')
  $('voiceKeyState').textContent = !inEven ? 'Open in Even for microphone access and transcription. Browser entries stay here.' : speechKey() ? 'A speech-to-text key is saved on this phone.' : 'No speech-to-text key saved yet.'
  const pairState = $('pairState')
  if (!inEven) pairState.textContent = 'Open in Even to pair ROB-CO Link.'
  else if (!S.helperKey) pairState.textContent = 'No ROB-CO Link paired'
  else if (wsState === 'open') pairState.textContent = 'ROB-CO Link connected'
  else pairState.textContent = `${helperVerified === false ? 'Code saved; helper HTTP check failed' : 'Code saved'} · ${bridgeProblem || (S.radio ? 'bridge not connected' : 'RADIO disabled')}`
  $<HTMLButtonElement>('torchBtn').disabled = !inEven || torchBusy
  $<HTMLButtonElement>('unpair').disabled = !!torch || torchBusy || !S.helperKey
  $<HTMLButtonElement>('pair').disabled = !inEven || !!torch || torchBusy
  $('torchBtn').textContent = torch ? 'TURN FLASHLIGHT OFF' : 'TURN FLASHLIGHT ON'
  $('torchMsg').textContent = torchMsg.toLowerCase()
  $('hideBtn').textContent = hidden ? 'SHOW GLASSES DISPLAY' : 'HIDE GLASSES DISPLAY'
  $<HTMLInputElement>('overlayChk').checked = S.overlay
  $<HTMLInputElement>('compassChk').checked = S.compass
  $('battNote').textContent = `${phoneBatteryNote}${glassesBattery != null ? ` · Glasses: ${glassesBattery}%${glassesCharging ? " CHG" : glassesWearing ? " ON" : ""}` : ''}${accessory ? ` · Other device: ${accessory.battery ?? '--'}%` : ''}`
  $('build').textContent = 'v' + version
  $('deviceState').textContent = !inEven ? 'BROWSER ONLY' : created !== 0 ? 'HUD UNAVAILABLE'
    : deviceLink === 'connected' ? 'G2 CONNECTED' : deviceLink === 'disconnected' ? 'G2 OFFLINE'
    : deviceLink === 'connecting' ? 'CONNECTING' : deviceLink === 'connectionFailed' ? 'LINK FAILED' : 'EVEN APP'

  $('level').textContent = 'LVL ' + level()
  $('caps').textContent = S.caps + ' CAPS'
  $<HTMLMeterElement>('xp').value = S.xp % 100
  $('xpText').textContent = S.xp % 100 + '/100'
  $('questCount').textContent = activeQuests().length + ' OPEN'
  $('emptyQuests').hidden = S.quests.length !== 0

  setKids('questList', ...[...S.quests].sort((a, b) => Number(a.done) - Number(b.done)).map(questRow))
  setKids('perkList', ...S.perks.map(p =>
    row(`${p.name} (${perkStreak(p)}d)`, perkDoneToday(p),
      btn(perkDoneToday(p) ? 'UNDO' : 'DONE', () => togglePerk(p.id)), btn('X', () => deletePerk(p.id)))))

  setKids('special', ...SPECIAL_FULL.map((name, i) => {
    const li = row(`${SPECIAL[i]} ${name}`+(bonus(wallet(),SPECIAL[i])?" (+" + rules.modifier + ")":""), false, btn('−', () => setSpecial(i, S.special[i] - 1)))
    const v = document.createElement('span'); v.className = 'val'; v.textContent = String(S.special[i])
    li.append(v, btn('+', () => setSpecial(i, S.special[i] + 1)))
    return li
  }))

  setKids('noteList', ...notesSorted().map(n =>
    row(n.text, n.done, editText(n.text,80,v => n.text = v), btn(n.done ? 'UNDO' : 'DONE', () => toggleNote(n.id)), btn('X', () => deleteNote(n.id)))))

  const gt = gearTotals()
  $('gearTotals').textContent = `Carrying ${fmtWt(gt.packedOz)} (${gt.nPacked}/${gt.n} packed) · everything ${fmtWt(gt.totalOz)}`
  setKids('gearList', ...S.gear.map(g =>
    row(`${g.name} · ${fmtWt(g.oz)}`, g.packed, btn(g.packed ? 'UNPACK' : 'PACK', () => toggleGear(g.id)), btn('X', () => deleteGear(g.id)))))

  setKids('shopLists', ...S.lists.map(l => {
    const box = document.createElement('div'); box.className = 'shop'
    const h = document.createElement('div'); h.className = 'row'
    const t = document.createElement('strong'); t.className = 't'; t.textContent = `${l.name} (${listLeft(l)} left)`
    h.append(t, editText(l.name,24,v => l.name = v), btn('DEL LIST', () => deleteList(l.id)))
    const ul = document.createElement('ul')
    for (const it of l.items) {
      const label = it.state === 'open' ? 'OPEN' : it.state === 'bought' ? 'BOUGHT' : 'MISSING'
      ul.append(row(it.text, it.state === 'bought', editText(it.text,40,v => it.text = v), btn(label, () => cycleShopItem(l.id, it.id)), btn('X', () => deleteShopItem(l.id, it.id))))
    }
    box.append(h, ul, entryRow(`shop-${l.id}`, 'Add item', text => addShopItem(l.id, text)))
    return box
  }))

  renderSupplyHistory()
  if (!$('aidCategories').closest('section')?.hidden) renderAid()
  setKids('aidList', ...S.aid.map(a =>
    row(`${a.name} · ${aidCount(a)}/${a.target} today`, aidCount(a) >= a.target,
      editText(a.name,24,v => a.name = v),
      btn('GOAL −', () => { a.target = Math.max(1,a.target-1); changed() }),
      btn('GOAL +', () => { a.target = Math.min(99,a.target+1); changed() }),
      btn('+1', () => bumpAid(a.id)), btn('X', () => deleteAid(a.id)))))

  if (weather && $('forecastPanels').dataset.at !== String(weather.at)) {
    const panel = fieldPanel(weather)
    const report = weather
    setKids('forecastPanels', ...['NOW · °F','NEXT 6 HOURS · °F / RAIN','FIELD OUTFIT'].map((label, page) => {
      const box = document.createElement('figure')
      const title = document.createElement('figcaption')
      title.textContent = label
      const canvas = document.createElement('canvas')
      canvas.width = 288
      canvas.height = 114
      drawFieldPanel(canvas.getContext('2d')!,page,panel)
      box.append(title,canvas)
      if (page === 2) box.append(outfit(report).text)
      if (page === 1) for (const d of report.days) {
        const line = document.createElement('div')
        line.textContent = d.label + ' · ' + wxText(d.code) + ' · ' + Math.round(d.lo) + '–' + Math.round(d.hi) + '°F'
        box.append(line)
      }
      return box
    }))
    $('forecastPanels').dataset.at = String(weather.at)
  }
  $('wxState').textContent = weather
    ? `${Math.round(weather.temp)}F (feels ${Math.round(weather.feels)}F), ${wxText(weather.code)}, rain chance next 6h ${weather.popNext6}%. Updated ${fmtDue(weather.at)}.`
    : wxState === 'loading' ? 'Fetching weather…' : wxState === 'nolocation' ? 'No location fix. Allow location for the app and try again.'
    : wxState === 'error' ? 'Weather fetch failed (network or whitelist). Try again.' : 'Not fetched yet. Opens automatically on the APPAREL section.'

  {
    const from = dayStart(Date.now()), to = addDays(from, 14)
    const rows: { t: number; ev: CalEvent }[] = []
    for (const ev of S.events) for (const t of occurrences(ev, from, to)) rows.push({ t, ev })
    rows.sort((a, b) => a.t - b.t)
    const imported = S.events.filter(e => e.src === 'ics').length
    $('evCount').textContent = `${S.events.length} events stored (${imported} imported). Showing the next 14 days.`
    setKids('evList', ...rows.slice(0, 40).map(({ t, ev }) => {
      const d = new Date(t)
      const when = `${DOW3[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${ev.allDay ? 'all day' : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`}`
      return row(`${when} · ${ev.title}${ev.rrule ? ' (repeats)' : ''}${ev.src === 'ics' ? ' [imported]' : ''}`, !!ev.done,
        ...(ev.src === 'manual' ? [btn('X', () => deleteEvent(ev.id))] : []))
    }))
  }

  renderPlaces()
  setKids('wpList', ...S.waypoints.map(w => {
    const i = wpInfo(w)
    return row(`${w.id === S.trackedId ? '★ ' : ''}${w.name} #${w.id} · ${w.lat},${w.lng} ${fix ? `· ${i.dist} ${i.dir}` : ''}`, false,
      btn('PREVIEW', () => say('mapMsg',choosePlace(w,'markers'))),
      btn(w.id === S.trackedId ? 'UNTRACK' : 'TRACK', () => { S.trackedId = w.id === S.trackedId ? null : w.id; changed() }),
      btn('X', () => deleteWaypoint(w.id)))
  }))

  renderRadioPhone()
}

function renderRadioPhone() {
  renderRouteRadio()
  const idle = !media || (!media.sourceApp && (!media.title || media.title === 'No Track'))
  for (const id of ['rPlay','rNext','rPrev','rBack','rFwd','rVd','rVu']) {
    $<HTMLButtonElement>(id).disabled = wsState !== 'open'
  }
  $('radioState').textContent = !inEven ? 'Open in Even to use ROB-CO Link.' : !S.helperKey ? 'Pair ROB-CO Link in UTILITIES first.' : !S.radio ? 'Disabled. Enable to connect to ROB-CO Link.' : wsState === 'open'
    ? `Connected to ROB-CO Link${media?.version ? ` v${media.version}` : ''}${media?.sourceApp ? ` · player: ${media.sourceApp}` : ''}`
    : wsState === 'connecting' ? 'Connecting to ROB-CO Link…'
    : 'Not connected. Open ROB-CO Link and start the bridge.'
  $('radioNow').textContent = wsState === 'open' && !idle
    ? `${media!.isPlaying ? 'ON AIR' : 'PAUSED'} · ${media!.sourceApp || 'MEDIA PLAYER'}: ${media!.title}${media!.artist && media!.artist !== 'Unknown Artist' ? ' - ' + media!.artist : ''} (${clockMs(mediaPosition())}${media!.duration ? ' / ' + clockMs(media!.duration) : ''})${media!.volume != null ? ` · volume ${media!.volume}%` : ''}`
    : wsState === 'open' ? 'Nothing playing.' : ''
}

const routeInput = $<HTMLInputElement>('destination')
let travelMode: TravelMode = 'driving'
const routeLink = $<HTMLAnchorElement>('directions')
function prepareRoute(place: string, travel = travelMode) {
  resetPlace()
  routeInput.value = place.trim()
  clearRoute()
  travelMode = travel
  for (const el of document.querySelectorAll<HTMLElement>('[data-travel]')) el.setAttribute('aria-pressed', String(el.dataset.travel === travel))
  routeLink.hidden = !routeInput.value
  if (routeInput.value) routeLink.href = directionsUrl(routeInput.value, travel)
  else routeLink.removeAttribute('href')
}
routeInput.oninput = () => {
  resetPlace()
  clearRoute()
  routeLink.hidden = !routeInput.value.trim()
  routeLink.href = directionsUrl(routeInput.value, travelMode)
}
for (const el of document.querySelectorAll<HTMLButtonElement>('[data-travel]'))
  el.onclick = () => { if (el.dataset.travel !== travelMode) prepareRoute(routeInput.value, el.dataset.travel as TravelMode) }
routeLink.onclick = ev => {
  if(inEven && S.helperKey) {
    ev.preventDefault()
    const args=encodeURIComponent(JSON.stringify({destination:routeInput.value,mode:travelMode}))
    void helper('/navigate',S.helperKey,args).then(r=>say('handoff',r?.message||'Helper unavailable. Try browser link.'))
  }
  const fallback=$<HTMLAnchorElement>('browserRoute')
  fallback.href=routeLink.href
  fallback.hidden=false
  if(S.rememberPlaces)S.recentPlaces = remember(S.recentPlaces ?? [], routeInput.value)
  setTab(T.MAP)
  mapPage = 'navigator'
  changed()
  void syncLocation()
}
$('favorite').onclick = () => {
  const place = routeInput.value.trim()
  if (!place) return say('navMsg','Enter a destination first.')
  S.favorites = remember(S.favorites ?? [], place)
  changed()
}
$('clearRecent').onclick = () => { S.recentPlaces = []; changed() }
function renderPlaces() {
  $('clearRecent').hidden = !S.recentPlaces?.length
  for (const key of ['favorites','recentPlaces'] as const) {
    setKids(key, ...(S[key] ?? []).map(place => row(place, false,
      btn('USE', () => say('navMsg',choosePlace(place,key))),
      ...(key === 'recentPlaces' ? [btn('★', () => { S.favorites = remember(S.favorites ?? [], place); changed() })] : []),
      btn('X', () => {
        S[key] = S[key]?.filter(p => p !== place)
        changed()
      }))))
  }
}
$('speakPlace').onclick = async () => {
  if (voiceState !== 'idle') return
  const key = S.helperKey
  if (!key || !inEven) return say('navMsg','Pair ROB-CO Link and enable offline voice.')
  setVoiceState('offline')
  say('navMsg','Opening phone mic…')
  try {
    const result = await listenOffline(path => helper(path,key), () => say('navMsg','LISTENING · Say a destination'))
    if (key !== S.helperKey) return

    prepareRoute(result.text.slice(0,180))
    say('navMsg',result.uncertain?'Check the spelling before starting.':'Check destination, then start.')
  } catch (error) { say('navMsg',(error as Error).message) }
  finally { setVoiceState('idle') }
}
const road = new RoadMap($<HTMLIFrameElement>('road'), (msg) => {
  say('roadStatus', msg)
  $('roadScale').hidden = !road.ready
  if(!road.ready && msg && $('road').hidden)say('routeStatus',msg)
  if(road.ready)phoneFrame=''
})
const projection = $<HTMLSelectElement>('projection')
projection.value = tilted() ? '3d' : '2d'
projection.onchange = () => {
  S.view = projection.value === '3d' ? '3d' : '2d'
  changed()
  renderMapPanel()
}
const selector = $<HTMLSelectElement>('provider')
for (const [id, p] of Object.entries(providers))
  selector.add(new Option(p.name + (['tomtom', 'maptiler'].includes(id) ? ' · unavailable' : ''), id))
function providerUI() {
  const id = (selector.value = selectedProvider())
  const info = sourceInfo()
  say('boxState', boxToken ? masked(boxToken) : S.lockedBox ? 'LOCKED' : 'EMPTY')
  $('atlasOpt').hidden = id !== 'mapbox'
  $<HTMLInputElement>('useAtlas').checked = !!S.boxAtlas
  $('atlasProof').hidden = !atlas.length
  $<HTMLSelectElement>('roadSource').value = S.roadSource!
  $<HTMLSelectElement>('roadHost').value = roadHost()
  $<HTMLInputElement>('roadConsent').checked = !!S.allowRoads
  $<HTMLInputElement>('roadLight').checked = !!S.roadLight
  $('onlineRoads').hidden = S.roadSource !== 'auto'
  $('dropAtlas').hidden = !imported.length
  roadStatus()
  $('osrmHelp').hidden = !localMap()
  $('osmConfig').hidden = layer() === 'off'
  $('googleSetup').hidden = id !== 'google' && id !== 'mapbox'
  $('boxUnlock').hidden = !S.lockedBox
  $('boxRemove').hidden = !boxToken && !S.lockedBox
  $('rerouteOpt').parentElement!.hidden = id !== 'mapbox' && id !== 'osm'
  say(
    'providerStatus',
    (setupIssue() ||
      (id === 'osm'
        ? 'OSRM · verified only on route request.'
        : 'Credential set · access checked on request.')) +
      ' ' +
      info.detail,
  )
  say('providerShortcut', info.name + ' · SETTINGS')
  say('sourceLimit', info.detail)
  say('atlasState', atlas.length ? atlas.length + (autoRoads() ? ' nearby roads' : ' local roads loaded') : S.roadSource==='file' ? 'Choose a GeoJSON file' : '')
  $('mapMode').hidden = layer() === 'off'
  $('osmCredit').hidden = layer() === 'off'
  $('localRoad').hidden = !localMap() || (!atlas.length && !route)
  $('roadScale').hidden = localMap() ? !atlas.length && !route : !road.ready && !(S.boxAtlas && id === 'mapbox' && atlas.length)
  $<HTMLButtonElement>('routePreview').disabled = id === 'maptiler' || id === 'tomtom'
  $<HTMLButtonElement>('startRoute').disabled = !inEven || id === 'maptiler' || id === 'tomtom'
  $<HTMLButtonElement>('connectRoad').disabled = !inEven || id === 'maptiler' || id === 'tomtom'
}
selector.onchange = () => {
  if (liveRoute()) {
    selector.value = selectedProvider()
    return say('providerNotice', 'Stop active guidance before switching providers.')
  }
  road.close()
  clearRoute()
  directions = ''
  nearby.stop()
  S.mapProvider = preference(selector.value, false)
  say('providerNotice', 'Source changed · preview again before starting.')
  phoneFrame = ''
  providerUI()
  changed()
  renderMapPanel()
}
$('returnPlace').onclick = returnToList
$('providerShortcut').onclick = () => openPhone('SYSTEM', 'MAPS')
$('googleSetup').onclick = () => openPhone('SYSTEM', 'API MANAGER')
$('manualPlan').hidden = inEven
$('manualOrigin').oninput = clearRoute
$('toNavigator').onclick = () => {
  openPhone('MAP', 'NAVIGATOR')
  renderMapPanel()
}
for (const [id, key] of [
  ['historyOpt', 'rememberPlaces'],
  ['rerouteOpt', 'autoReroute'],
] as const) {
  const el = $<HTMLInputElement>(id)
  el.checked = !!S[key]
  el.onchange = () => {
    S[key] = el.checked
    changed()
  }
}
let editingToken = false
async function tokenAction(action: 'set' | 'unlock' | 'remove') {
  if (editingToken || liveRoute()) return say('boxResult', 'Finish the current operation first.')
  if (action === 'remove' && !confirm('Remove Mapbox access? Phone map, search and routes will stop.')) return
  const field = $<HTMLInputElement>('boxToken'),
    pass = $<HTMLInputElement>('boxPass')
  const secret = pass.value
  const token = field.value.trim()
  field.value = pass.value = ''
  editingToken = true
  try {
    if (action === 'set' && !/^pk\.[\w.-]+$/.test(token))
      return say('boxResult', 'Use a public pk. token only.')
    if (action === 'set' && secret && secret.length < 12)
      return say('boxResult', 'Use at least 12 characters.')
    const next =
      action === 'remove' ? '' : action === 'unlock' ? await unlockToken(S.lockedBox!, secret) : token
    const record =
      action === 'set' && secret
        ? await lockToken(next, secret)
        : action === 'unlock'
          ? S.lockedBox
          : undefined
    if (liveRoute()) return say('boxResult', 'Stop guidance first.')
    if (selectedProvider() === 'mapbox') {
      road.close()
      clearRoute()
    }
    if (action === 'set' && S.lockedBox && !record && !confirm('Replace the encrypted token with session-only access?')) return
    say('mapboxProbe','')
    boxToken = next
    S.lockedBox = record
    providerUI()
    await save()
    say(
      'boxResult',
      storage === 'LOAD FAILED' || storage === 'SAVE FAILED'
        ? 'Storage unavailable. Check before closing.'
        : !next
          ? 'Token removed.'
          : record
            ? 'Unlocked · encrypted on disk.'
            : 'Session only · no saved token.',
    )
  } catch {
    say('boxResult', 'Check passphrase and Web Crypto availability.')
  } finally {
    editingToken = false
  }
}
$('boxSet').onclick = () => void tokenAction('set')
$('boxUnlock').onclick = () => void tokenAction('unlock')
$('boxRemove').onclick = () => void tokenAction('remove')
$('useAtlas').onchange = () => {
  nearby.stop()
  S.boxAtlas = $<HTMLInputElement>('useAtlas').checked
  providerUI()
  changed()
}
const hostPicker = $<HTMLSelectElement>('roadHost')
for (const url of endpoints) hostPicker.add(new Option(new URL(url).host,url))
function switchRoads(clear=false) {
  nearby.stop(clear)
  setAtlas(S.roadSource==='file' ? imported : autoRoads() ? nearby.roads ?? noRoads : noRoads)
  changed()
}
hostPicker.onchange = () => {
  S.roadHost = hostPicker.value
  S.allowRoads = false
  switchRoads(true)
}
$('roadSource').onchange = () => {
  S.roadSource=$<HTMLSelectElement>('roadSource').value as Save['roadSource']
  switchRoads()
}
$('roadConsent').onchange = () => {
  S.allowRoads=$<HTMLInputElement>('roadConsent').checked
  switchRoads(!S.allowRoads)
}
$('roadLight').onchange = () => {
  S.roadLight=$<HTMLInputElement>('roadLight').checked
  switchRoads()
}
$('clearRoads').onclick = () => {
  S.allowRoads=false
  switchRoads(true)
}
function setAtlas(data: Street[]) {
  atlas = data
  if (data.length) {
    const canvas = $<HTMLCanvasElement>('atlasSample')
    schematic(canvas.getContext('2d')!, undefined, data[0].path[0], '2d', null, 420, undefined, data, false)
  }
  phoneFrame = ''
  ++atlasVersion
  providerUI()
  renderMapPanel()
  void render()
}
$('atlas').onchange = async () => {
  const input = $<HTMLInputElement>('atlas')
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  try {
    if (file.size > 6000000) throw Error()
    imported = streets(await file.text())
    S.roadSource='file'
    switchRoads()
    say('providerNotice', 'Local atlas loaded.')
  } catch {
    say('providerNotice', 'Check GeoJSON format, size and highway tags. Previous atlas retained.')
  }
}
$('dropAtlas').onclick = () => { imported=[]; switchRoads() }
$('connectRoad').onclick = () => {
  showMap()
  if (setupIssue()) return say('roadStatus', setupIssue())
  if (localMap())
    return say('roadStatus', roadStatus())
  if (!fix || !fresh()) return say('roadStatus', 'Wait for GPS and retry.')
  if (road.ready) return road.recenter()
  road.connect(providerKey()!, origin(fix), undefined, selectedProvider() === 'mapbox')
}
function zoomMap(level: 12 | 17) {
  if (!localMap() && road.ready) road.zoom(level)
  mapScale = level === 12 ? 4 : 1
  phoneFrame = ''
  renderMapPanel()
}
function localDestination() {
  try {
    return coordinates(routeInput.value)
  } catch {
    return undefined
  }
}
function drawAtlas(pos: AppLocation | null) {
  const canvas = $<HTMLCanvasElement>('localRoad')
  canvas.hidden = !localMap() || (!atlas.length && !route)
  if (canvas.hidden) return
  const end = localDestination()
  const center = pos ? origin(pos) : (previewOrigin ?? end ?? atlas[0]?.path[0])
  if (!center) return
  const key =
    frameKey(pos ?? ({ latitude: center.lat, longitude: center.lng } as AppLocation)) +
    ':' +
    mapScale +
    ':' +
    !!pos +
    ':' +
    routeInput.value
  if (key === phoneFrame || (phoneFrame && Date.now() - lastPhoneDraw < 450)) return
  phoneFrame = key
  lastPhoneDraw = Date.now()
  schematic(
    canvas.getContext('2d')!,
    route,
    center,
    tilted() ? '3d' : '2d',
    direction(),
    radius() * mapScale,
    progress,
    atlas,
    !!pos,
    end,
    roadLight(),
  )
}

function togglePlot() {
  if (layer() === 'off') return voiceSay('G2 MAP UNAVAILABLE')
  S.turnsOnly = !S.turnsOnly
  changed()
}

$('mapMode').onclick = togglePlot
$('cityRoads').onclick = () => zoomMap(17)
$('highways').onclick = () => zoomMap(12)
$('recenter').onclick = () => {
  showMap()
  mapScale=1
  road.recenter()
  phoneFrame = ''
}
$('routePlayer').onclick = () => openPanel(!panelOpen)
for (const [name,command] of navigationActions(true,true).slice(1))
  $('routeActions').append(btn(name,()=>routeCommand(command)))
function renderMapPanel() {
  refreshRoads()
  renderRouteRadio()
  if (document.hidden || routeInput.closest('section')?.hidden) return
  const pos = !hidden && !stopped && fresh() ? fix : null
  const heading = direction()
  $('speed').textContent = mph(pos?.speed) + ' MPH'
  say(
    'signal',
    stopped
      ? 'MAP STOPPED'
      : (weakFix
          ? 'GPS WEAK'+(fix?' · last fix '+Math.floor((Date.now()-fixTime)/1000)+'s ago':'')
          : pos
            ? 'GPS ' + (pos.accuracy != null ? '±' + Math.round(pos.accuracy) + ' m' : 'accuracy unknown')
            : fix && !fresh()
              ? 'GPS STALE · '+Math.floor((Date.now()-fixTime)/1000)+'s'
              : 'GPS ' + gpsStatus()) +
          ' · ' +
          (heading == null
            ? 'NO HEADING · NORTH UP'
            : (magnetic() != null ? 'MAG ' : 'COURSE ') + compass(heading)),
  )
  const fallback = selectedProvider()==='google' && !fromList && !stopped && !route && fieldFresh() ? directions : ''
  const current = navigating && pos && tab === T.MAP ? progress : undefined
  say('turnArrow', current ? turnArrow(current.instruction) : '◇')
  say('thenTurn', current?.then ? 'Then  ' + current.then : '')
  say(
    'turn',
    route
      ? navigating
        ? guide().join(' · ')
        : 'Preview · ' + activePlace
      : fallback || (routeInput.value ? 'Destination · '+routeInput.value : 'Select a destination to start.'),
  )
  $('credit').hidden = localMap() || !(route || fallback)
  say('credit',sourceInfo().credit)
  $('localRoad').hidden=!localMap()||(!atlas.length&&!route)
  if(localMap()){
    $('roadScale').hidden=$('localRoad').hidden
    return drawAtlas(pos)
  }
  const key = pos ? frameKey(pos)+':'+road.ready : 'unavailable:'+road.ready
  if (key === phoneFrame || (pos && Date.now() - lastPhoneDraw < 450)) return
  phoneFrame = key
  lastPhoneDraw = Date.now()
  road.move(pos ? origin(pos) : null, tilted(), heading)

}
$('routePreview').onclick = () => void requestRoute(routeInput.value, travelMode, true)
$('startRoute').onclick = () => void requestRoute(routeInput.value, travelMode)
$('clearRoute').onclick = () => {
  stopped = true
  clearRoute()
  road.close()
  say('mapTiming', '')
  void syncLocation()
}
$('mapHud').onclick = showMap
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    nearby.stop()
    pendingPreview=false
    bootSkip=true
    void stopMotion()
    routeRequest?.abort()
    if (!liveRoute()) { fix = null; progress = undefined }
    phoneHeading = null
    course = null
    phoneFrame = ''
  }
  syncBridgeVisibility()
  void syncLocation()
  scheduleTick(0)
  renderMapPanel()
  void render()
})

let imuStarting = false
let imuActive = false
let imuTimeout = 0
async function stopMotion() {
  clearTimeout(imuTimeout)
  if (!imuActive) return
  imuActive = false
  try { await bridge.imuControl(false) } catch { say('motion','Unable to stop IMU. Close the app.') }
}
$('testMotion').onclick = async () => {
  if (imuActive || imuStarting || !inEven || !power().display) return
  imuStarting = true
  say('motion','Waiting for G2 motion data…')
  try { imuActive = await bridge.imuControl(true, ImuReportPace.P500) } catch { imuActive = false }
  imuStarting = false
  if (!power().display || $('testMotion').closest('section')?.hidden) return stopMotion()
  if (!imuActive) return say('motion','G2 motion stream unavailable.')
  imuTimeout = window.setTimeout(() => { void stopMotion() }, 10000)
}
window.addEventListener('pagehide', () => { void stopMotion() })
async function cameraAction(action: string) {
  if (!inEven) return
  if (torch || torchBusy) return voiceSay('TURN OFF FLASHLIGHT FIRST')
  if (action === 'close') return voiceSay('CLOSE NATIVE CAMERA ON PHONE')
  const message = !S.helperKey ? 'PAIR ROB-CO LINK FIRST'
    : (await helper('/camera/' + action))?.message?.toUpperCase() || 'CHECK ROB-CO LINK'
  say('cameraMsg', message)
  voiceSay(message)
}

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-camera]')) {
  b.disabled = !inEven
  b.onclick = () => { void cameraAction(b.dataset.camera!) }
}

$('findPhone').onclick = () => { void findPhone() }
$('pair').onclick = async () => {
  const input = $<HTMLInputElement>('pairCode')
  const key = input.value.trim().toLowerCase()
  if (!mediaBridgeKeyAccepted(key)) { say('utilMsg', 'Enter the 12-character code shown in ROB-CO Link.'); return }
  const reply = await helper('/status', key)
  if (torch || torchBusy) {
    say('utilMsg', 'Turn off the phone light before pairing.')
    return
  }
  helperVerified = reply?.version === 2 && (reply.app === 'robco-link' || reply.app === 'torchbridge')
  if (!helperVerified) {
    bridgeProblem = 'No valid HTTP status response; same phone and service required'
    say('utilMsg', 'Pairing failed: no valid response from ROB-CO Link. Confirm the helper is running on this phone and retry.')
    renderPhone()
    return
  }
  bridgeProblem = ''
  input.value = ''
  forgetMail()
  S.helperKey = key
  if (S.radio) enableRadio(true)
  say('utilMsg', reply?.torch ? 'Code verified; LED available.' : 'Code verified; no LED detected.')
  changed()
}
$('unpair').onclick = () => {
  forgetMail()
  S.helperKey = ''
  helperVerified = null
  enableRadio(false)
  say('utilMsg', 'Code removed. RADIO disconnected.')
}
window.addEventListener('pagehide', () => { if (torch) void setTorch(false) })
$('torchBtn').onclick = () => { void setTorch(!torch) }
$('hideBtn').onclick = () => { hidden = !hidden; void syncLocation(); render(); renderPhone() }
$<HTMLInputElement>('overlayChk').onchange = e => { S.overlay = (e.target as HTMLInputElement).checked; changed() }
$<HTMLInputElement>('compassChk').onchange = e => { S.compass = (e.target as HTMLInputElement).checked; changed(); void syncLocation() }
$('questForm').onsubmit = e => {
  e.preventDefault()
  const i = $<HTMLInputElement>('questIn'), m = $<HTMLInputElement>('questMain')
  const d = $<HTMLInputElement>('questDue')
  const due = d.value ? new Date(d.value).getTime() : null
  if (!i.value.trim()) { i.focus(); return }
  $<HTMLDetailsElement>('dueOptions').open = false
  addQuest(i.value, m.checked, due && Number.isFinite(due) ? due : null); i.value = ''; m.checked = false; d.value = ''
}
$('perkAdd').onclick = () => { const i = $<HTMLInputElement>('perkIn'); addPerk(i.value); i.value = '' }
$('noteAdd').onclick = () => { const t = $<HTMLInputElement>('noteIn'); addNote(t.value); t.value = '' }
$('gearAdd').onclick = () => {
  const n = $<HTMLInputElement>('gearName'), w = $<HTMLInputElement>('gearWt'), u = $<HTMLSelectElement>('gearUnit')
  const oz = parseFloat(w.value) * UNIT_OZ[u.value as keyof typeof UNIT_OZ]
  if (!n.value.trim() || !Number.isFinite(oz)) { say('gearMsg', 'Enter a name and a weight.'); return }
  addGear(n.value, oz); n.value = ''; w.value = ''; say('gearMsg', '')
}
$<HTMLSelectElement>('gearPreset').onchange = e => {
  const sel = e.target as HTMLSelectElement, p = GEAR_PRESETS[Number(sel.value)]
  if (!p) return
  $<HTMLInputElement>('gearName').value = p.name; $<HTMLInputElement>('gearWt').value = String(p.oz)
  $<HTMLSelectElement>('gearUnit').value = 'oz'; sel.value = ''
}
$('listAdd').onclick = () => { const n = $<HTMLInputElement>('listName'); addList(n.value); n.value = '' }
$('aidAdd').onclick = () => {
  const n = $<HTMLInputElement>('aidName'), t = $<HTMLInputElement>('aidTarget')
  addAid(n.value, parseFloat(t.value) || 1); n.value = ''; t.value = ''
}
$('evAdd').onclick = () => {
  const t = $<HTMLInputElement>('evTitle'), a = $<HTMLInputElement>('evStart'), b = $<HTMLInputElement>('evEnd')
  const all = $<HTMLInputElement>('evAllDay'), rp = $<HTMLSelectElement>('evRepeat')
  const st = a.value ? new Date(a.value).getTime() : NaN
  if (!t.value.trim() || !Number.isFinite(st)) { say('evMsg', 'Enter a title and a start date.'); return }
  addEvent(t.value, st, b.value ? new Date(b.value).getTime() : null, all.checked, rp.value)
  t.value = ''; a.value = ''; b.value = ''; all.checked = false; rp.value = ''; say('evMsg', '')
}
$('icsImport').onclick = async () => {
  const f = $<HTMLInputElement>('icsFile').files?.[0]
  const ta = $<HTMLTextAreaElement>('icsText')
  let text = ta.value
  try { if (f) text = await f.text() } catch { say('icsMsg', 'Could not read that file. Paste its text below instead.'); return }
  if (!text.trim()) { say('icsMsg', 'Choose a .ics file or paste its text first.'); return }
  const n = importICS(text)
  say('icsMsg', n ? `Imported ${n} events. Importing again replaces the previous import.` : 'No events found in that text.')
  if (n) { ta.value = ''; $<HTMLInputElement>('icsFile').value = '' }
}
$('icsClear').onclick = () => say('icsMsg', `Removed ${clearImported()} imported events.`)
$('voiceRun').onclick = () => { const i = $<HTMLInputElement>('voiceCmd'); runVoiceText(i.value); i.value = '' }
$<HTMLInputElement>('voiceCmd').onkeydown = e => { if (e.key === 'Enter') $('voiceRun').click() }
$('voiceSave').onclick = () => {
  if (voiceState !== 'idle') return
  S.voice.cloud = $<HTMLInputElement>('cloudOptIn').checked
  const preset = $<HTMLSelectElement>('voiceProv').value as 'openai' | 'groq'
  S.voice.preset = preset
  S.voice.source = $<HTMLSelectElement>('voiceSrc').value as 'glasses' | 'phone'
  const r = parseInt($<HTMLInputElement>('voiceRate').value, 10); S.voice.rate = Number.isFinite(r) && r >= 8000 && r <= 48000 ? r : 16000
  void save(); voiceSay('VOICE SETTINGS APPLIED')
}
const cloudOptIn = $<HTMLInputElement>('cloudOptIn')
cloudOptIn.checked = !!S.voice.cloud
function showProvider() {
  $('cloudSettings').hidden = !cloudOptIn.checked
  $('offlineSetup').hidden = cloudOptIn.checked
}
cloudOptIn.onchange = showProvider
showProvider()
$('voiceTalk').onclick = () => { void startVoice() }
$('voiceWeb').onclick = () => webSpeech()
$<HTMLSelectElement>('voiceProv').value = S.voice.preset
$<HTMLSelectElement>('voiceSrc').value = S.voice.source
$<HTMLInputElement>('voiceRate').value = String(S.voice.rate)
$('wxRefresh').onclick = () => { void fetchWeather() }
$('noteImport').onclick = () => {
  const ta = $<HTMLTextAreaElement>('noteBulk')
  const n = importNotes(ta.value)
  say('noteMsg', n ? `Imported ${n} note${n === 1 ? '' : 's'}.` : 'Nothing to import.'); if (n) ta.value = ''
}
$('wpAdd').onclick = () => {
  const n = $<HTMLInputElement>('wpName'), c = $<HTMLInputElement>('wpCoords')
  const p = parseCoords(c.value)
  if (!p) { say('mapMsg', 'Could not find coordinates. Use "lat,lng" or a full Google Maps link (short maps.app.goo.gl links are not supported).'); return }
  addWaypoint(n.value, p.lat, p.lng); n.value = ''; c.value = ''; say('mapMsg', '')
}
$('wpHere').onclick = async () => { say('mapMsg', (await markHere()) ? '' : 'No location fix. Check the location permission and try again outdoors.') }
for (const [id, cmd] of [['rPrev', 'prev'], ['rPlay', 'play_pause'], ['rNext', 'next'], ['rBack', 'seek_backward:10'],
  ['rFwd', 'seek_forward:10'], ['rVd', 'vol_down'], ['rVu', 'vol_up']] as const) {
  $(id).onclick = () => { if (!sendCmd(cmd)) say('radioMsg', 'ROB-CO LINK NOT CONNECTED.'); else say('radioMsg', '') }
}
$('rReconnect').onclick = () => enableRadio(true)
$<HTMLInputElement>('radioChk').onchange = e => enableRadio((e.target as HTMLInputElement).checked)
$('retrySave').onclick = () => { void save() }
const credentialIds = ['maps','openai','groq'] as const
let keyBusy = false
const keyPass = $<HTMLInputElement>('keyPass')
const keysBlocked = () => !inEven || storage === 'LOAD FAILED' || voiceState !== 'idle' || busy || writing
for (const name of credentialIds) {
  const input = $<HTMLInputElement>(name + 'Key')
  const apply = async (action:'save'|'unlock'|'remove') => {
    if (keysBlocked() || keyBusy) return say('keyResult','Storage or service busy. Retry when idle.')
    const service = registry[name]
    const remove = action === 'remove'
    if (remove && !confirm('Remove '+service.name+' access? This disables '+service.feature+'.')) return
    const value = action === 'unlock' ? S.keys?.[name] : input.value.trim()
    if (action === 'save' && (!value || /\s/.test(value))) return say('keyResult','Enter a key without spaces.')
    const pass = keyPass.value
    keyPass.value = ''
    if (!remove && pass.length < 12) return say('keyResult','Enter a passphrase of 12 or more characters.')
    keyBusy = true
    try {
      const record = remove ? undefined : value ? await lockToken(value,pass) : S.lockedKeys?.[name]
      const next = record ? await unlockToken(record,pass) : ''
      if (!remove && (!next || (value && value !== next))) throw Error()
      if (keysBlocked()) return say('keyResult','Busy · retry when idle.')
      if (name === 'maps' && selectedProvider()==='google') {
        if (liveRoute()) return say('keyResult','STOP NAVIGATION FIRST')
        road.close()
        clearRoute()
      }
      S.lockedKeys ??= {}
      if (record) S.lockedKeys[name] = record
      else delete S.lockedKeys[name]
      delete S.keys![name]
      unlocked[name] = next
      input.value = ''
      say(name+'Probe','')
      providerUI()
      await save()
      say('keyResult',storage === 'SAVED' ? service.name + (remove ? ' · REMOVED' : ' · UNLOCKED') : 'SAVE FAILED · retry before closing')
    } catch { say('keyResult','Check passphrase and Web Crypto availability.') }
    finally { keyBusy = false }
  }
  $(name+'Save').onclick = () => void apply('save')
  $(name+'Remove').onclick = () => void apply('remove')
  const unlock = btn('UNLOCK',()=>void apply('unlock'))
  unlock.id = name+'Unlock'
  $(name+'Remove').after(unlock)
}
for (const id of ['mapbox',...credentialIds] as Credential[]) {
  const info = registry[id]
  const out = document.createElement('p')
  out.id = id+'Probe'
  out.setAttribute('role','status')
  const read = () => id === 'mapbox' ? boxToken : keyFor(id)
  const test = btn('TEST · '+info.test,async () => {
    const value = read()
    if (!value) return say(out.id,'Add or unlock '+info.name+' first.')
    if (!confirm('Check '+info.test+' with '+info.name+'? This may use billable quota.')) return
    test.disabled = true
    const controller = new AbortController()
    const timer = setTimeout(()=>controller.abort(),8000)
    say(out.id,'Testing…')
    try {
      const result = await probe(id,value,controller.signal)
      if (read() === value) say(out.id,result)
    } catch { if (read() === value) say(out.id,'Connection unavailable · check network and restrictions') }
    finally { clearTimeout(timer); test.disabled = false }
  })
  $(id === 'mapbox' ? 'boxConfig' : id+'Remove').parentElement!.insertBefore(test,
    (id === 'mapbox' ? $('boxConfig') : $(id+'Remove')).nextSibling)
  test.after(out)
}
$('removeApis').onclick = async () => {
  if (keyBusy || editingToken || busy || writing || liveRoute() || voiceState !== 'idle' || storage === 'LOAD FAILED')
    return say('keyResult','Stop guidance and voice and wait for storage.')
  if (!confirm('Remove Mapbox, Google Maps, OpenAI and Groq keys? Online routing and cloud voice will stop. Offline speech, OSM and pairing stay available.')) return
  if (!localMap()) { road.close(); clearRoute() }
  S.keys = {}
  S.lockedKeys = {}
  S.lockedBox = undefined
  boxToken = keyPass.value = ''
  for (const id of credentialIds) {
    delete unlocked[id]
    $<HTMLInputElement>(id+'Key').value = ''
    say(id+'Probe','')
  }
  for (const id of ['boxToken','boxPass']) $<HTMLInputElement>(id).value = ''
  say('mapboxProbe','')
  say('boxResult','')
  providerUI()
  await save()
  say('keyResult',storage === 'SAVED' ? 'API keys removed' : 'Check storage · retry save')
}
for (const service of [registry.osm,registry.weather,registry.helper,registry.beeper]) {
  const p = document.createElement('p')
  p.textContent = service.name+' · '+service.type+' · '+service.feature
  $('integrationList').append(p)
}
$('manageAtlas').onclick = () => openPhone('SYSTEM','MAPS')
$('checkHelper').onclick = async () => {
  const key = S.helperKey
  if (!inEven || !key) return say('helperTest','Pair in Even under INV → UTILS.')
  const abort = new AbortController()
  const timer = setTimeout(()=>abort.abort(),5000)
  say('helperTest','Testing…')
  try {
    const response = await fetch(TORCH_HELPER+'/beeper/status',{method:'POST',redirect:'error',credentials:'omit',
      signal:abort.signal,headers:{'Content-Type':'application/json','X-Pip-Key':key},body:'{}'})
    const data = await response.json()
    if (!response.ok || data.error) throw Error()
    if (key === S.helperKey) say('helperTest', [data.enabled?'ENABLED':'DISABLED',data.available?'AVAILABLE':'UNAVAILABLE',
      data.read?'READ OK':'READ DENIED',data.send?'SEND OK':'SEND DENIED'].join(' · '))
  } catch { say('helperTest','Check ROB-CO Link and pairing.') }
  finally { clearTimeout(timer) }
}
$('mapSetup').onclick = $('voiceSetup').onclick = () => openPhone('SYSTEM','API MANAGER')

/* ───────────────────────── voice control ───────────────────────── */

// Native offline recognition, optional cloud audio and typed commands share one dispatcher.
function voiceSay(m: string, ms = 4500) { voiceMsg = m; voiceUntil = Date.now() + ms; voiceLog = m; void render(); renderPhone() }

function setVoiceState(state: typeof voiceState) {
  voiceState = state
  if (state==='idle' && voiceReply) {
    voiceReply = undefined
    dictating = false
    drawMail()
  }
  renderPhone()
  for (const id of ['cloudOptIn', 'voiceSave', 'voiceTalk', 'voiceWeb']) {
    $<HTMLButtonElement>(id).disabled = state !== 'idle' || (!inEven && id !== 'voiceWeb')
  }
}

// A missing native reply must not leave voice controls locked indefinitely.
async function controlMic(open: boolean): Promise<boolean> {
  const source = S.voice.source === 'phone' ? AudioInputSource.Phone : AudioInputSource.Glasses
  let timeout: number | undefined
  try {
    return await Promise.race([
      bridge.audioControl(open, source),
      new Promise<boolean>(resolve => { timeout = window.setTimeout(() => resolve(false), 5000) }),
    ])
  } catch { return false }
  finally { clearTimeout(timeout) }
}

let voiceReply: ((text:string)=>void) | undefined
async function startVoice(reply?: (text:string)=>void) {
  if (voiceState !== 'idle') return
  $('transcript').textContent = ''
  if (!inEven) { voiceSay('OPEN IN EVEN FOR MIC ACCESS'); return }
  if (cloudOptIn.checked !== !!S.voice.cloud || (S.voice.cloud &&
    ($<HTMLSelectElement>('voiceProv').value !== S.voice.preset || $<HTMLSelectElement>('voiceSrc').value !== S.voice.source))) { voiceSay('SAVE VOICE MODE FIRST'); return }
  if (!S.voice.cloud) {
    const key = S.helperKey
    if (!key) { voiceSay('PAIR ROB-CO LINK IN INV / UTILS'); return }
    setVoiceState('offline')
    voiceSay('OPENING PHONE MIC…')
    try {
      const result = await listenOffline(path => helper(path, key), () => voiceSay('LISTENING · PHONE', 12000))
      if (key === S.helperKey) reply ? reply(result.text) : runVoiceText(result.text, result.uncertain)
    } catch (error) { voiceSay((error as Error).message.toUpperCase(), 7000) }
    finally { setVoiceState('idle') }
    return
  }
  if (!speechKey()) { voiceSay('VOICE: ADD A SPEECH KEY IN SYSTEM / API MANAGER', 6000); return }
  voiceReply = reply
  setVoiceState('opening')
  voiceSay('OPENING MICROPHONE…')
  if (!await controlMic(true)) {
    await controlMic(false)
    setVoiceState('idle')
    voiceSay('MICROPHONE UNAVAILABLE. CHECK PERMISSIONS.')
    return
  }
  recordingRate = S.voice.source === 'glasses' ? 16000 : S.voice.rate
  loudSamples = 0
  voiceBuf = []
  setVoiceState('listening')
  // Enforce a deadline even if the host delivers no frames or stops mid-command.
  recordingLimit = window.setTimeout(finishVoice, 9000)
  voiceSay('LISTENING…', 9000)
}

function onAudio(a: { audioPcm?: unknown; speakerRole?: string }) {
  if (voiceState !== 'listening' || a.speakerRole === 'other') return
  const bytes = toBytes(a.audioPcm)
  if (!bytes.length) return
  voiceBuf.push(bytes)
  // Count speech from the very first frame. Require 60 ms to reject brief clicks.
  if (rms16(bytes) < 400) return
  loudSamples += bytes.length / 2
  if (loudSamples < recordingRate * MIN_SPEECH_SECONDS) return
  clearTimeout(quietLimit)
  quietLimit = window.setTimeout(finishVoice, 900)
}

async function finishVoice() {
  if (voiceState !== 'listening') return
  setVoiceState('thinking')
  clearTimeout(recordingLimit)
  clearTimeout(quietLimit)
  try {
    if (!await controlMic(false)) { voiceSay('MIC STOP FAILED. CHECK THE EVEN APP.'); return }
    if (!voiceBuf.length) { voiceSay('NO MIC AUDIO. CHECK SOURCE AND PERMISSIONS.'); return }
    if (loudSamples < recordingRate * MIN_SPEECH_SECONDS) { voiceSay('NO SPEECH HEARD'); return }
    voiceSay('THINKING…', 20000)
    const p = VOICE_PRESETS[S.voice.preset]
    const text = await transcribe(p.base, speechKey(), p.model, wav16(voiceBuf, recordingRate))
    if (text) voiceReply ? voiceReply(text) : runVoiceText(text)
    else voiceSay('NO SPEECH RECOGNIZED')
  } catch (e) {
    if (voiceReply) return voiceSay('DICTATION FAILED')
    voiceSay(`VOICE ERROR: ${(e as Error).message ?? 'FAILED'}`.toUpperCase())
  } finally {
    voiceBuf = []
    setVoiceState('idle')
  }
}

function webSpeech() {
  if (voiceState !== 'idle') return
  const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition
  if (!SR) { voiceSay('NO SPEECH RECOGNITION IN THIS WEBVIEW', 6000); return }
  const r = new SR()
  r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1
  let timeout: number
  const finish = () => {
    clearTimeout(timeout)
    r.onresult = r.onerror = r.onend = null
    setVoiceState('idle')
  }
  r.onresult = (e: any) => {
    finish()
    runVoiceText(String(e.results?.[0]?.[0]?.transcript ?? ''))
  }
  r.onend = () => { finish(); voiceSay('NO SPEECH RECOGNIZED') }
  r.onerror = (e: any) => { finish(); voiceSay(`VOICE ERROR: ${String(e.error ?? 'FAILED')}`.toUpperCase()) }
  setVoiceState('web')
  timeout = window.setTimeout(() => {
    finish()
    voiceSay('PHONE SPEECH TIMED OUT')
    r.abort()
  }, 15000)
  try { r.start(); voiceSay('LISTENING (PHONE)…', 15000) }
  catch { finish(); voiceSay('COULD NOT START PHONE SPEECH') }
}

function cursorToTop() {
  hudBay.cursor = 0
  cursor.fill(0); dcur.fill(0); icur.fill(0); calCur = 0; agCur = 0; tcur = 0
  hcur.lists = hcur.items = hcur.clock = hcur.notes = hcur.utils = hcur.camera = navChoice = mapChoice = placeCursor = 0
}

function clockOp(which: 'timer' | 'focus' | 'stopwatch', op: 'start' | 'pause' | 'reset' | 'lap', minutes?: number) {
  if (which === 'stopwatch') {
    if (op === 'start') {
      if (swState === 'idle') { swStart = Date.now(); swState = 'run' } else if (swState === 'pause') { swStart = Date.now() - swElapsed; swState = 'run' }
    } else if (op === 'pause' && swState === 'run') { swElapsed = Date.now() - swStart; swState = 'pause' }
    else if (op === 'reset') { swState = 'idle'; swElapsed = 0; swLaps = [] }
    else if (op === 'lap' && swState !== 'idle') swLaps = [...swLaps.slice(-19), swNow()]
    return
  }
  const cd = which === 'focus' ? cdFocus : cdTimer
  const key = which === 'focus' ? 'focusMin' : 'timerMin'
  if (op === 'start') {
    if (minutes) { S[key] = Math.max(1, Math.min(180, minutes)) }
    if (cd.state === 'idle' || cd.state === 'done') { cd.end = Date.now() + S[key] * 60000; cd.state = 'run' }
    else if (cd.state === 'pause') { cd.end = Date.now() + cd.left; cd.state = 'run' }
  } else if (op === 'pause' && cd.state === 'run') { cd.left = cd.end - Date.now(); cd.state = 'pause' }
  else if (op === 'reset') cd.state = 'idle'
  void save()
}

/** Runs one parsed command and returns the short confirmation shown in the footer. */
function exactAction<T>(items: T[], name: string, label: (item: T) => string, apply: (item: T) => string) {
  const found = items.filter(x => normalize(label(x)) === name)
  if (found.length !== 1) return found.length ? 'DUPLICATE NAME · RENAME FIRST' : 'NO EXACT MATCH · SAY FULL NAME'
  return apply(found[0])
}

function editRecord(c: Extract<VoiceCmd, {kind:'edit'}>): string {
  const { name, remove } = c
  function finish(action: () => void) {
    action()
    return ((remove ? 'DELETED ' : 'COMPLETED ') + c.target + ' · ' + name).toUpperCase()
  }
  switch (c.target) {
    case 'quest': return exactAction(S.quests, name, q => q.title, q =>
      q.tasks.length ? 'QUEST HAS TASKS · REMOVE THEM FIRST' : finish(() => deleteQuest(q.id)))
    case 'task': return exactAction(S.quests.flatMap(q => q.tasks.map(t => ({q,t}))), name, x => x.t.text, ({q,t}) =>
      remove ? finish(() => deleteTask(q.id,t.id)) : t.done ? 'ALREADY DONE' : finish(() => toggleTask(q.id,t.id)))
    case 'habit': case 'objective': return exactAction(S.perks, name, h => h.name, h =>
      remove ? finish(() => deletePerk(h.id)) : perkDoneToday(h) ? 'ALREADY DONE' : finish(() => togglePerk(h.id)))
    case 'note': return exactAction(S.notes, name, n => n.text, n =>
      remove ? finish(() => deleteNote(n.id)) : n.done ? 'ALREADY DONE' : finish(() => toggleNote(n.id)))
    case 'marker': return remove ? exactAction(S.waypoints, name, w => w.name, w => finish(() => deleteWaypoint(w.id))) : 'MARKERS HAVE NO DONE STATE'
    case 'event': return exactAction(S.events, name, e => e.title, e => {
      if (e.src === 'ics' || e.rrule) return 'IMPORT OR SERIES · EDIT AT SOURCE'
      return finish(() => { if (remove) deleteEvent(e.id); else { e.done = true; changed() } })
    })
    case 'item': return exactAction(S.lists.flatMap(l => l.items.map(i => ({l,i}))), name, x => x.i.text, ({l,i}) =>
      finish(() => { if (remove) deleteShopItem(l.id,i.id); else { i.state = 'bought'; changed() } }))
    case 'list': return exactAction(S.lists, name, l => l.name, l => {
      if (remove && l.items.length) return 'LIST HAS ITEMS · REMOVE THEM FIRST'
      if (!remove && !l.items.length) return 'EMPTY LIST · ADD AN ITEM'
      return finish(() => { if (remove) deleteList(l.id); else { l.items.forEach(i => { i.state = 'bought' }); changed() } })
    })
  }
}

function navigate(action: Extract<VoiceCmd,{kind:'navigation'}>['action']) {
  openPhone('MAP','NAVIGATOR')
  if (action === 'stop') { $('clearRoute').click(); return 'NAVIGATION STOPPED' }
  if (action === '2d' || action === '3d') {
    showMap()
    projection.value = action
    projection.dispatchEvent(new Event('change'))
    return action.toUpperCase() + ' MAP'
  }
  if (!routeInput.value.trim()) return 'SELECT DESTINATION FIRST'
  if (!inEven) return 'OPEN IN EVEN FOR GPS'
  if (navigating && action === 'start') return 'ALREADY NAVIGATING'
  void requestRoute(routeInput.value,travelMode,action === 'preview').then(() => voiceSay($('routeStatus').textContent || 'CHECK MAP'))
  return 'CHECKING ROUTE'
}

function execVoice(c: VoiceCmd, exact = false): string {
  if (hidden && c.kind !== 'exit' && c.kind !== 'wake' && c.kind !== 'finder' && c.kind !== 'torch' && c.kind !== 'media' && c.kind !== 'clock' && c.kind !== 'addQuest' && c.kind !== 'addNote') return 'DISPLAY IS HIDDEN'
  switch (c.kind) {
    case 'wake': hidden = false; render(); renderPhone(); return 'DISPLAY ON'
    case 'finder': void findPhone(); return 'REQUESTING PHONE ALERT'
    case 'camera': void cameraAction(c.action); return 'CAMERA REQUEST'
    case 'exit':
      if (!inEven) return 'EXIT AVAILABLE IN EVEN'
      if (writing || storage === 'SAVE FAILED' || storage === 'LOAD FAILED' || torch || torchBusy) return 'FINISH SAVE OR CLOSE UTILITIES FIRST'
      void bridge.shutDownPageContainer(0).then(ok => { if (!ok) voiceSay('EXIT UNAVAILABLE') }).catch(() => voiceSay('EXIT UNAVAILABLE'))
      return 'EXIT REQUESTED'
    case 'route': showMap(); openPhone('MAP','NAVIGATOR'); prepareRoute(c.destination,c.mode); return 'DESTINATION SET · SAY START NAVIGATION'
    case 'navigation': return navigate(c.action)
    case 'place': return exactAction(S[c.group] ?? [], c.name, place => place, place => choosePlace(place,c.group))
    case 'pin':
      if (!inEven) return 'OPEN IN EVEN FOR GPS'
      void markHere(c.name).then(ok => voiceSay(ok ? 'MARKER SAVED' : 'NO GPS FIX'))
      return 'CHECKING LOCATION'
    case 'inventory': {
      const gear = c.target === 'gear'
      if (c.action === 'add') {
        if (c.name.length > (gear ? 30 : 24)) return 'USE A SHORTER NAME'
        if ((gear ? S.gear : S.aid).some(item => normalize(item.name) === c.name)) return 'ALREADY EXISTS'
        if (gear) addGear(c.name,0)
        else addAid(c.name,1)
        return gear ? 'GEAR ADDED · 0 OZ' : 'AID ADDED · TARGET 1'
      }
      if (gear) return exactAction(S.gear,c.name,g=>g.name,g=>{
        const packed = c.action !== 'unpack'
        if (g.packed !== packed) toggleGear(g.id)
        return packed ? 'PACKED' : 'UNPACKED'
      })
      return exactAction(S.aid,c.name,a=>a.name,a=>{
        if (aidCount(a) >= a.target) return 'TARGET ALREADY MET'
        bumpAid(a.id)
        return 'LOGGED ' + aidCount(a) + '/' + a.target
      })
    }
    case 'setting':
      if (c.setting === 'radio') {
        if (c.on && !S.helperKey) return 'PAIR ROB-CO LINK BEFORE RADIO'
        enableRadio(c.on)
      } else { S[c.setting] = c.on; changed() }
      return c.setting.toUpperCase() + (c.on ? ' ON' : ' OFF')
    case 'section': {
      const name = c.name
      if (name === 'navigator' || name === 'markers' || name === 'favorites' || name === 'recents') {
        setTab(T.MAP)
        mapPage = name === 'recents' ? 'recentPlaces' : name
        placeCursor = 0
        openPhone('MAP',name === 'markers' ? 'MARKERS' : 'NAVIGATOR')
        if (name === 'favorites' || name === 'recents') $(mapPage).scrollIntoView()
      } else if (name === 'perks') { setTab(T.STAT); characterPage = 2; openPhone('STAT'); $('catalog').scrollIntoView() }
      else if (name === 'condition') { setTab(T.STAT); characterPage = 1; openPhone('STAT') }
      else if (name === 'lists' || name === 'notes') {
        setTab(T.DATA); dataSec = name === 'lists' ? 3 : 4; openList = null
        openPhone('DATA', SECTIONS[dataSec])
      } else if (['calendar','objectives','habits'].includes(name)) {
        setTab(T.DATA); dataSec = name === 'calendar' ? 2 : 1; openPhone('DATA', SECTIONS[dataSec])
      } else {
        setTab(T.INV)
        const index = ['gear','apparel','aid'].indexOf(name)
        invSec = name === 'utilities' || name === 'clock' ? 4 : index >= 0 ? index : 3
        holo = name === 'clock' ? 'clock' : invSec === 4 ? 'utils' : invSec === 3 ? name as Holo : 'menu'
        openPhone('INV', name === 'utilities' || name === 'clock' ? 'UTILS' : name.toUpperCase())
        if (name === 'clock') $('focusClock').scrollIntoView()
      }
      return name.toUpperCase()
    }
    case 'edit': return editRecord(c)
    case 'append':
      if (c.group === 'list') return exactAction(S.lists,c.name,l => l.name,l => { addShopItem(l.id,c.item); return 'ITEM ADDED' })
      return exactAction(activeQuests(),c.name,q => q.title,q => { addTask(q.id,c.item); return 'TASK ADDED' })
    case 'create':
      if (c.target === 'list') addList(c.name)
      else if (c.target === 'event') {
        const tomorrow = / tomorrow$/i.test(c.name)
        const title = c.name.replace(/ (today|tomorrow)$/i,'')
        if (/^(today|tomorrow)$/i.test(title)) return 'EVENT NEEDS A NAME'
        addEvent(title,addDays(dayStart(Date.now()),tomorrow ? 1 : 0),null,true,'')
        return tomorrow ? 'EVENT ADDED · TOMORROW' : 'EVENT ADDED · TODAY'
      } else addPerk(c.name)
      return c.target.toUpperCase() + ' ADDED'
    case 'status':
      setTab(T.STAT); openPhone('STAT', 'STATUS')
      return `LVL ${level()} · ${S.xp} XP · ${S.caps} CAPS`
    case 'questCount': return `OPEN QUESTS: ${activeQuests().length}`
    case 'quests':
      setTab(T.DATA); dataSec = 0; dcur[0] = 0; openPhone('DATA', 'QUESTS')
      return `QUESTS · ${activeQuests().length} OPEN`
    case 'tab': setTab(TABS.indexOf(c.tab as TabName)); openPhone(c.tab); return c.tab
    case 'tabstep': switchTab(c.delta); return TABS[tab]
    case 'nav': if (tab===T.MSG) return 'USE TAP FOR MESSAGES'; if (c.act === 'top') { cursorToTop(); return 'TOP' } handle(c.act); return c.act.toUpperCase()
    case 'hide': handle('hide'); return 'HIDDEN'
    case 'media': return sendCmd(c.cmd) ? c.label : 'RADIO NOT CONNECTED'
    case 'clock':
      if (c.which !== 'stopwatch' && c.op === 'start' && S[c.which].state === 'run') return 'ALREADY RUNNING'
      if (c.which !== 'stopwatch' && c.op === 'start' && c.minutes && S[c.which].state === 'pause') return 'RESET PAUSED CLOCK FIRST'
      clockOp(c.which, c.op, c.minutes)
      return `${c.which.toUpperCase()} ${c.op.toUpperCase()}${c.minutes ? ` ${c.minutes} MIN` : ''}`
    case 'addQuest': addQuest(c.text, false); return `QUEST ADDED: ${c.text}`.toUpperCase()
    case 'addNote': addNote(c.text); return `NOTE ADDED: ${c.text}`.toUpperCase()
    case 'torch':
      void setTorch(c.on).then(() => voiceSay(torchMsg || (torch ? 'FLASHLIGHT ON' : 'FLASHLIGHT OFF')))
      return 'CHECKING FLASHLIGHT…'
    case 'cal': {
      setTab(TABS.indexOf('DATA')); dataSec = 2
      if (c.to === 'today') calDay = dayStart(Date.now())
      else if (c.to === 'tomorrow') calDay = addDays(dayStart(Date.now()), 1)
      else calDay = c.unit === 'month' ? addMonths(calDay, c.delta ?? 1) : addDays(calDay, (c.delta ?? 1) * (c.unit === 'week' ? 7 : 1))
      return 'CALENDAR'
    }
    case 'bought': {
      const all = S.lists.flatMap(l => l.items.filter(i => i.state !== 'bought').map(i => ({ l, i })))
      return choose(exact, c.query, all.map(({ l, i }) => ({
        name: i.text, label: `${l.name} · ${i.text}`,
        apply: () => { i.state = 'bought'; changed(); return `BOUGHT: ${i.text}` },
      })))
    }
    case 'log':
      return choose(exact, c.query, S.aid.map(a => ({
        name: a.name, label: a.name,
        apply: () => {
          if (aidCount(a) >= a.target) return 'TARGET REACHED · RESET MANUALLY'
          bumpAid(a.id); return `${a.name} ${aidCount(a)}/${a.target}`
        },
      })))
    case 'complete': {
      const quests = activeQuests()
      const options: Choice[] = quests.map(q => ({
        name: q.title, label: 'QUEST · ' + q.title,
        apply: () => {
          if (q.tasks.length) return 'THAT QUEST HAS TASKS: NAME ONE'
          toggleQuest(q.id); return 'QUEST DONE: ' + q.title
        },
      }))
      if (!c.questOnly) {
        for (const q of quests) for (const task of q.tasks.filter(t => !t.done)) {
          options.push({ name: task.text, label: q.title + ' · ' + task.text,
            apply: () => { toggleTask(q.id, task.id); return 'TASK DONE: ' + task.text } })
        }
        for (const p of S.perks.filter(p => !perkDoneToday(p))) {
          options.push({ name: p.name, label: 'HABIT · ' + p.name,
            apply: () => { togglePerk(p.id); return 'OBJECTIVE DONE: ' + p.name } })
        }
      }
      return choose(exact, c.query, options)
    }
  }
}

type Choice = { name: string; label: string; apply: () => string }
function choose(exact: boolean, query: string, choices: Choice[]) {
  const hits = exact ? choices.filter(x => normalize(x.name) === normalize(query)) : matches(query, choices, item => item.name)
  if (exact && !hits.length) return "SAY THE EXACT NAME"
  if (!hits.length) return 'NOT FOUND: ' + query
  if (hits.length > 1) return 'MULTIPLE MATCHES · SAY FULL NAME'
  return hits[0].apply().toUpperCase()
}

function runVoiceText(text: string, uncertain = false) {
  $('transcript').textContent = 'Heard · ' + text
  const cmd = parseCommand(text)
  if (!cmd) { voiceSay(/^(delete|erase|wipe|remove|reset)/.test(normalize(text)) ? 'BLOCKED · NAME ONE SAVED ITEM' : 'UNSUPPORTED OR INCOMPLETE COMMAND'); return }
  const blocked = speechGuard(cmd, uncertain)
  if (blocked) { voiceSay(blocked); return }
  if (storage === 'LOAD FAILED' && ['inventory','pin','edit','append','create','addQuest','addNote','complete','bought','log','setting','nav'].includes(cmd.kind)) {
    voiceSay('SAVE UNREADABLE · RESTART FIRST'); return
  }
  const msg = execVoice(cmd, uncertain)
  void syncLocation(); voiceSay(msg)
}

/* ───────────────────────── glue ───────────────────────── */

// Messages are transient. Only explicit preferences belong in the game save.
// The MSG tab and its settings are local. Only OPEN INBOX starts a session.
let mail: Inbox | undefined
let mailTimer: number | undefined
let mailRowsCache: MailRow[] | undefined
const mailVisible = () => inboxVisible(document.hidden, !$('mailPage').hidden, inEven && linked() && !hidden && tab === T.MSG)
function openInbox() {
  if (!mailVisible()) return
  mail ??= new Inbox(TORCH_HELPER,()=>inEven ? S.helperKey : '',drawMail)
  refreshMail()
}
const prefs = () => S.messaging ?? defaults
const composer = $<HTMLTextAreaElement>('mailDraft')
const privacy = $<HTMLSelectElement>('privacy')
const observe = $<HTMLInputElement>('mailObserve')
const quick = $<HTMLTextAreaElement>('quickText')
privacy.value = prefs().privacy
observe.checked = prefs().observe
quick.value = prefs().replies.join('\n')
let mailIndex = 0
let draftRoom = ''
let review: Review | undefined
let reading: string[] = []
let sending = false
let dictating = false
let lastMailRead = 0
let lastRequest: {roomId:string; text:string; id:string} | undefined
type MailRow = [string,()=>void]
const roomName = (room:Chat) => clean(room.title + (room.protocol ? ' · '+room.protocol : ''))
const mailTime = (n:number) => n ? new Date(n<1e12 ? n*1000 : n).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '--'
function refreshMail(room?:Chat) {
  if (!mail || !mailVisible() || mail.busy || sending || dictating) return
  window.clearTimeout(mailTimer)
  mailTimer = undefined
  lastMailRead=Date.now()
  reading = []
  review = undefined
  mailIndex = 0
  mail.room = room
  mail.history = []
  mail.stale = true
  if (!room) mail.chats = []
  void mail.request(room ? 'messages':'chats',room ? {roomId:room.roomId}:{preview:prefs().privacy==='FULL'})
}
function draft(text:string) {
  if (!mail?.room || sending || mail.busy) return
  const value = clean(text)
  if (!value || value.length>320) { mail.note='Use 1–320 characters'; drawMail(); return }
  composer.value = value
  draftRoom = mail.room.roomId
  const id = lastRequest?.roomId===draftRoom && lastRequest.text===value ? lastRequest.id : draftId()
  review = {id,roomId:draftRoom,text:value,page:0,lines:wrapPx(value,BODY_PX-20,400),ready:Date.now()+700}
  mailIndex = 0
  drawMail()
}
async function confirmReply(candidate:NonNullable<typeof review>) {
  if (!mail || !mailVisible() || candidate!==review || sending || mail.busy || !mail.status?.send || mail.stale ||
      !canConfirm(review,mail.room?.roomId,composer.value,Date.now())) return
  sending = true
  lastRequest = candidate
  review = undefined
  mailIndex = 0
  const ok = await mail.request('send',{roomId:candidate.roomId,text:candidate.text,requestId:candidate.id,confirmed:true})
  sending = false
  if (ok) {
    composer.value = draftRoom = ''
    lastRequest = undefined
  }
  drawMail()
}
async function dictateReply() {
  if (voiceState!=='idle' || !mail?.room || dictating || sending || mail.stale || draftRoom) return
  const room = mail.room
  dictating = true
  drawMail()
  try {
    await startVoice(text => {
      if (room === mail?.room && !draftRoom) draft(text)
    })
  } finally { if (!voiceReply) { dictating = false; drawMail() } }
}
function mailRows(): MailRow[] {
  return mailRowsCache ??= buildMailRows()
}
function buildMailRows(): MailRow[] {
  if (!mail) return [['OPEN INBOX',openInbox]]
  if (sending || mail.busy || dictating) return []
  const room = mail.room
  if (!room) return [['REFRESH INBOX',()=>refreshMail()],...mail.chats.map((c):MailRow=>[
    [c.unreadCount ? '('+c.unreadCount+')':'',mailTime(c.timestamp),roomName(c),preview(c,prefs().privacy)].filter(Boolean).join(' '),
    ()=>refreshMail(c)])]
  if (reading.length) return [['BACK',()=>{reading=[];mailIndex=0;drawMail()}],
    ...reading.map((line):MailRow=>[line,()=>{reading=[];mailIndex=0;drawMail()}])]
  if (review) {
    const item = review
    const rows:MailRow[]=[['CANCEL / EDIT',()=>{review=undefined;mailIndex=0;drawMail()}]]
    if (mail.stale) rows.push(['STALE · REFRESH',()=>refreshMail(room)])
    else if (item.page+3<item.lines.length) rows.push(['NEXT PAGE',()=>{item.page+=3;item.ready=Date.now()+700;mailIndex=0;drawMail()}])
    else if (mail.status?.send) rows.push(['CONFIRM SEND',()=>void confirmReply(item)])
    return rows
  }
  const rows:MailRow[]=[['INBOX',()=>refreshMail()],['REFRESH CHAT',()=>refreshMail(room)]]
  if (mail.status?.send && !mail.stale && (!draftRoom || draftRoom===room.roomId)) {
    if (draftRoom===room.roomId && composer.value) rows.push(['REVIEW DRAFT',()=>draft(composer.value)])
    if (!draftRoom) rows.push(['VOICE REPLY',()=>void dictateReply()])
  }
  if (mail.status?.send && !mail.stale && !draftRoom)
    for (const reply of prefs().replies) rows.push(['REPLY · '+reply,()=>draft(reply)])
  for (const m of mail.history) {
    const line = mailTime(m.timestamp)+' '+(m.isOutgoing?'ME':clean(m.sender||'IN'))+' · '+(m.isDeleted?'[deleted]':clean(m.text)||'[non-text]')
    rows.push([line,()=>{reading=wrapPx(line,BODY_PX-CUR_W-12,2001);mailIndex=0;drawMail()}])
  }

  return rows
}
function mailText() {
  if (!mail) return ['MESSAGES', ...plainRows(['OPEN INBOX'],0,5)].join('\n')
  const title = mail.room ? roomName(mail.room) : 'MESSAGES'
  const rows = mailRows()
  if (review && rows.length) return ['TO · '+title,...review.lines.slice(review.page,review.page+3),
    ...plainRows(rows.map(r=>r[0]),mailIndex,2)].join('\n')
  const status = dictating ? 'DICTATING' : mail.busy || !mail.status ? mail.note :
    mail.note.includes('Accepted') || mail.note.includes('Unconfirmed') ? mail.note :
    mail.stale ? 'STALE' : !mail.status.send ? 'GRANT SEND IN ROB-CO' : mail.note
  return [status+' · '+title,...plainRows(rows.map(r=>r[0]),mailIndex,5)].join('\n')
}
function drawMail() {
  mailRowsCache = undefined
  if (!mail) {
    review = undefined
    reading = []
    mailIndex = 0
    $('mailCompose').hidden = true
    say('mailReview','')
    say('mailTitle','INBOX')
    say('mailNote', inEven ? 'Select OPEN INBOX to connect.' : 'Open in Even and pair ROB-CO Link 3.10.')
    $('mailList').replaceChildren(...($('mailPage').hidden ? [] : [btn('OPEN INBOX',openInbox)]))
    return
  }
  syncMail()
  if (!mail) return
  if (!mail.room) { review=undefined; reading=[] }
  const status = mail.status
  const same = mail.room && draftRoom===mail.room.roomId
  const locked = sending || mail.busy || dictating
  say('mailNote',!inEven ? 'Open in Even and pair ROB-CO Link 3.10.' :
    [mail.note,status ? 'READ · '+(status.send?'SEND':'SEND DENIED') : '',
      status && mail.stale ? 'STALE · REFRESH' : '',status?.lastRefresh ? mailTime(status.lastRefresh) : ''].filter(Boolean).join(' · '))
  say('mailTitle',mail.room ? roomName(mail.room) : 'INBOX')
  $('mailCompose').hidden = !mail.room || !!review || !!reading.length || !status?.send
  composer.hidden = !!draftRoom && !same
  say('draftHint',composer.hidden?'A draft belongs to another chat. Return there or discard it.':'')
  $('discardMail').hidden = !draftRoom
  $<HTMLButtonElement>('discardMail').disabled = locked
  $<HTMLButtonElement>('reviewMail').disabled = locked || mail.stale || composer.hidden
  composer.disabled = locked
  say('mailReview',review ? 'TO '+roomName(mail.room!)+'\n'+review.text : '')
  const rows = mailRows()
  mailIndex = Math.max(0,Math.min(mailIndex,rows.length-1))
  if (!$('mailPage').hidden) $('mailList').replaceChildren(...rows.map(([label,action])=>btn(label,action)))
  void render()
}
function mailInput(act:Act) {
  const rows = mailRows()
  if (!rows.length) return
  mailIndex = nav(act,mailIndex,rows.length)
  if (act==='select') rows[mailIndex]?.[1]()
}
composer.oninput = () => {draftRoom = composer.value ? mail?.room?.roomId || '' : ''; drawMail()}
$('reviewMail').onclick = ()=>draft(composer.value)
$('discardMail').onclick = ()=>{composer.value=draftRoom='';review=lastRequest=undefined;drawMail()}
$('saveMail').onclick = ()=>{
  if (sending || dictating) return
  S.messaging = {privacy:privacy.value as Privacy, observe:observe.checked,
    replies:quick.value.split('\n').map(clean).filter(Boolean).slice(0,8).map(s=>s.slice(0,120))}
  quick.value = S.messaging.replies.join('\n')
  closeInbox()
  changed()
}
function forgetMail() {
  composer.value=draftRoom=''
  lastRequest=review=undefined
  closeInbox()
}
function closeInbox() {
  window.clearTimeout(mailTimer)
  mailTimer = undefined
  const current = mail
  mail = undefined
  if (current) current.reset('Closed')
  else drawMail()
  if (tab === T.MSG) void render()
}
function syncMail() {
  if (!mail) return
  if (!mailVisible()) {
    // Preserve the result of a confirmed send, and the draft on failure.
    if (!sending) closeInbox()
    return
  }
  if (!mail.status || mail.stale || mail.busy || sending || dictating || mailTimer !== undefined) return
  mailTimer = window.setTimeout(() => {
    mailTimer = undefined
    if (!mail || !mailVisible() || mail.busy || sending || dictating || mail.stale) return
    if (Date.now()-lastMailRead < 30000) return syncMail()
    lastMailRead = Date.now()
    if (prefs().observe && !review && document.activeElement !== composer) void mail.request('status')
    else if (Date.now()-mail.status!.lastRefresh >= 60000) { mail.stale=true; drawMail() }
    else syncMail()
  },30000)
}
window.addEventListener('pagehide',forgetMail)
document.addEventListener('visibilitychange',syncMail)
document.addEventListener('terminalshow', event => {
  const page = event.target as HTMLElement
  phoneMapOpen = page.dataset.tab === 'MAP'
  if (phoneMapOpen) stopped = false
  if ($('testMotion').closest('section')?.hidden) void stopMotion()
  void syncLocation()
  syncBridgeVisibility()
  scheduleTick(0)
  if (page.id === 'mailPage') drawMail()
  else {
    if ($('mailList').childElementCount) $('mailList').replaceChildren()
    syncMail()
  }
  switch (page.dataset.label) {
    case 'AID': renderAid(); break
    case 'HOLO': renderLibrary(); break
    case 'BOS': renderShop(); break
    case 'UTILS': refreshClocks(); break
  }
})

function changed() {
  scheduleTick(1000)
  evVersion++
  icur[0] = Math.min(icur[0], S.gear.length+1)
  icur[2] = Math.min(icur[2], S.aid.length)
  hcur.lists = Math.min(hcur.lists, S.lists.length)
  const ol = S.lists.find(x => x.id === openList)
  if (openList !== null && !ol) { openList = null }
  if (ol) hcur.items = Math.min(hcur.items, ol.items.length)
  hcur.notes = Math.min(hcur.notes, S.notes.length)
  cursor[T.MAP] = Math.min(cursor[T.MAP], S.waypoints.length + 1)
  dcur[0] = Math.min(dcur[0], activeQuests().length)
  dcur[1] = Math.min(dcur[1], S.perks.length)
  const q = qOpen !== null ? S.quests.find(x => x.id === qOpen) : undefined
  if (qOpen !== null && (!q || q.done || !q.tasks.length)) qOpen = null
  if (q) tcur = Math.min(tcur, q.tasks.length)
  save(); render(); renderPhone()
}
$<HTMLSelectElement>('gearPreset').append(...GEAR_PRESETS.map((p, i) => {
  const o = document.createElement('option'); o.value = String(i); o.textContent = `${p.name} (~${p.oz} oz)`; return o
}))
if (!inEven) {
  for (const id of ['recenter','connectRoad','startRoute','speakPlace','mapHud','testMotion','cloudOptIn', 'hideBtn', 'radioChk', 'compassChk', 'overlayChk', 'voiceTalk', 'voiceSave',
    'voiceRate', 'voiceProv', 'voiceSrc', 'pairCode', 'findPhone', 'wpHere', 'wxRefresh']) {
    $<HTMLInputElement>(id).disabled = true
  }
  $('system').after(Object.assign(document.createElement('p'), { textContent: 'This browser stores its own entries. Open in Even for glasses and phone services.' }))
}
const powerSelect = $<HTMLSelectElement>('powerProfile')
for (const p of profiles) powerSelect.add(new Option(p,p))
function showPower() {
  powerSelect.value = profile(S.power)
  say('powerDetail', S.power === 'POWER SAVER' ? 'Slower map browsing · skip boot animation'
    : S.power === 'MAX PERFORMANCE' ? 'Faster navigation and map frames' : 'Balanced map and display updates')
}
function setPower(p: Profile) {
  S.power = p
  showPower()
  changed()
  void syncLocation()
  scheduleTick(0)
}
showPower()
powerSelect.onchange = () => setPower(profile(powerSelect.value))

let tickTimer = 0
let lastMinute = Math.floor(Date.now()/60000)
function scheduleTick(ms: number) {
  clearTimeout(tickTimer)
  tickTimer = window.setTimeout(tick,ms)
}
function tick() {
  const policy = power()
  const running = cdTimer.state === 'run' || cdFocus.state === 'run' || swState === 'run'
  const radioVisible = !$('radioState').closest('section')?.hidden || policy.display && !hidden && (tab === T.RADIO || panelOpen)
  const dynamic = running || policy.viewing || !!voiceLog || (radioVisible && media?.isPlaying)
  scheduleTick(document.hidden ? 30000 : dynamic ? 1000 : policy.idle)
  if (voiceLog && voiceState === 'idle' && Date.now() >= voiceUntil) { voiceLog = ''; $('voiceMsgPhone').textContent = '' }
  if (policy.viewing) checkReroute()
  if (!document.hidden) checkStock()
  let finished = false
  for (const [cd, isFocus] of [[cdTimer, false], [cdFocus, true]] as const) {
    if (cd.state === 'run' && cd.end - Date.now() <= 0) {
      cd.state = 'done'; finished = true
      if (isFocus) earn(S, 'focus', 15, 0, 'focus:'+cd.end)
    }
  }
  if (finished) { save(); renderPhone() }
  if (gpsError && locOn && !wantsGPS()) void syncLocation()
  if (document.hidden) return
  if (running || finished) refreshClocks()
  if (S.radio && radioVisible && S.helperKey && wsState === 'closed' && Date.now() >= wsRetryAt) connectBridge()
  syncBridgeVisibility()
  if (policy.viewing) { void pollField(); renderMapPanel() }
  if (media?.isPlaying && !$('radioState').closest('section')?.hidden) renderRadioPhone()
  if (policy.display && tab === T.INV && invSec === 1 && !hidden && wxState !== 'loading'
      && (!weather || Date.now() - weather.at > WX_STALE_MS) && Date.now() - wxTried > 60000) void fetchWeather()
  const minute = Math.floor(Date.now()/60000)
  if (minute !== lastMinute) {
    lastMinute = minute
    if (purgeDoneQuests()) changed()
    else renderPhone()
  }
  void render()
}
scheduleTick(1000)

const migratingMaps=S.mapProvider===undefined
S.mapProvider=selectedProvider()
providerUI()
void subscribeDevice().catch(() => {})
void initPhoneBattery()
if (refresh(wallet()) || newWallet || needsRecords || migratingMaps) void save()
if (purgeDoneQuests()) void save()
connectBridge()
renderPhone()
void syncLocation()

const sleep = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms))
const sleepUnlessSkipped = async (ms: number) => { for (let t = 0; t < ms && !bootSkip; t += 100) await sleep(100) }
const fromBase64 = (b: string) => Uint8Array.from(atob(b), ch => ch.charCodeAt(0))

/**
 * Plays the boot GIF (sunglasses going on, finger guns) in the left image column while the boot text counts up.
 * Frames go out one at a time; if the Bluetooth link is slow, only the less important frames are dropped, so the
 * glasses and finger guns always show. Any input skips it. If the first frame is rejected it falls back to text only.
 */
async function playBoot() {
  const t0 = Date.now()
  let at = 0, shown = 0
  for (let i = 0; i < BOOT_FRAMES.length && !bootSkip; i++) {
    const f = BOOT_FRAMES[i]
    const target = t0 + at
    at += f.ms
    if (shown && !f.key && Date.now() > target + 300) continue
    const ok = await sendImage(IMG.boot, IMG_BOX.boot.name, fromBase64(f.png))
    if (!ok) break
    shown++
    bootStep = Math.round((BOOT_N * (i + 1)) / BOOT_FRAMES.length)
    void render()
    const wait = target - Date.now()
    if (wait > 0) await sleep(wait)
  }
  if (!shown) {
    bootPic = false
    for (let s = bootStep; s <= BOOT_N && !bootSkip; s++) { bootStep = s; void render(); await sleep(260) }
  } else {
    bootStep = BOOT_N; void render()
    await sleepUnlessSkipped(1400) // hold the final finger-guns frame
  }
  booting = false
  void render()
}
if (created === 0 && power().animate) void playBoot()
else { booting = false; void render() }
