// The Pexx app's native side.
// It defines window.pexx inside the Android app for the React UI.
// Everything is kept in the app's private storage (Directory.Data):
//   auth/login.json      scrypt login record (never in the APK)
//   config.json          stats URL + token for the server's pexx-stats-http (never in the APK)
import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { scryptAsync } from '@noble/hashes/scrypt.js'

type Json = any // eslint-disable-line @typescript-eslint/no-explicit-any

const DATA = Directory.Data
const EXTERNAL = Directory.External
const enc = new TextEncoder()
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const sameBytes = (a: Uint8Array, b: Uint8Array) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0 }

async function readText(path: string): Promise<string | null> {
  try { return (await Filesystem.readFile({ path, directory: DATA, encoding: Encoding.UTF8 })).data as string } catch { return null }
}
async function readJson<T>(path: string, fallback: T): Promise<T> {
  const text = await readText(path)
  if (text == null) return fallback
  try { return JSON.parse(text) as T } catch { return fallback }
}
// Create the parent folder first; writeFile's own `recursive` option can fail when two
// writes race ("Directory ... already exists"), so it is not used.
async function ensureParent(path: string) {
  const parent = path.split('/').slice(0, -1).join('/')
  if (!parent) return
  try { await Filesystem.mkdir({ path: parent, directory: DATA, recursive: true }) }
  catch (error) { if (!/exist/i.test(String((error as Error)?.message || error))) throw error }
}
async function writeText(path: string, data: string) {
  await ensureParent(path)
  await Filesystem.writeFile({ path, data, directory: DATA, encoding: Encoding.UTF8 })
}
// ---------- One-time setup from a computer ----------
// The release build is not debuggable, so the computer cannot write into private storage directly.
// Instead it pushes files with adb into the app's own external folder (Android/data/<app id>/files/provision/),
// and they are moved into private storage when the app starts, then deleted from there.
//   config.json             always replaces the stats URL + token (so the token can be rotated)
//   login.json              only when the phone has no login yet
const exists = async (path: string, directory: Directory) => { try { await Filesystem.stat({ path, directory }); return true } catch { return false } }
const readExternal = async (name: string) => { try { return (await Filesystem.readFile({ path: `provision/${name}`, directory: EXTERNAL, encoding: Encoding.UTF8 })).data as string } catch { return null } }
const isJson = (text: string) => { try { return typeof JSON.parse(text) === 'object' } catch { return false } }

async function provision() {
  if (!(await exists('provision', EXTERNAL))) return
  const config = await readExternal('config.json')
  if (config && isJson(config)) await writeText('config.json', config)
  const login = await readExternal('login.json')
  if (login && isJson(login) && !(await exists('auth/login.json', DATA))) await writeText('auth/login.json', login)
  await Filesystem.rmdir({ path: 'provision', directory: EXTERNAL, recursive: true })
}
const ready = provision().catch(() => Filesystem.rmdir({ path: 'provision', directory: EXTERNAL, recursive: true }).catch(() => {}))

interface Config { statsUrl?: string; statsToken?: string }
const config = () => readJson<Config>('config.json', {})

// ---------- Login (scrypt record) ----------
const SCRYPT = { N: 32768, r: 8, p: 1, dkLen: 32 }
let authenticated = false
let failedLogins = 0

// Checks a password (and the username, when given) against the scrypt login record.
async function checkLogin(username: string | null, password: string) {
  if (failedLogins >= 5) await sleep(1500)
  const record = await readJson<Json>('auth/login.json', null)
  let ok = false
  if (record && record.n === SCRYPT.N && record.r === SCRYPT.r && record.p === SCRYPT.p && typeof record.username === 'string' && typeof record.salt === 'string' && typeof record.hash === 'string') {
    try {
      const hash = await scryptAsync(enc.encode(String(password)), b64(record.salt), SCRYPT)
      const userOk = username === null || sameBytes(enc.encode(String(username)), enc.encode(record.username))
      ok = sameBytes(hash, b64(record.hash)) && userOk
    } catch { ok = false }
  }
  failedLogins = ok ? 0 : failedLogins + 1
  return ok
}

async function login(username: string, password: string) {
  if (typeof username !== 'string' || typeof password !== 'string' || username.length > 128 || password.length > 256) return false
  await ready
  const ok = await checkLogin(username, password)
  authenticated = ok
  return ok
}

// ---------- Live stats (from the server's pexx-live collector, served by pexx-stats-http) ----------
const emptyStats = { groups: [], updated: 0, ageMs: null, connected: false }
const validRow = (row: Json) => row && ['name', 'value', 'status'].every((f) => typeof row[f] === 'string')

async function getStats() {
  if (!authenticated) return emptyStats
  const { statsUrl, statsToken } = await config()
  if (!statsUrl) return emptyStats
  try {
    const response = await Promise.race([
      fetch(statsUrl, { headers: statsToken ? { Authorization: `Bearer ${statsToken}` } : {} }),
      sleep(4000).then(() => { throw new Error('timeout') }),
    ])
    if (!response.ok) return emptyStats
    const body = await response.json()
    if (!Array.isArray(body?.groups)) return emptyStats
    const groups = body.groups
      .filter((g: Json) => typeof g?.name === 'string' && Array.isArray(g.rows))
      .map(({ name, rows }: Json) => ({ name, rows: rows.filter(validRow) }))
      .filter(({ rows }: Json) => rows.length > 0)
    if (!groups.length) return emptyStats
    const updated = Number.isFinite(body.updated) && body.updated > 0 ? body.updated : 0
    const capturedAt = updated ? updated * 1000 : Date.now()
    const ageMs = Date.now() - capturedAt
    return { groups, updated, ageMs: Math.max(0, ageMs), connected: ageMs >= -5000 && ageMs < 20000 }
  } catch {
    return emptyStats
  }
}

if (Capacitor.isNativePlatform()) {
  window.pexx = {
    login,
    getStats,
  } as NonNullable<Window['pexx']>
}
