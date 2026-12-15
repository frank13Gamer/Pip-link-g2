// One active render and one replaceable request. Navigation never waits for the image lane.
export function latestFrame(run: () => Promise<void>, report: (error: unknown) => void) {
  let active = false
  let pending = false
  return async function request() {
    pending = true
    if (active) return
    active = true
    try {
      while (pending) {
        pending = false
        try { await run() } catch (error) { report(error) }
      }
    } finally { active = false }
  }
}

// Only successful writes update the caller's cache. Failed fields remain eligible.
export function changedFields(last: Record<number,string>, next: Record<number,string>) {
  return Object.keys(next).map(Number).filter(id => last[id] !== next[id])
}
