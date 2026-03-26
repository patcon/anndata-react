// Seeded PRNG (mulberry32) for stable demo data
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Interpolate between two [r,g,b] colors at t in [0,1]
function lerpColor(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

const RED: [number, number, number] = [220, 20, 20]
const YELLOW: [number, number, number] = [255, 255, 0]
const GREEN: [number, number, number] = [0, 180, 0]

function valueToColor(v: number, nanTransparent: boolean): [number, number, number, number] {
  if (isNaN(v)) return [255, 255, 255, nanTransparent ? 0 : 255]
  const clamped = Math.max(-1, Math.min(1, v))
  let rgb: [number, number, number]
  if (clamped <= 0) {
    rgb = lerpColor(RED, YELLOW, clamped + 1)  // -1→RED, 0→YELLOW
  } else {
    rgb = lerpColor(YELLOW, GREEN, clamped)    // 0→YELLOW, 1→GREEN
  }
  return [rgb[0], rgb[1], rgb[2], 255]
}

export function paintHeatmapCanvas(
  data: Float32Array,
  rows: number,
  cols: number,
  nanTransparent: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext('2d')!
  const imageData = ctx.createImageData(cols, rows)
  const buf = imageData.data

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = data[r * cols + c]
      const [red, green, blue, alpha] = valueToColor(v, nanTransparent)
      const idx = (r * cols + c) * 4
      buf[idx] = red
      buf[idx + 1] = green
      buf[idx + 2] = blue
      buf[idx + 3] = alpha
    }
  }

  ctx.putImageData(imageData, 0, 0)
  return canvas
}

export function generateDemoHeatmap(rows: number, cols: number, seed: number): Float32Array {
  const rand = mulberry32(seed)
  const data = new Float32Array(rows * cols)
  for (let i = 0; i < data.length; i++) {
    const r = rand()
    if (r < 0.05) {
      data[i] = NaN
    } else {
      data[i] = (rand() * 2 - 1) * 1.2
    }
  }
  return data
}
