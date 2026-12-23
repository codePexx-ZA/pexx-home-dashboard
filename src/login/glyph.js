export const REEL = 'ABCDEFGHIJKLMNOQRSTUVWXYZ0123456789@#$%&*'
export const FILL = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789@#$%&*+=<>?/~^'
export const FLIP_MS = 50
export const SPIN_MS = 600
export const WAVE_MS = 26

export function settledGlyph(col, row) {
  return FILL[(col * 17 + row * 31) % FILL.length]
}

export function cellGlyph(ink, col, row, now) {
  if (!ink) return ' '
  const start = (col + row * 0.4) * WAVE_MS
  if (now < start) return ' '
  const elapsed = now - start
  if (elapsed >= SPIN_MS) return settledGlyph(col, row)
  return REEL[Math.floor(elapsed / FLIP_MS) % REEL.length]
}

export function waveDuration(cols, rows) {
  const lastStart = ((cols - 1) + (rows - 1) * 0.4) * WAVE_MS
  return lastStart + SPIN_MS
}

