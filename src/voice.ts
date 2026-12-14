/** Voice control: command grammar (pure, testable), PCM helpers and a speech-to-text client. */

export type TabName = 'STAT' | 'INV' | 'DATA' | 'MAP' | 'RADIO' | 'SYSTEM' | 'MSG'
export type Timer = 'timer' | 'focus' | 'stopwatch'
type Setting = 'radio' | 'compass' | 'overlay'
type Target = 'quest' | 'task' | 'habit' | 'objective' | 'event' | 'list' | 'item' | 'note' | 'marker'
export type VoiceCmd =
  | { kind: 'wake' | 'finder' | 'exit' }
  | { kind: 'pin'; name: string }
  | { kind: 'inventory'; target: 'gear' | 'aid'; action: 'add' | 'mark' | 'unpack'; name: string }
  | { kind: 'navigation'; action: 'start' | 'stop' | 'preview' | 'recalculate' | '2d' | '3d' }
  | { kind: 'place'; group: 'favorites' | 'recentPlaces'; name: string }
  | { kind: 'camera'; action: 'open' | 'photo' | 'video' | 'stop' }
  | { kind: 'setting'; setting: Setting; on: boolean }
  | { kind: 'section'; name: string }
  | { kind: 'route'; destination: string; mode: 'walking' | 'driving' }
  | { kind: 'append'; item: string; group: 'quest' | 'list'; name: string }
  | { kind: 'create'; target: 'habit' | 'objective' | 'list' | 'event'; name: string }
  | { kind: 'edit'; target: Target; name: string; remove: boolean }
  | { kind: 'quests' | 'questCount' | 'status' }
  | { kind: 'tab'; tab: TabName }
  | { kind: 'tabstep'; delta: 1 | -1 }
  | { kind: 'nav'; act: 'up' | 'down' | 'select' | 'top' }
  | { kind: 'hide' }
  | { kind: 'media'; cmd: string; label: string }
  | { kind: 'clock'; which: Timer; op: 'start' | 'pause' | 'reset' | 'lap'; minutes?: number }
  | { kind: 'addQuest'; text: string }
  | { kind: 'addNote'; text: string }
  | { kind: 'complete'; query: string; questOnly?: boolean }
  | { kind: 'bought'; query: string }
  | { kind: 'log'; query: string }
  | { kind: 'cal'; to: 'today' | 'tomorrow' | 'step'; delta?: number; unit?: 'day' | 'week' | 'month' }
  | { kind: 'torch'; on: boolean }

const TABS: Record<string, TabName> = {
  stat: 'STAT', stats: 'STAT', status: 'STAT', inventory: 'INV', inv: 'INV', data: 'DATA', map: 'MAP', radio: 'RADIO', system: 'SYSTEM', messages: 'MSG', inbox: 'MSG',
}
const WORDNUM: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
}

const aliases = new Map<string, VoiceCmd>([
  ...['quests', 'open quests', 'show quests', 'open my quests', 'open quest log', 'show my quests', 'go to quests']
    .map((phrase): [string, VoiceCmd] => [phrase, { kind: 'quests' }]),
  ...['quest count', 'how many quests do i have', 'how many open quests do i have', 'how many quests']
    .map((phrase): [string, VoiceCmd] => [phrase, { kind: 'questCount' }]),
  ['show my status', { kind: 'status' }], ["what's my status", { kind: 'status' }],
])

export function normalize(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\b(hey|ok|okay) (pip boy|pipboy|pip-boy)\b/g, ' ')
    .replace(/\b(pip boy|pipboy|computer|please)\b/g, ' ').replace(/\s+/g, ' ').trim()
}
function num(s?: string): number | undefined {
  if (!s) return
  if (/^\d+$/.test(s)) return Number(s)
  const [first, second, extra] = s.split(' ')
  if (!second) return Object.hasOwn(WORDNUM, first) ? WORDNUM[first] : undefined
  if (!extra && /^(twenty|thirty|forty|fifty)$/.test(first) && WORDNUM[second] < 10)
    return WORDNUM[first] + WORDNUM[second]
}

