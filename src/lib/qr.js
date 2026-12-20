// Minimal QR encoder: version 3 (29x29), error correction L, byte mode, up to 53 characters.
// Enough for the access demo, and avoids shipping a library.
const SIZE = 29
const DATA = 55
const ECC = 15

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x
  LOG[x] = i
  x = x & 128 ? (x << 1) ^ 0x11d : x << 1
}
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0)

function errorCorrection(data) {
  let gen = [1]
  for (let i = 0; i < ECC; i++) {
    const next = new Array(gen.length + 1).fill(0)
    gen.forEach((g, j) => {
      next[j] ^= g
      next[j + 1] ^= mul(g, EXP[i])
    })
    gen = next
  }
  const rest = [...data, ...new Array(ECC).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i]
    if (lead) gen.forEach((g, j) => { rest[i + j] ^= mul(g, lead) })
  }
  return rest.slice(data.length)
}

/** Returns a 29x29 array of rows; true = dark module. */
export function encodeQr(text) {
  const bytes = new TextEncoder().encode(text)
  if (bytes.length > 53) throw new Error('QR text too long')

  const bits = []
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1)
  }
  push(4, 4)
  push(bytes.length, 8)
  bytes.forEach((b) => push(b, 8))
  push(0, Math.min(4, DATA * 8 - bits.length))
  while (bits.length % 8) bits.push(0)
  const data = []
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let pad = 0xec; data.length < DATA; pad ^= 0xec ^ 0x11) data.push(pad)
  const stream = [...data, ...errorCorrection(data)]

  const grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill(null))
  const set = (r, c, v) => {
    if (r >= 0 && c >= 0 && r < SIZE && c < SIZE) grid[r][c] = Boolean(v)
  }
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3))
        set(r0 + r, c0 + c, ring !== 2 && ring !== 4)
      }
    }
  }
  finder(0, 0)
  finder(0, SIZE - 7)
  finder(SIZE - 7, 0)
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) set(22 + r, 22 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1)
  }
  for (let i = 8; i < SIZE - 8; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }

  // Format information: level L, mask 0
  let rem = 0b01000
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537)
  const format = ((0b01000 << 10) | rem) ^ 0x5412
  const f = (i) => (format >> i) & 1
  for (let i = 0; i <= 5; i++) set(i, 8, f(i))
  set(7, 8, f(6))
  set(8, 8, f(7))
  set(8, 7, f(8))
  for (let i = 9; i < 15; i++) set(8, 14 - i, f(i))
  for (let i = 0; i < 8; i++) set(8, SIZE - 1 - i, f(i))
  for (let i = 8; i < 15; i++) set(SIZE - 15 + i, 8, f(i))
  set(SIZE - 8, 8, 1)

  let n = 0
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let v = 0; v < SIZE; v++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j
        const r = ((right + 1) & 2) === 0 ? SIZE - 1 - v : v
        if (grid[r][c] !== null) continue
        const bit = n < stream.length * 8 ? (stream[n >> 3] >> (7 - (n & 7))) & 1 : 0
        grid[r][c] = Boolean(bit ^ ((r + c) % 2 === 0 ? 1 : 0))
        n++
      }
    }
  }
  return grid
}
