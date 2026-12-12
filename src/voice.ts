/** Voice control: command grammar (pure, testable), PCM helpers and a speech-to-text client. */

export type TabName = 'STAT' | 'INV' | 'DATA' | 'MAP' | 'RADIO' | 'SYSTEM'
export type Timer = 'timer' | 'focus' | 'stopwatch'
export type VoiceCmd =
  | { kind: 'tab'; tab: TabName }
  | { kind: 'tabstep'; delta: 1 | -1 }
  | { kind: 'nav'; act: 'up' | 'down' | 'select' | 'top' }
  | { kind: 'hide' }
  | { kind: 'media'; cmd: string; label: string }
  | { kind: 'clock'; which: Timer; op: 'start' | 'pause' | 'reset' | 'lap'; minutes?: number }
  | { kind: 'addQuest'; text: string }
  | { kind: 'addNote'; text: string }
  | { kind: 'complete'; query: string }
  | { kind: 'bought'; query: string }
  | { kind: 'log'; query: string }
  | { kind: 'cal'; to: 'today' | 'tomorrow' | 'step'; delta?: number; unit?: 'day' | 'week' | 'month' }
  | { kind: 'torch'; on: boolean }

const TABS: Record<string, TabName> = {
  stat: 'STAT', stats: 'STAT', status: 'STAT', inventory: 'INV', inv: 'INV', data: 'DATA', map: 'MAP', radio: 'RADIO', system: 'SYSTEM',
}
const WORDNUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  fifteen: 15, twenty: 20, thirty: 30, forty: 40, fortyfive: 45, sixty: 60 }

export function normalize(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\b(hey|ok|okay) (pip boy|pipboy|pip-boy)\b/g, ' ')
    .replace(/\b(pip boy|pipboy|computer|please)\b/g, ' ').replace(/\s+/g, ' ').trim()
}
const num = (s?: string) => (s === undefined ? undefined : /^\d+$/.test(s) ? parseInt(s, 10) : WORDNUM[s])

export function parseCommand(raw: string): VoiceCmd | null {
  const t = normalize(raw)
  if (!t) return null
  let m: RegExpMatchArray | null

  if ((m = t.match(/^(?:go to |open |show |switch to |take me to )?(?:the )?(stat|stats|status|inventory|inv|data|map|radio|system)(?: tab| screen| page)?$/)))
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
  if ((m = t.match(/^(?:start|begin|set|run) (?:a |the |my )?(timer|focus|focus timer|stopwatch)(?: (?:for|to))?(?: (\w+) ?(?:minutes?|mins?))?$/)))
    return { kind: 'clock', which: m[1].startsWith('focus') ? 'focus' : (m[1] as Timer), op: 'start', minutes: num(m[2]) }
  if ((m = t.match(/^(?:stop|pause) (?:the |my )?(timer|focus|focus timer|stopwatch)$/))) return { kind: 'clock', which: m[1].startsWith('focus') ? 'focus' : (m[1] as Timer), op: 'pause' }
  if ((m = t.match(/^reset (?:the |my )?(timer|focus|focus timer|stopwatch)$/))) return { kind: 'clock', which: m[1].startsWith('focus') ? 'focus' : (m[1] as Timer), op: 'reset' }
  if (/^lap$/.test(t)) return { kind: 'clock', which: 'stopwatch', op: 'lap' }

  // calendar
  if (/^(?:go to |show )?today$/.test(t)) return { kind: 'cal', to: 'today' }
  if (/^(?:go to |show )?tomorrow$/.test(t)) return { kind: 'cal', to: 'tomorrow' }
  if ((m = t.match(/^(next|previous|last) (day|week|month)$/))) return { kind: 'cal', to: 'step', delta: m[1] === 'next' ? 1 : -1, unit: m[2] as 'day' | 'week' | 'month' }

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

/** Best fuzzy match: every query word must appear in the label; prefers exact, then prefix, then shortest label. */
export function bestMatch<T>(query: string, items: T[], label: (x: T) => string): T | null {
  const q = normalize(query).replace(/^(the|my|a|an) /, '')
  const words = q.split(' ').filter(Boolean)
  if (!words.length) return null
  let best: { item: T; score: number } | null = null
  for (const item of items) {
    const l = normalize(label(item))
    if (!words.every(w => l.includes(w))) continue
    const score = (l === q ? 1000 : l.startsWith(q) ? 500 : 100) - l.length
    if (!best || score > best.score) best = { item, score }
  }
  return best?.item ?? null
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
