import { ArrowRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// `action` is plain text unless `onAction` is given; only real actions get the arrow.
export function SectionTitle({ eyebrow, title, action, onAction }: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  return <div className="section-title"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div>{action && (onAction
    ? <button type="button" className="section-action section-action-link" onClick={onAction}>{action} <ArrowRight size={15} /></button>
    : <span className="section-action">{action}</span>)}</div>
}
export function Metric({ icon: Icon, label, value, detail, tone = 'blue', className = '' }: { icon: LucideIcon; label: string; value: string; detail: string; tone?: string; className?: string }) {
  return <div className={`metric-card ${className}`}><div className="metric-top"><span className={`icon-box ${tone}`}><Icon size={19} strokeWidth={2} /></span></div><div><p className="metric-label">{label}</p><strong className="metric-value">{value}</strong><p className="metric-detail">{detail}</p></div></div>
}
export function DataCard({ children, className = '' }: { children: React.ReactNode; className?: string }) { return <div className={`data-card ${className}`}>{children}</div> }
export function PageIntro({ title, subtitle, mode, action, age, eyebrow = true, hideModeBadge = false }: { title: string; subtitle: string; mode: 'live' | 'stale' | 'waiting'; action?: React.ReactNode; age?: string; eyebrow?: boolean; hideModeBadge?: boolean }) {
  const label = mode === 'live' ? 'Live' : mode === 'stale' ? 'Stale' : 'Waiting'
  return <div className="page-intro"><div>{eyebrow && <span className="eyebrow">HOME / {title.toUpperCase()}</span>}<h1>{title}</h1><p>{subtitle}</p></div><div className="page-intro-actions">{action}{!hideModeBadge && <span className={`sample-pill ${mode}`}><span /> {label}{age ? ` · ${age}` : ''}</span>}</div></div>
}
