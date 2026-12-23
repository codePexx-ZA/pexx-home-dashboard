import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { cellGlyph, FLIP_MS, waveDuration } from './glyph.js'
import logoUrl from '../assets/pexx-p-transparent.png'
import './login.css'

const COLS = 124
const ROWS = 84

function rasterLogo(image: HTMLImageElement, cols: number, rows: number, cellAspect: number) {
  const scale = 6
  const mask = Array.from({ length: rows }, () => Array(cols).fill(false))
  const src = document.createElement('canvas')
  src.width = image.naturalWidth
  src.height = image.naturalHeight
  const source = src.getContext('2d', { willReadFrequently: true })
  if (!source) return mask
  source.drawImage(image, 0, 0)
  const srcPixels = source.getImageData(0, 0, src.width, src.height).data
  let minX = src.width
  let minY = src.height
  let maxX = 0
  let maxY = 0
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      if (srcPixels[(y * src.width + x) * 4 + 3] < 48) continue
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
  if (maxX <= minX || maxY <= minY) return blockP(cols, rows)
  const glyphW = maxX - minX + 1
  const glyphH = maxY - minY + 1
  const canvas = document.createElement('canvas')
  canvas.width = cols * scale
  canvas.height = rows * scale
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return mask
  const target = (glyphW / glyphH) / (cellAspect || 0.55)
  let drawW = canvas.width
  let drawH = drawW / target
  if (drawH > canvas.height) {
    drawH = canvas.height
    drawW = drawH * target
  }
  ctx.drawImage(image, minX, minY, glyphW, glyphH, (canvas.width - drawW) / 2, (canvas.height - drawH) / 2, drawW, drawH)
  const { data, width } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const samples = scale * scale
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let ink = 0
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) ink += data[((y * scale + sy) * width + x * scale + sx) * 4 + 3]
      }
      mask[y][x] = ink / samples > 36
    }
  }
  const count = mask.reduce((total, row) => total + row.filter(Boolean).length, 0)
  return count > 80 ? mask : blockP(cols, rows)
}

function blockP(cols: number, rows: number) {
  const mask = Array.from({ length: rows }, () => Array(cols).fill(false))
  const x0 = Math.round(cols * 0.18)
  const stem = Math.round(cols * 0.38)
  const y0 = Math.round(rows * 0.04)
  const y1 = Math.round(rows * 0.96)
  const bowlBottom = Math.round(rows * 0.56)
  const outer = Math.round(cols * 0.9)
  const innerL = Math.round(cols * 0.46)
  const innerR = Math.round(cols * 0.78)
  const innerT = Math.round(rows * 0.12)
  const innerB = Math.round(rows * 0.44)
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < stem; x++) mask[y][x] = true
  }
  for (let y = y0; y < bowlBottom; y++) {
    for (let x = stem; x < outer; x++) {
      const hollow = x >= innerL && x < innerR && y >= innerT && y < innerB
      if (!hollow) mask[y][x] = true
    }
  }
  const serif = Math.max(1, Math.round(rows * 0.025))
  for (let y = y0; y < y0 + serif; y++) {
    for (let x = Math.round(cols * 0.12); x < stem + Math.round(cols * 0.04); x++) mask[y][x] = true
  }
  for (let y = y1 - serif; y < y1; y++) {
    for (let x = Math.round(cols * 0.12); x < stem + Math.round(cols * 0.06); x++) mask[y][x] = true
  }
  return mask
}

function cellAspectOf(node: HTMLElement) {
  const probe = document.createElement('span')
  probe.textContent = 'M'
  probe.style.font = getComputedStyle(node).font
  probe.style.lineHeight = '1'
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  document.body.appendChild(probe)
  const box = probe.getBoundingClientRect()
  probe.remove()
  return box.width > 0 && box.height > 0 ? box.width / box.height : 0.55
}

export default function Login({ onEnter }: { onEnter: () => void }) {
  const markRef = useRef<HTMLPreElement>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const node = markRef.current
    if (!node) return
    let stop = false
    let timer = 0
    const image = new Image()
    image.onload = () => {
      if (stop) return
      const mask = rasterLogo(image, COLS, ROWS, cellAspectOf(node))
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const started = performance.now()
      const doneAt = waveDuration(COLS, ROWS)
      const paint = () => {
        const now = reduced ? doneAt : performance.now() - started
        let text = ''
        for (let y = 0; y < ROWS; y++) {
          for (let x = 0; x < COLS; x++) text += cellGlyph(Boolean(mask[y][x]), x, y, now)
          text += '\n'
        }
        node.textContent = text
        if (!reduced && now < doneAt) timer = window.setTimeout(paint, FLIP_MS)
      }
      paint()
    }
    image.src = logoUrl
    return () => { stop = true; window.clearTimeout(timer) }
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const accepted = await window.pexx?.login(username.trim(), password)
    if (accepted) onEnter()
    else setError('Those credentials are not recognised.')
  }

  return (
    <main className="login-screen">
      <pre ref={markRef} className="login-mark" aria-hidden="true" />
      <div className="login-entry">
        <h1 className="login-title">Pexx Industries</h1>
        <form className="login-form" onSubmit={(event) => { void submit(event) }}>
          <label>
            <span>Username</span>
            <input
              name="username"
              autoComplete="username"
              autoFocus
              spellCheck={false}
              value={username}
              onChange={(event) => { setUsername(event.target.value); setError('') }}
            />
          </label>
          <label>
            <span>Password</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError('') }}
            />
          </label>
          <button type="submit">Enter</button>
          {error ? <p className="login-error" role="alert">{error}</p> : null}
        </form>
      </div>
    </main>
  )
}
