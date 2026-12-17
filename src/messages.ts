// Only display local copy, never echo a provider error or draft.
export function beeperIssue(code: string) {
  switch (code) {
    case 'SEND_DENIED': return 'Grant SEND in ROB-CO'
    case 'READ_DENIED': return 'Grant READ in ROB-CO'
    case 'PROVIDER_SECURITY': return 'Access blocked · check Beeper settings'
    case 'DISABLED': return 'Enable Beeper in ROB-CO'
    case 'UNAVAILABLE': return 'Beeper provider unavailable'
    case 'INVALID_ROOM': return 'Reopen chat from inbox'
    case 'INVALID_TEXT': return 'Edit reply · 1–320 characters'
    case 'DUPLICATE': return 'Legacy attempt · inspect chat'
    case 'ROOM_ABSENT': return 'Receipt lacks room · inspect chat'
    case 'INSERT_SECURITY': return 'Insert access error · inspect chat'
    case 'INSERT_REMOTE': return 'Insert interrupted · inspect chat'
    case 'UNKNOWN_SEND': return 'Unknown attempt · refresh chat'
    case 'ALREADY_ACCEPTED': return 'Already accepted · refresh chat'
    case 'STORAGE': return 'Check ROB-CO storage'
    case 'NULL_INSERT': return 'Insert rejected · review to retry'
    case 'PREPARE_FAILED': return 'Reply setup failed · retry'
    case 'INSERT_ARGUMENT': return 'Insert argument error · check Beeper'
    case 'INSERT_EXCEPTION': return 'Insert failed · check Beeper'
    case 'MALFORMED_URI': return 'Malformed receipt · check Beeper'
    case 'MISSING_ID': return 'No message ID · check Beeper'
    case 'ROOM_MISMATCH': return 'Room mismatch · check Beeper'
    case 'POST_INSERT': return 'After insert · check Beeper'
    case 'BAD_RECEIPT': return 'Invalid receipt · check Beeper'
    case 'QUERY_FAILED': return 'Beeper read failed'
    case 'INVALID_REQUEST': return 'Review reply again'
    default: return 'Provider error · check Beeper'
  }
}

export type Privacy = 'FULL' | 'PRIVATE' | 'OFF'
export type Preferences = { privacy: Privacy; replies: string[]; observe: boolean }
export const defaults: Preferences = {
  privacy: 'PRIVATE',
  observe: false,
  replies: [
    'On my way',
    'Give me a minute',
    "I'll get back to you",
    'Sounds good',
    'Yes',
    'No',
    'Thanks!',
    "Can't talk right now",
  ],
}
export type Chat = {
  roomId: string
  title: string
  protocol: string
  unreadCount: number
  messagePreview?: string
  timestamp: number
}
export type Message = {
  roomId: string
  sender: string
  text: string
  isDeleted: boolean
  isOutgoing: boolean
  timestamp: number
}
type Status = {
  enabled: boolean
  available: boolean
  read: boolean
  send: boolean
  revision: number
  lastRefresh: number
}
export function priority(a: Chat, b: Chat) {
  return Number(b.unreadCount > 0) - Number(a.unreadCount > 0) || b.timestamp - a.timestamp
}
export function clean(text: string) {
  return text
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
export function preview(chat: Chat, mode: Privacy) {
  return mode === 'FULL' ? clean(chat.messagePreview || '') : mode === 'PRIVATE' ? 'PRIVATE' : ''
}
export function draftId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join(
    '',
  )
}

export function sendStatus(state: unknown) {
  switch (state) {
    case 'CONFIRMED_SENT': return 'Accepted · discard draft after checking chat'
    case 'REJECTED': return 'Rejected · refresh chat and review draft'
    case 'NOT_ATTEMPTED': return 'No record · verify in Beeper first'
    default: return 'Unknown · inspect Beeper before sending'
  }
}

