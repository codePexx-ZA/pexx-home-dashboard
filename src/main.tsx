// Android app: defines window.pexx before anything checks for it (src/mobile/bridge.ts).
import './mobile/bridge'
import './demo'
import { lazy, StrictMode, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Login from './login/Login.tsx'

// The dashboard starts downloading at once but does not hold up the login screen.
const loadApp = () => import('./App.tsx')
const App = lazy(loadApp)

// The production build runs only as the Android app. Without the phone bridge
// (window.pexx from src/mobile/bridge.ts) nothing is rendered.
function DesktopOnly() {
  return <main style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24, color: '#eeece3', font: '15px system-ui, sans-serif', textAlign: 'center' }}>Pexx Industries runs only as an Android app.</main>
}

function Gate() {
  const [open, setOpen] = useState(false)
  if (!open) return <Login onEnter={() => setOpen(true)} />
  return <Suspense fallback={null}><App /></Suspense>
}

if (window.pexx) void loadApp()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {window.pexx ? <Gate /> : <DesktopOnly />}
  </StrictMode>,
)