export function parseCommand(raw: string): VoiceCmd | null {
  const t = normalize(raw)
  if (!t) return null
  const alias = aliases.get(t)
  if (alias) return alias
  let m: RegExpMatchArray | null
  if (/^(?:close|exit|quit) (?:the )?(?:app|application|pip link|piplink)$/.test(t)) return { kind:'exit' }
  if ((m = t.match(/^(?:mark (?:here|my location|current location|compass)|(?:add|save|drop|set) (?:a )?(?:compass |map )?(?:marker|pin|waypoint))(?: (?:called |named )?(.+))?$/)))
    return { kind:'pin', name: m[1] ? cap(m[1]) : '' }
  if ((m = t.match(/^(add|mark|check off|pack|unpack) (?:a |the )?(gear|weapons?|aid) (?:item )?(.+?)(?: as packed)?$/))) {
    const target = m[2] === 'aid' ? 'aid' : 'gear'
    if (target === 'aid' && ['pack','unpack'].includes(m[1])) return null
    return { kind:'inventory', target, action:m[1] === 'add' ? 'add' : m[1] === 'unpack' ? 'unpack' : 'mark', name:m[3] }
  }
  if ((m = t.match(/^(start|stop|preview|recalculate) (?:the )?(?:map )?(?:navigation|navigator|route|directions)$/)))
    return { kind:'navigation', action:m[1] as 'start'|'stop'|'preview'|'recalculate' }
  if ((m = t.match(/^(?:switch to |show |set )?(?:map )?(2|3|two|three) ?d(?: map)?$/)))
    return { kind:'navigation', action:['2','two'].includes(m[1]) ? '2d':'3d' }
  if ((m = t.match(/^(?:select|use|navigate to) (?:map )?(favorite|recent) (.+)$/)))
    return { kind:'place', group:m[1] === 'favorite' ? 'favorites':'recentPlaces', name:m[2] }
  if ((m = t.match(/^(?:show|open|go to) (?:the )?(?:map )?(navigator|navigation|markers|favorites|recents|recent destinations)$/)))
    return { kind:'section', name:m[1] === 'navigation' ? 'navigator' : m[1] === 'recent destinations' ? 'recents' : m[1] }
  if (/^(?:show|wake|restore) (?:the )?(?:hud|display|screen)$/.test(t)) return { kind: 'wake' }
  if (/^(?:find|ring|locate) (?:my |the )?phone$/.test(t)) return { kind: 'finder' }
  if (/^(?:open|launch) (?:the )?camera$/.test(t)) return { kind: 'camera', action: 'open' }
  if (/^(?:take|capture|snap) (?:a )?(?:photo|picture)$/.test(t)) return { kind: 'camera', action: 'photo' }
  if (/^(?:record|start) (?:a )?video$/.test(t)) return { kind: 'camera', action: 'video' }
  if (/^stop (?:video|recording)$/.test(t)) return { kind: 'camera', action: 'stop' }
  if ((m = t.match(/^(?:turn |switch )?(?:the )?(radio|overlay|compass) (on|off)$/)))
    return { kind: 'setting', setting: m[1] as Setting, on: m[2] === 'on' }
  if ((m = t.match(/^(?:turn |switch )?(on|off|enable|disable) (?:the )?(radio|overlay|compass)$/)))
    return { kind: 'setting', setting: m[2] as Setting, on: ['on','enable'].includes(m[1]) }
  if ((m = t.match(/^(?:show|open|go to) (?:the )?(?:inventory |inv |data |holo |holotape |stat )?(notes|lists|list|utilities|clock|calendar|habits|objectives|perks|condition|gear|weapons|apparel|aid)$/)))
    return { kind: 'section', name: m[1] === 'weapons' ? 'gear' : m[1] === 'list' ? 'lists' : m[1] }
  if ((m = t.match(/^(navigate|walk|drive) to (.+)$/)))
    return { kind: 'route', mode: m[1] === 'walk' ? 'walking' : 'driving', destination: m[2] }
  if ((m = t.match(/^add (item|task) (.+) to (?:the )?(list|quest) (.+)$/))) {
    if ((m[1] === 'item') !== (m[3] === 'list')) return null
    return { kind: 'append', item: cap(m[2]), group: m[3] as 'quest' | 'list', name: m[4] }
  }
  if ((m = t.match(/^(?:new|create|add) (?:a |an )?(habit|objective|list|event) (.+)$/)))
    return { kind: 'create', target: m[1] as 'habit' | 'objective' | 'event' | 'list', name: cap(m[2]) }
  if ((m = t.match(/^(delete|remove|complete|finish|check off) (?:the )?(quest|task|note|habit|objective|list|item|event|marker) (.+)$/))) {
    const remove = m[1] === 'delete' || m[1] === 'remove'
    if (/^(all|everything|every|them)( |$)/.test(m[3])) return null
    if (m[2] === 'quest' && !remove) return { kind: 'complete', query: m[3], questOnly: true }
    return { kind: 'edit', target: m[2] as Target, name: m[3], remove }
  }
  if (/^(?:delete|remove|erase|wipe)\b/.test(t)) return null

  if ((m = t.match(/^(?:go to |open |show |switch to |take me to )?(?:the )?(stat|stats|status|inventory|inv|data|map|radio|system|messages|inbox)(?: tab| screen| page)?$/)))
    return { kind: 'tab', tab: TABS[m[1]] }
  if (/^(next|forward) tab$/.test(t)) return { kind: 'tabstep', delta: 1 }
  if (/^(previous|last|back) tab$/.test(t)) return { kind: 'tabstep', delta: -1 }
  if (/^(up|scroll up|move up|go up)$/.test(t)) return { kind: 'nav', act: 'up' }
  if (/^(down|scroll down|move down|go down)$/.test(t)) return { kind: 'nav', act: 'down' }
  if (/^(select|press|click|confirm|choose|enter|ok|okay|that one)$/.test(t)) return { kind: 'nav', act: 'select' }
  if (/^(top|go to the top|go to top|back to the top|back to top|scroll to the top)$/.test(t)) return { kind: 'nav', act: 'top' }
  if (/^(hide|hide display|hide the display|hide screen|hide the screen|blank|blank the display|hide hud|go dark)$/.test(t)) return { kind: 'hide' }

  if ((m = t.match(/^(?:turn |switch )?(?:the )?(?:flashlight|torch|light) (on|off)$/)) || (m = t.match(/^(?:turn |switch )(on|off) (?:the )?(?:flashlight|torch|light)$/)))
    return { kind: 'torch', on: m[1] === 'on' }

  // media (RADIO)
  if (/^(play|resume|pause|stop|stop music|stop the music|play music|play pause|pause music|pause the music|resume music)$/.test(t)) return { kind: 'media', cmd: 'play_pause', label: 'PLAY/PAUSE' }
  if (/^(next song|next track|skip|skip song|skip track|skip this)$/.test(t)) return { kind: 'media', cmd: 'next', label: 'NEXT TRACK' }
  if (/^(previous song|previous track|last song|last track|go back a song)$/.test(t)) return { kind: 'media', cmd: 'prev', label: 'PREVIOUS TRACK' }
  if (/^(volume up|louder|turn it up|turn the volume up|raise the volume)$/.test(t)) return { kind: 'media', cmd: 'vol_up', label: 'VOLUME UP' }
  if (/^(volume down|quieter|softer|turn it down|turn the volume down|lower the volume)$/.test(t)) return { kind: 'media', cmd: 'vol_down', label: 'VOLUME DOWN' }
  if ((m = t.match(/^(skip|go|jump) (ahead|forward)(?: (\w+))?(?: seconds?)?$/))) return { kind: 'media', cmd: `seek_forward:${num(m[3]) ?? 10}`, label: 'SEEK FORWARD' }
  if ((m = t.match(/^(skip|go|jump) (back|backward|backwards)(?: (\w+))?(?: seconds?)?$/))) return { kind: 'media', cmd: `seek_backward:${num(m[3]) ?? 10}`, label: 'SEEK BACK' }

  // clock holotape
  if ((m = t.match(/^(?:start|begin|set|run) (?:a |the |my )?(timer|focus|focus timer|stopwatch)(?: (?:for |to )?([a-z0-9 ]+?) ?(minutes?|mins?|hours?|hrs?))?$/))) {
    const which = m[1].startsWith('focus') ? 'focus' : m[1] as Timer
    if (!m[2]) return { kind: 'clock', which, op: 'start' }
    const minutes = (num(m[2]) ?? 0) * (m[3].startsWith('h') ? 60 : 1)
    if (which === 'stopwatch' || minutes < 1 || minutes > 180 || !Number.isInteger(minutes)) return null
    return { kind: 'clock', which, op: 'start', minutes }
  }
  if ((m = t.match(/^(?:stop|pause) (?:the |my )?(timer|focus|focus timer|stopwatch)$/))) return { kind: 'clock', which: m[1].startsWith('focus') ? 'focus' : (m[1] as Timer), op: 'pause' }
  if ((m = t.match(/^reset (?:the |my )?(timer|focus|focus timer|stopwatch)$/))) return { kind: 'clock', which: m[1].startsWith('focus') ? 'focus' : (m[1] as Timer), op: 'reset' }
  if (/^lap$/.test(t)) return { kind: 'clock', which: 'stopwatch', op: 'lap' }

  // calendar
  if (/^(?:go to |show )?today$/.test(t)) return { kind: 'cal', to: 'today' }
  if (/^(?:go to |show )?tomorrow$/.test(t)) return { kind: 'cal', to: 'tomorrow' }
  if ((m = t.match(/^(next|previous|last) (day|week|month)$/))) return { kind: 'cal', to: 'step', delta: m[1] === 'next' ? 1 : -1, unit: m[2] as 'day' | 'week' | 'month' }

  // Explicit quest commands never fall through to a task or daily habit.
  if (/^(complete|finish|check off) (the )?quest$/.test(t)) return null
  if ((m = t.match(/^(?:complete|finish|check off) (?:the )?quest (.+)$/)))
    return { kind: 'complete', query: m[1], questOnly: true }

  // adding things by dictation
  if ((m = t.match(/^(?:add|new|create|make) (?:a |an )?(?:quest|task|to do|todo) (.+)$/)) || (m = t.match(/^remind me to (.+)$/))) return { kind: 'addQuest', text: cap(m[1]) }
  if ((m = t.match(/^(?:add|new|create|make|take) (?:a |an )?note (.+)$/)) || (m = t.match(/^note (?:that )?(.+)$/))) return { kind: 'addNote', text: cap(m[1]) }
  if ((m = t.match(/^(?:bought|got|picked up|mark) (.+?)(?: as)? (?:bought|got)$/)) || (m = t.match(/^(?:bought|got|picked up) (.+)$/))) return { kind: 'bought', query: m[1] }
  if ((m = t.match(/^log (.+)$/))) return { kind: 'log', query: m[1] }
  if ((m = t.match(/^(?:complete|finish|done with|check off|tick off|tick|mark) (.+?)(?: (?:as )?(?:done|complete|completed|finished))?$/)) || (m = t.match(/^(.+?)(?: is)? (?:done|completed|finished)$/)))
    return { kind: 'complete', query: m[1] }
  return null
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Require whole words and expose ties to the caller instead of silently picking one. */
export function matches<T>(query: string, items: T[], label: (x: T) => string): T[] {
  const q = normalize(query)
  if (!q) return []
  const exact = items.filter(x => normalize(label(x)) === q)
  if (exact.length) return exact
  const words = q.replace(/^(the|my|a|an) /, '').split(' ')
  return items.filter(x => {
    const tokens = normalize(label(x)).split(' ')
    return words.every(w => tokens.includes(w))
  })
}

// ---------------------------------------------------------------- audio helpers
/** Accepts what the host may send for PCM: Uint8Array, number[] or a base64 string. */
export function toBytes(x: unknown): Uint8Array {
  if (x instanceof Uint8Array) return x
  if (Array.isArray(x)) return Uint8Array.from(x as number[])
  if (typeof x === 'string') { try { return Uint8Array.from(atob(x), c => c.charCodeAt(0)) } catch { return new Uint8Array() } }
  return new Uint8Array()
}
/** RMS of 16-bit little-endian mono samples. */
export function rms16(b: Uint8Array): number {
  const n = Math.floor(b.length / 2)
  if (!n) return 0
  let sum = 0
  for (let i = 0; i < n; i++) { let v = b[2 * i] | (b[2 * i + 1] << 8); if (v & 0x8000) v -= 0x10000; sum += v * v }
  return Math.sqrt(sum / n)
}
export function wav16(chunks: Uint8Array[], rate: number): Uint8Array {
  const len = chunks.reduce((a, c) => a + c.length, 0)
  const out = new Uint8Array(44 + len)
  const dv = new DataView(out.buffer)
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i) }
  str(0, 'RIFF'); dv.setUint32(4, 36 + len, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true)
  dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true)
  dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, len, true)
  let o = 44
  for (const c of chunks) { out.set(c, o); o += c.length }
  return out
}

