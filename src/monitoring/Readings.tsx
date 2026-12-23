import { Activity, CircleHelp, Laptop, Monitor, Router, Server, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DataCard, Metric, PageIntro, SectionTitle } from '../dashboard-ui'

import { ageLabel, groupOf, modeOf, rowOf } from './stats'
import type { Group, Row, Snapshot } from './stats'

const problem = (status: string) => status === 'bad' || status === 'warn'
function statusClass(status: string) {
  if (status === 'ok') return 'online'
  if (status === 'bad') return 'blocked'
  if (status === 'info') return 'info'
  return 'pending'
}
function statusLabel(status: string) {
  if (status === 'ok') return 'OK'
  if (status === 'bad') return 'Down'
  if (status === 'warn') return 'Warning'
  if (status === 'todo') return 'Not set up'
  if (status === 'idle') return 'Offline'
  return ''
}
// Problems first (Down, then Warning); everything else keeps the collector's order.
const rank = (status: string) => status === 'bad' ? 0 : status === 'warn' ? 1 : 2
const sortRows = (rows: Row[]) => [...rows].sort((a, b) => rank(a.status) - rank(b.status))

// Plain labels for the collector's row names.
const rowLabels: Record<string, string> = { 'Processor busy': 'CPU', 'Processor heat': 'CPU temp', Temperature: 'CPU temp', 'Memory used': 'Memory', 'Storage used': 'Storage' }
// "3.9 / 14.8 GB (26%)" reads faster as "26% · 3.9 / 14.8 GB".
const percentFirst = (value: string) => value.replace(/^(.+) \((\d+%)\)$/, '$2 · $1')

function LinkNotice({ snap }: { snap: Snapshot | null }) {
  if (snap?.connected) return null
  const held = Boolean(snap?.groups.length)
  return <div className="notice"><span className="notice-icon"><CircleHelp size={19} /></span><div><strong>{held ? 'Local readings are stale' : 'Waiting for local readings'}</strong><span>{held ? `Showing the last reading from ${ageLabel(snap?.ageMs ?? null)}. Values are dimmed until fresh readings arrive.` : 'The local monitoring service starts at login and writes readings here.'}</span></div></div>
}
function RowList({ rows }: { rows: Row[] | undefined }) {
  if (!rows?.length) return <p className="inline-note">No reading yet.</p>
  return <div className="service-list">{sortRows(rows).map((row) => {
    const label = statusLabel(row.status)
    return <div className="service-row" key={row.name}><div className="service-copy"><strong>{row.name}</strong><span>{row.value}</span></div>{label && <span className={`status ${statusClass(row.status)}`}><i />{label}</span>}</div>
  })}</div>
}

function MachineCard({ title, rows, asOf }: { title: string; rows: Row[] | undefined; asOf?: string }) {
  const hasProblem = rows?.some((row) => problem(row.status))
  return <DataCard className={`machine-card ${hasProblem ? 'has-problem' : ''}`}><SectionTitle eyebrow="MACHINE" title={title} action={asOf} />{rows?.length ? sortRows(rows).map((row) =>
    <div className="resource" key={row.name}><span>{rowLabels[row.name] ?? row.name}</span><strong>{percentFirst(row.value)}</strong></div>
  ) : <p className="inline-note">No reply.</p>}</DataCard>
}

// Pi-hole on the server: blocking state, the last 24 hours of queries, devices and the most blocked domain.
function PiholeCard({ rows, asOf }: { rows: Row[] | undefined; asOf?: string }) {
  const hasProblem = rows?.some((row) => problem(row.status))
  return <DataCard className={`machine-card pihole-card ${hasProblem ? 'has-problem' : ''}`}><SectionTitle eyebrow="DNS · SERVER" title="Pi-hole" action={asOf} />{rows?.length ? rows.map((row) =>
    <div className="resource" key={row.name}><span>{row.name}</span><strong title={row.value}>{row.value}</strong></div>
  ) : <p className="inline-note">No reading yet.</p>}</DataCard>
}

