export function mediaBridgeKeyAccepted(value: string): boolean {
  return /^[a-f0-9]{12}$/i.test(value)
}

export function mediaHandshakeProtocols(pairingCode: string): string[] {
  if (!mediaBridgeKeyAccepted(pairingCode)) return ['robco.v1']
  return [`robco.${pairingCode.toLowerCase()}`, 'robco.v1']
}

export function mediaHandshakeAccepted(serverProtocol: string, offered: string[]): boolean {
  return serverProtocol.length > 0 && offered.includes(serverProtocol)
}

export function mediaSnapshotAccepted(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const message = value as Record<string, unknown>
  return message.app === 'robco-link' && message.version === 1
}

/** True only for complete media snapshots, not bridge error frames. */
export function mediaSnapshotUsable(value: unknown): value is Record<string, unknown> & {
  app: 'robco-link'; version: 1; title: string; artist: string; isPlaying: boolean;
  position: number; duration: number; volume?: number | null; sourceApp?: string | null
} {
  if (!mediaSnapshotAccepted(value)) return false
  const message = value as Record<string, unknown>
  return typeof message.title === 'string'
    && typeof message.artist === 'string'
    && typeof message.isPlaying === 'boolean'
    && typeof message.position === 'number' && Number.isFinite(message.position)
    && typeof message.duration === 'number' && Number.isFinite(message.duration)
}

export type MediaWireCommand =
  | { type: 'play_pause' }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'volume'; delta: number }
  | { type: 'seek'; seconds: number }
  | { type: 'ui_visible' }
  | { type: 'ui_hidden' }

/** Translate the UI's existing labels into a strict bridge command. */
export function mediaWireCommand(command: string): MediaWireCommand | null {
  if (command === 'ui_visible' || command === 'ui_hidden') return { type: command }
  if (command === 'play_pause') return { type: 'play_pause' }
  if (command === 'next' || command === 'prev') return { type: command }
  if (command === 'vol_up') return { type: 'volume', delta: 1 }
  if (command === 'vol_down') return { type: 'volume', delta: -1 }
  const seek = /^seek_(forward|backward):(\d{1,3})$/.exec(command)
  if (seek) {
    const seconds = Number(seek[2])
    if (seconds > 0 && seconds <= 300) return { type: 'seek', seconds: seek[1] === 'forward' ? seconds : -seconds }
  }
  return null
}

/** Android positions are milliseconds. A zero duration means a live or unknown-length stream. */
export function playbackPosition(position: number, duration: number, speed: number, elapsed: number) {
  const now = Math.max(0, position + speed * Math.max(0, elapsed))
  return duration > 0 ? Math.min(duration, now) : now
}

const players = new Map([
  ['com.google.android.youtube', 'YouTube'],
  ['com.google.android.apps.youtube.music', 'YouTube Music'],
  ['com.spotify.music', 'Spotify'],
  ['com.spotify.lite', 'Spotify Lite'],
  ['com.apple.android.music', 'Apple Music'],
  ['com.amazon.mp3', 'Amazon Music'],
  ['org.videolan.vlc', 'VLC'],
  ['com.aspiro.tidal', 'TIDAL'],
])
const browsers = new Set([
  'com.android.chrome','com.chrome.beta','com.chrome.dev','com.chrome.canary','org.chromium.chrome',
  'org.mozilla.firefox','org.mozilla.firefox_beta','org.mozilla.fenix','com.microsoft.emmx',
  'com.sec.android.app.sbrowser','com.brave.browser','com.opera.browser','com.duckduckgo.mobile.android',
  'com.vivaldi.browser','com.android.browser',
])
export function playerName(id: string, label?: string) {
  if (browsers.has(id)) return 'RADIO BROADCAST'
  return players.get(id) || label?.replace(/[\s\u0000-\u001f]+/g,' ').trim().slice(0,64) || 'MEDIA PLAYER'
}