/** OpenAI-compatible transcription endpoint (OpenAI, Groq...). Returns the recognised text. */
export async function transcribe(base: string, key: string, model: string, wav: Uint8Array): Promise<string> {
  const fd = new FormData()
  fd.append('file', new Blob([wav as unknown as BlobPart], { type: 'audio/wav' }), 'speech.wav')
  fd.append('model', model)
  fd.append('language', 'en')
  fd.append('response_format', 'json')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)
  try {
    const r = await fetch(`${base.replace(/\/$/, '')}/audio/transcriptions`, {
      method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd, signal: controller.signal,
    })
    if (r.status === 401) throw new Error('Check provider and API key')
    if (r.status === 429) throw new Error('Check quota or try later')
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const j = await r.json() as { text?: string }
    return (j.text ?? '').trim()
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Transcription timed out')
    throw error
  } finally { clearTimeout(timeout) }
}

export const VOICE_PRESETS: Record<string, { base: string; model: string }> = {
  openai: { base: 'https://api.openai.com/v1', model: 'whisper-1' },
  groq: { base: 'https://api.groq.com/openai/v1', model: 'whisper-large-v3-turbo' },
}

// Android's score describes the transcript, not whether it matched the grammar.
// Let reversible intents through. A generic select can trigger a purchase or camera.
export function speechGuard(cmd: VoiceCmd, uncertain: boolean) {
  if (!uncertain) return ''
  if (cmd.kind === 'exit' || cmd.kind === 'navigation' || cmd.kind === 'place') return 'UNCERTAIN · REPEAT COMMAND'
  if (cmd.kind === 'edit' && cmd.remove) return 'DELETE UNCERTAIN · USE MANUAL DELETE'
  if (cmd.kind === 'clock' && cmd.op === 'reset') return 'RESET UNCERTAIN · USE CLOCK'
  if (cmd.kind === 'camera' && cmd.action !== 'stop') return 'CAMERA UNCERTAIN · USE UTILITIES'
  if (cmd.kind === 'finder') return 'ALARM UNCERTAIN · USE UTILITIES'
  if (cmd.kind === 'nav' && cmd.act === 'select') return 'SELECTION UNCERTAIN · PRESS TO SELECT'
  return ''
}
