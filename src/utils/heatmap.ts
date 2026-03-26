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

function valueToColor(v: number, nanTransparent: boolean): [number, number, number, number] {
  if (isNaN(v)) return [255, 255, 255, nanTransparent ? 0 : 255]
  if (v > 0) return [0, 180, 0, 255]    // green
  if (v < 0) return [220, 20, 20, 255]  // red
  return [255, 255, 0, 255]             // yellow (exactly 0)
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
