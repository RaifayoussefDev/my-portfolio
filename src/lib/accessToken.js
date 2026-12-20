// Signed, short-lived access token: the idea behind the QR access demo.
// Demo only: the key is created in the visitor's browser. In production it stays on the server.
export const PERIOD = 10 // seconds
const MEMBER = 'DEMO24'
const DEVICE = 'A7F3' // phone registered for this member

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()

let keyPromise
const getKey = () =>
  (keyPromise ??= crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']))

async function sign(body) {
  const mac = await crypto.subtle.sign('HMAC', await getKey(), new TextEncoder().encode(body))
  return hex(new Uint8Array(mac).slice(0, 8))
}

const currentWindow = () => Math.floor(Date.now() / 1000 / PERIOD)

/** age: how many periods ago the token was issued (a screenshot is an old token). */
export async function createToken({ age = 0, device = DEVICE } = {}) {
  const nonce = hex(crypto.getRandomValues(new Uint8Array(2)))
  const body = `${MEMBER}.${device}.${(currentWindow() - age).toString(36).toUpperCase()}.${nonce}`
  return `${body}.${await sign(body)}`
}

/** Runs the checks in order and stops at the first failure. */
export async function verifyToken(token, { paid = true } = {}) {
  const cut = token.lastIndexOf('.')
  const body = token.slice(0, cut)
  const [, device, issued] = body.split('.')
  const age = currentWindow() - parseInt(issued, 36)
  const checks = [
    { id: 'signature', ok: (await sign(body)) === token.slice(cut + 1) },
    { id: 'fresh', ok: age >= 0 && age <= 1 },
    { id: 'device', ok: device === DEVICE },
    { id: 'paid', ok: paid },
  ]
  const failed = checks.findIndex((c) => !c.ok)
  return { granted: failed === -1, checks: failed === -1 ? checks : checks.slice(0, failed + 1) }
}
