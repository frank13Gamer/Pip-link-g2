// No key or passphrase goes into the save. Web Crypto requires a secure context.
export type LockedToken = { salt: number[]; iv: number[]; cipher: number[] }
async function derive(pass: string, salt: number[]) {
  if (pass.length < 12) throw Error('Use at least 12 characters.')
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', iterations: 600000, hash: 'SHA-256', salt: new Uint8Array(salt) },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function lockToken(value: string, pass: string): Promise<LockedToken> {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await derive(pass, salt),
    new TextEncoder().encode(value),
  )
  return { salt, iv: Array.from(iv), cipher: Array.from(new Uint8Array(cipher)) }
}
export async function unlockToken(record: LockedToken, pass: string) {
  const raw = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(record.iv) },
    await derive(pass, record.salt),
    new Uint8Array(record.cipher),
  )
  return new TextDecoder().decode(raw)
}
