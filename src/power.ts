export const profiles = ['STANDARD', 'POWER SAVER', 'MAX PERFORMANCE'] as const
export type Profile = typeof profiles[number]
export function profile(value: unknown): Profile {
  return profiles.find(p => p === value) ?? 'STANDARD'
}

export function powerPolicy(p: Profile, state: {
  foreground: boolean; connected: boolean; hudMap: boolean; phoneMap: boolean
  navigation: boolean; stationary: boolean; compass: boolean
}) {
  const saver = p === 'POWER SAVER', max = p === 'MAX PERFORMANCE'
  const display = state.foreground && state.connected
  const viewing = state.foreground && (state.phoneMap || (state.connected && state.hudMap))
  const navigation = state.navigation
  const browse = max ? 2000 : saver ? 6000 : 4000
  const interval = navigation ? (max && viewing ? 750 : 1000)
    : viewing ? Math.min(10000, browse * (state.stationary ? 2 : 1)) : 0
  return {
    display, viewing, interval, high: navigation,
    heading: viewing && state.compass ? (navigation || max ? 1000 : saver ? 3000 : 2000) : 0,
    frame: max ? 1000 : saver && !navigation ? 2400 : 1400,
    animate: display && !saver,
    idle: saver ? 10000 : 5000,
  }
}

export function locationChange(active: number, high: boolean, next: ReturnType<typeof powerPolicy>) {
  return active !== next.interval || (active > 0 && high !== next.high)
}
