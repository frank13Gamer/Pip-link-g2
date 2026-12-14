export const sections = ['WEAPONS', 'APPAREL', 'AID', 'HOLO', 'UTILITIES'] as const
export const tapes = ['LIST', 'CLOCK', 'NOTES', 'BOS QUARTERMASTER']
export const mapMenu = ['NAVIGATOR', 'MAP MARKERS']
export const navMenu = ['VIEW GUIDANCE', 'FAVORITES', 'RECENT', 'START / RECALCULATE', 'STOP NAVIGATION', 'G2 MAP', 'BACK TO MAP']
export type Status = 'STATUS' | 'CHARACTER STATUS' | 'DEVICES STATUS'
export function toggleStatus(current: Status): Status {
  return current === 'CHARACTER STATUS' ? 'DEVICES STATUS' : 'CHARACTER STATUS'
}

export type Service = 'openai' | 'groq' | 'maps'
export type Keys = Partial<Record<Service, string>>
export function migrateKeys(keys: Keys = {}, provider: Service, previous: string): Keys {
  const result: Keys = {}
  for (const name of ['openai', 'groq', 'maps'] as const) {
    const value = keys[name] ?? (name === provider && name !== 'maps' ? previous : '')
    if (typeof value === 'string' && value.trim()) result[name] = value.trim()
  }
  return result
}

export const navigationMenu = (active: boolean) => active ? [...navMenu,'RADIO'] : navMenu
export const playerActions = [
  ['BACK', ''], ['PLAY / PAUSE', 'play_pause'], ['PREV', 'prev'], ['NEXT', 'next'],
  ['VOL −', 'vol_down'], ['VOL +', 'vol_up'],
] as const
export function navigationActions(available: boolean, volume: boolean) {
  return playerActions.slice(0, available ? volume ? 6 : 4 : 1)
}
