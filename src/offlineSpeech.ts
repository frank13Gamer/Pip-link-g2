type Response = { session?: string; error?: string; ready?: boolean; text?: string; uncertain?: boolean }

/** The paired helper owns the mic. Only a final transcript crosses loopback. */
export async function listenOffline(request: (path: string) => Promise<Response | null>, onReady: () => void) {
  const start = await request('/speech')
  if (!start?.session) throw new Error(start?.error || 'Check TorchBridge 2.1 and pairing')
  const end = Date.now() + 15000
  let ready = false
  while (Date.now() < end) {
    await new Promise(resolve => setTimeout(resolve, 200))
    const result = await request('/speech/' + encodeURIComponent(start.session))
    if (!result || result.error) throw new Error(result?.error || 'Lost TorchBridge connection')
    if (result.text) return { text: result.text, uncertain: !!result.uncertain }
    if (result.ready && !ready) { ready = true; onReady() }
  }
  throw new Error('Offline speech timed out')
}
