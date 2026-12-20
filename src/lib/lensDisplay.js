// Text display inside the hero's glasses. Everything is drawn on a small canvas:
// no extra image, no library.

// Glass position per frame pair (frame number / 2, pixels of the 640x715 portrait), interpolated in between:
// [frame, left, right, top at left, top at middle, top at right]
const KEYS = [
  [0, 403, 505, 291.5, 291, 294],
  [8, 350, 503, 289, 289, 291],
  [16, 315, 497, 287, 283.5, 287],
  [24, 248, 485, 290, 284, 286],
  [32, 214, 468, 291, 283, 284],
  [40, 192, 452, 286, 279, 283],
  [46, 177, 436, 287, 279, 285],
  [54, 158, 405, 287, 280, 287],
  [62, 143, 367, 286, 279, 283],
  [70, 130, 325, 286, 279, 282],
  [78, 124, 262, 282, 281, 282],
  [86, 126, 210, 282, 282, 283],
]
const FRONT = 46

export const LENS_BOX = { y: 268, h: 70, w: 640, scale: 2 } // area covered by the canvas

const TEXT_PX = 19
const PX_PER_DEG = 2.5
const HALF_ARC = 65 // the glass wraps 65 degrees on each side of the nose
const BAND = { offset: 7, height: 28 } // text band, above the nose notch
const RAD = Math.PI / 180
const FONT = `700 ${TEXT_PX * 2}px "JetBrains Mono", ui-monospace, monospace`

function glassAt(frame) {
  let k = 0
  while (k < KEYS.length - 2 && frame > KEYS[k + 1][0]) k++
  const a = KEYS[k]
  const b = KEYS[k + 1]
  const t = Math.min(1, Math.max(0, (frame - a[0]) / (b[0] - a[0])))
  const [, left, right, tl, tm, tr] = a.map((v, i) => v + (b[i] - v) * t)
  return { left, right, top: (u) => tl * (1 - u) * (1 - 2 * u) + 4 * tm * u * (1 - u) + tr * u * (2 * u - 1) }
}

function textStrip(text, pad) {
  const canvas = document.createElement('canvas')
  let ctx = canvas.getContext('2d')
  ctx.font = FONT
  canvas.width = Math.ceil(ctx.measureText(text).width) + pad * 2
  canvas.height = BAND.height * 2
  ctx = canvas.getContext('2d') // resizing resets the context
  ctx.font = FONT
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#d8f7ff'
  ctx.shadowColor = '#00c2ff'
  ctx.shadowBlur = 12
  ctx.fillText(text, pad, canvas.height / 2 + 1)
  ctx.fillText(text, pad, canvas.height / 2 + 1)
  return canvas
}

export function createLensDisplay(canvas, words) {
  const ctx = canvas.getContext('2d')
  const { w, h, y: boxY, scale } = LENS_BOX
  const ticker = textStrip(`${words.join('  •  ').toUpperCase()}  •  `, 0)
  const messages = new Map()
  let message = null
  let power = 0 // 0 = off, 1 = on
  let offset = 0
  let blend = 0 // 0 = ticker, 1 = message

  const say = (text) => {
    if (text && !messages.has(text)) messages.set(text, textStrip(text.toUpperCase(), 10))
    if (text) message = messages.get(text)
    say.active = Boolean(text)
  }

  const draw = (frame, dt) => {
    power = Math.min(1, power + dt / 0.9)
    offset += dt * 34
    blend += ((say.active ? 1 : 0) - blend) * Math.min(1, dt * 12)
    const flicker = power < 1 && Math.sin(power * 46) < -0.2 ? 0.25 : 1
    const light = power * flicker

    const g = glassAt(frame)
    const width = g.right - g.left
    const yaw = ((FRONT - frame) / FRONT) * 85
    const from = Math.sin(Math.max(-72, yaw - HALF_ARC) * RAD)
    const to = Math.sin(Math.min(80, yaw + HALF_ARC) * RAD)

    ctx.setTransform(scale, 0, 0, scale, 0, -boxY * scale)
    ctx.clearRect(0, boxY, w, h)

    const slice = 2
    for (let x = 0; x < width; x += slice) {
      const u = (x + slice / 2) / width
      const edge = Math.min(1, Math.min(u, 1 - u) * 9)
      const top = g.top(u) + BAND.offset

      // Dim the glass behind the text so it stays readable over reflections
      ctx.globalAlpha = 0.62 * edge * light
      ctx.fillStyle = '#021026'
      ctx.fillRect(g.left + x, top - 3, slice, BAND.height + 3)

      if (blend < 0.98) {
        const at = (s) => Math.asin(from + (to - from) * Math.min(1, s)) / RAD - yaw
        const a0 = at(x / width)
        const a1 = at((x + slice) / width)
        let sx = ((a0 * PX_PER_DEG + offset) * 2) % ticker.width
        if (sx < 0) sx += ticker.width
        const sw = Math.max(1, (a1 - a0) * PX_PER_DEG * 2)
        ctx.globalAlpha = edge * light * (1 - blend)
        ctx.drawImage(ticker, Math.min(sx, ticker.width - sw), 0, sw, ticker.height, g.left + x, top, slice, BAND.height)
      }
    }

    if (message && blend > 0.02) {
      // Short message, scaled to fit the visible glass
      const fit = Math.min(1, (width * 0.94) / (message.width / 2))
      const mw = (message.width / 2) * fit
      const mh = BAND.height * fit
      const step = 2
      for (let x = 0; x < mw; x += step) {
        const u = (width - mw) / 2 / width + x / width
        ctx.globalAlpha = light * blend
        ctx.drawImage(
          message,
          (x / mw) * message.width, 0, (step / mw) * message.width, message.height,
          g.left + u * width, g.top(u) + BAND.offset + (BAND.height - mh) / 2, step, mh,
        )
      }
    }
    ctx.globalAlpha = 1
  }

  return { draw, say }
}
