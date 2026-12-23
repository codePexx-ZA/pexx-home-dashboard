import { Component, useEffect, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { LayoutDashboard } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import './App.css'
import './mobile/phone.css'
import pexxLogo from './assets/pexx-p-transparent.png'
import { PageIntro } from './dashboard-ui'
import { Overview } from './monitoring/Readings'
import { useStats } from './monitoring/useStats'

type View = 'Overview'
class InlineErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Dashboard section failed to render', error, info.componentStack) }
  render() {
    if (this.state.failed) return <div className="inline-error" role="alert"><strong>This section could not be displayed.</strong><span>Other parts of Pexx are still available. Reopen this page to try again.</span><button className="secondary-button" onClick={() => this.setState({ failed: false })}>Try again</button></div>
    return this.props.children
  }
}

// Wall clock for the always-on screen: time and date at the foot of the sidebar.
function SidebarClock({ status, live }: { status: string; live: boolean }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000)
    return () => window.clearInterval(timer)
  }, [])
  return <div className="sidebar-clock">
    <strong>{now.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false })}</strong>
    <span>{now.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
    <small className={live ? 'is-live' : ''}><i />{status}</small>
  </div>
}

function ReadingsSkeleton() {
  return <div className="reading-skeleton" role="status" aria-label="Loading operational readings"><span /><span /><span /><span /></div>
}

const nav: { name: View; icon: LucideIcon }[] = [
  { name: 'Overview', icon: LayoutDashboard },
]
function App() {
  const [view, setView] = useState<View>('Overview')
  const { snap, snapLoading } = useStats()
  const openView = (next: View) => { setView(next); window.scrollTo(0, 0) }
  const status = snap?.connected ? 'Live from the server' : snap?.groups.length ? 'Showing the last reading' : 'Waiting for readings'
  function renderPage() {
    if (snapLoading) {
      return <>
        <PageIntro title="Home overview" subtitle="Live health from the server, laptop and desktop." mode="waiting" eyebrow={false} />
        <ReadingsSkeleton />
      </>
    }
    return <Overview snap={snap} />
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><img src={pexxLogo} alt="" aria-hidden="true" /></span>
          <div><strong>Pexx Industries</strong><small>HOME INTELLIGENCE</small></div>
        </div>
        <nav className="sidebar-section" aria-label="Main navigation">
          {nav.map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${view === name ? 'active' : ''}`} onClick={() => openView(name)}>
              <Icon size={22} /><span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <SidebarClock status={status} live={Boolean(snap?.connected)} />
        </div>
      </aside>
      <div className="main-column">
        <div className="content" key={view}>
          <InlineErrorBoundary>{renderPage()}</InlineErrorBoundary>
        </div>
      </div>
    </div>
  )
}

export default App