export class Inbox {
  chats: Chat[] = []
  history: Message[] = []
  room?: Chat
  status?: Status
  note = 'Refresh to connect'
  busy = false
  stale = true
  private read?: AbortController
  private version = 0
  private revision = -1
  private host: string
  private key: () => string
  private update: () => void
  constructor(host:string, key:()=>string, update:()=>void) {
    this.host=host
    this.key=key
    this.update=update
  }
  reset(reason: string) {
    this.version++
    this.read?.abort()
    this.read = undefined
    this.busy = false
    this.chats = []
    this.history = []
    this.room = this.status = undefined
    this.note = reason
    this.stale = true
    this.revision = -1
    this.update()
  }
  async request(action: 'status' | 'chats' | 'messages' | 'send', params: Record<string, unknown> = {}) {
    if (this.busy) return false
    const key = this.key(),
      version = this.version
    if (!key) {
      this.reset('Pair ROB-CO Link 3.12')
      return false
    }
    const controller = new AbortController()
    // An accepted send cannot be undone by leaving a screen.
    if (action !== 'send') this.read = controller
    const timer = setTimeout(() => controller.abort(), 10000)
    this.busy = true
    if (action !== 'status') this.note = action === 'send' ? 'Sending…' : 'Loading…'
    this.update()
    try {
      const response = await fetch(this.host + '/beeper/' + action, {
        method: 'POST',
        redirect: 'error',
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
        headers: { 'X-Pip-Key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      if (!response.ok) throw Error()
      const data = await response.json()
      if (key !== this.key() || version !== this.version) return false
      if (action === 'send' && data.error) {
        this.note = beeperIssue(data.error)
        this.stale = true
        if (['READ_DENIED','DISABLED','UNAVAILABLE','INVALID_ROOM','PROVIDER_SECURITY'].includes(data.error))
          this.reset(this.note)
        return false
      }
      if (!data.enabled || !data.available || !data.read) {
        this.reset(
          data.error
            ? beeperIssue(data.error)
            : !data.enabled
              ? 'Enable Beeper in ROB-CO'
              : !data.available
                ? 'Beeper unavailable'
                : 'Grant Beeper read access',
        )
        return false
      }
      this.status = data
      if (action === 'status') {
        if (data.revision !== this.revision) this.stale = true
        if (params.requestId) this.note = sendStatus(data.sendState)
      } else if (action === 'send') {
        this.stale = true
        this.note = data.accepted === true ? 'Accepted by Beeper' : 'Unconfirmed · check Beeper'
        return data.accepted === true
      } else {
        if (!Array.isArray(data.rows)) throw Error()
        if (action === 'chats') {
          this.chats = data.rows.filter((c: Chat) => c.roomId)
            .map((c:Chat)=>({...c,title:clean(c.title || '') || 'Unnamed chat'})).sort(priority)
          this.room = undefined
          this.history = []
        } else {
          if (!this.room || params.roomId !== this.room.roomId) return false
          this.history = data.rows
            .filter((m: Message) => m.roomId === params.roomId)
            .sort((a: Message, b: Message) => b.timestamp - a.timestamp)
        }
        this.note = data.rows.length ? 'Updated' : 'Empty'
        this.revision = data.revision
        this.stale = false
      }
      return true
    } catch {
      if (version === this.version)
        this.reset(action === 'send' ? 'Send unknown · check Beeper' : 'Disconnected · check helper')
      return false
    } finally {
      clearTimeout(timer)
      if (controller === this.read) this.read = undefined
      if (version === this.version) {
        this.busy = false
        this.update()
      }
    }
  }
}

export type Review = {
  id: string
  roomId: string
  text: string
  page: number
  lines: string[]
  ready: number
}
export function canConfirm(
  review: Review | undefined,
  selected: string | undefined,
  value: string,
  now: number,
) {
  return (
    !!review &&
    review.roomId === selected &&
    review.text === value &&
    now >= review.ready &&
    review.page + 3 >= review.lines.length &&
    review.lines.length > 0
  )
}

// Both views share a session. A hidden display alone cannot keep it alive.
export function inboxVisible(background: boolean, phoneOpen: boolean, hudOpen: boolean) {
  return !background && (phoneOpen || hudOpen)
}