// One status word and one key detail per tile in the headline strip.
type Tile = { label: string; icon: LucideIcon; word: string; detail: string; status: 'ok' | 'warn' | 'info'; issue?: string }
function cpuDetail(group: Group | undefined) {
  const cpu = rowOf(group, 'Processor busy')?.value
  const temp = (rowOf(group, 'Processor heat') ?? rowOf(group, 'Temperature'))?.value
  return [cpu && `CPU ${cpu}`, temp && temp !== 'Unavailable' ? temp : null].filter(Boolean).join(' · ')
}
function remoteTile(label: string, icon: LucideIcon, group: Group | undefined): Tile {
  const connection = rowOf(group, 'Connection')
  if (!connection) return { label, icon, word: 'Waiting', detail: `No ${label} reading yet`, status: 'info' }
  if (connection.value.startsWith('No reply')) return { label, icon, word: 'No reply', detail: connection.value.replace(/^No reply · /, ''), status: 'warn', issue: `${label} not replying` }
  if (!rowOf(group, 'Processor busy')) return { label, icon, word: 'No stats', detail: 'Reachable, hardware readings unavailable', status: 'warn', issue: `${label} stats unavailable` }
  return { label, icon, word: 'OK', detail: cpuDetail(group), status: 'ok' }
}
function networkTile(group: Group | undefined): Tile {
  const router = rowOf(group, 'Router')
  if (!router) return { label: 'Network', icon: Router, word: 'Waiting', detail: 'No router reading yet', status: 'info' }
  if (problem(router.status)) return { label: 'Network', icon: Router, word: 'No reply', detail: 'Router not answering', status: 'warn', issue: 'router not answering' }
  return { label: 'Network', icon: Router, word: 'OK', detail: `Router ${router.value}`, status: 'ok' }
}
function servicesTile(group: Group | undefined): Tile {
  const rows = group?.rows ?? []
  if (!rows.length) return { label: 'Services', icon: Activity, word: 'Waiting', detail: 'No service reading yet', status: 'info' }
  const down = rows.filter((row) => problem(row.status))
  if (down.length) return { label: 'Services', icon: Activity, word: 'Warning', detail: `${down.map((row) => row.name).join(', ')} ${down.length === 1 ? 'is' : 'are'} not active`, status: 'warn', issue: `${down.map((row) => row.name).join(', ')} not active` }
  return { label: 'Services', icon: Activity, word: 'OK', detail: `${rows.length} of ${rows.length} active`, status: 'ok' }
}
function piholeTile(group: Group | undefined): Tile {
  const blocking = rowOf(group, 'Blocking')
  if (!blocking) return { label: 'Pi-hole', icon: ShieldCheck, word: 'Waiting', detail: 'No Pi-hole reading yet', status: 'info' }
  if (blocking.value.startsWith('No reply')) return { label: 'Pi-hole', icon: ShieldCheck, word: 'No reply', detail: 'Pi-hole not answering', status: 'warn', issue: 'Pi-hole not answering' }
  const trouble = blocking.value.replace(/^(On|Off) · /, '')
  if (problem(blocking.status)) return { label: 'Pi-hole', icon: ShieldCheck, word: 'Warning', detail: trouble, status: 'warn', issue: `Pi-hole ${trouble}` }
  const blocked = rowOf(group, 'Queries (24 h)')?.value.match(/(\d+% blocked)/)?.[1]
  return { label: 'Pi-hole', icon: ShieldCheck, word: 'OK', detail: blocked ? `${blocked} today` : 'Blocking on', status: 'ok' }
}
const toneOf = (status: Tile['status']) => status === 'ok' ? 'mint' : status === 'warn' ? 'amber' : 'blue'

export function Overview({ snap }: { snap: Snapshot | null }) {
  const mode = modeOf(snap)
  const network = groupOf(snap, 'Network')
  const services = groupOf(snap, 'Services')
  const laptop = groupOf(snap, 'Laptop')
  const desktop = groupOf(snap, 'Desktop')
  const server = groupOf(snap, 'Server')
  const pihole = groupOf(snap, 'Pi-hole')
  const tiles = [remoteTile('Server', Server, server), remoteTile('Laptop', Laptop, laptop), remoteTile('Desktop', Monitor, desktop), networkTile(network), piholeTile(pihole), servicesTile(services)]
  const issues = tiles.flatMap((tile) => tile.issue ? [tile.issue] : [])
  const machines = tiles.slice(0, 3).filter((tile) => tile.status === 'ok').length
  const serviceCount = services?.rows.length ?? 0
  const summary = mode === 'waiting' ? null
    : issues.length ? `Needs a look: ${issues.join('; ')}.`
    : `All ${machines} machines, the router, Pi-hole and ${serviceCount} services are OK.`
  // While stale, every card says when its values were captured.
  const asOf = mode === 'stale' && snap?.updated ? `as of ${new Date(snap.updated * 1000).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}` : undefined
  return <div className={mode === 'stale' ? 'overview-stale' : ''}>
    <section className="overview-hero" aria-label="Homelab overview">
      <PageIntro title="Home overview" subtitle="Live health from the server, laptop and desktop." mode={mode} age={snap?.ageMs != null ? ageLabel(snap.ageMs) : undefined} eyebrow={false} />
      <LinkNotice snap={snap} />
      {summary && <p className={`overview-summary ${issues.length ? 'has-issues' : ''}`}>{summary}</p>}
      <div className="metrics">
        {tiles.map((tile) => <Metric key={tile.label} icon={tile.icon} label={tile.label} value={tile.word} detail={tile.detail} tone={toneOf(tile.status)} className={tile.status === 'warn' ? 'has-problem' : ''} />)}
      </div>
    </section>
    <div className="overview-bento">
      <div className="bento-tile bento-server"><MachineCard title="Server · Pi-hole host" rows={server?.rows} asOf={asOf} /></div>
      <div className="bento-tile bento-laptop"><MachineCard title="Laptop" rows={laptop?.rows} asOf={asOf} /></div>
      <div className="bento-tile bento-desktop"><MachineCard title="Desktop" rows={desktop?.rows} asOf={asOf} /></div>
      <DataCard className={`bento-tile bento-network ${network?.rows.some((row) => problem(row.status)) ? 'has-problem' : ''}`}><SectionTitle eyebrow="NETWORK" title="Home network" action={asOf} /><RowList rows={network?.rows} /></DataCard>
      <DataCard className={`bento-tile bento-services ${services?.rows.some((row) => problem(row.status)) ? 'has-problem' : ''}`}><SectionTitle eyebrow="SERVICES" title="Service health" action={asOf} /><RowList rows={services?.rows} /></DataCard>
      <div className="bento-tile bento-pihole"><PiholeCard rows={pihole?.rows} asOf={asOf} /></div>
    </div>
  </div>
}
