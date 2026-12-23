export type Snapshot = PexxStats
export type Group = Snapshot['groups'][number]
export type Row = Group['rows'][number]
type Mode = 'live' | 'stale' | 'waiting'

export function groupOf(snap: Snapshot | null, name: string) {
  return snap?.groups.find((group) => group.name === name)
}
export function rowOf(group: Group | undefined, name: string) {
  return group?.rows.find((row) => row.name === name)
}
export function modeOf(snap: Snapshot | null): Mode {
  if (!snap?.groups.length) return 'waiting'
  return snap.connected ? 'live' : 'stale'
}
export function ageLabel(ageMs: number | null) {
  if (ageMs == null) return 'not yet'
  const seconds = Math.max(0, Math.round(ageMs / 1000))
  if (seconds < 10) return 'just now'
  if (seconds < 90) return `${seconds}s ago`
  return `${Math.round(seconds / 60)} min ago`
}
