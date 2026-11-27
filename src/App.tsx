import { Suspense, lazy, useEffect, useState } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Assistant from './components/Assistant'
import { applyTheme, getStoredTheme, isDark } from './components/theme'
import { DATA_AS_OF } from './lib/funds'

const Home = lazy(() => import('./pages/Home'))
const Learn = lazy(() => import('./pages/Learn'))
const Profile = lazy(() => import('./pages/Profile'))
const Funds = lazy(() => import('./pages/Funds'))
const FundDetail = lazy(() => import('./pages/FundDetail'))
const Compare = lazy(() => import('./pages/Compare'))
const Tools = lazy(() => import('./pages/Tools'))

export function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="14" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      <path d="M16 6 L19.5 16 L16 26 L12.5 16 Z" fill="var(--accent)" />
      <path d="M16 6 L19.5 16 L12.5 16 Z" fill="var(--accent-2)" />
    </svg>
  )
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => window.scrollTo(0, 0), [pathname])
  return null
}

function Header() {
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(isDark)
  const toggle = () => {
    applyTheme(dark ? 'light' : 'dark')
    setDark(!dark)
  }
  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="brand"><Logo />FundCompass</Link>
        <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setOpen(!open)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <nav className={`nav ${open ? 'open' : ''}`} onClick={(e) => (e.target as HTMLElement).closest('a') && setOpen(false)}>
          <NavLink to="/learn">Learn</NavLink>
          <NavLink to="/profile">Risk profile</NavLink>
          <NavLink to="/funds">Fund explorer</NavLink>
          <NavLink to="/tools">Calculators</NavLink>
          <button className="icon-btn" onClick={toggle} aria-label="Toggle dark mode" title="Toggle dark mode">
            {dark ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            )}
          </button>
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container stack">
        <div className="row between">
          <span className="brand" style={{ fontSize: '1rem' }}><Logo />FundCompass</span>
          <span>Designed & built by Meriem · Licensed mutual fund representative</span>
        </div>
        <p>
          FundCompass is an independent educational project. It is not affiliated with, endorsed by, or operated by Bank of Montreal or BMO
          Investments Inc. Fund names, risk ratings, fees and historical returns are taken from publicly available BMO Fund Facts documents
          ({DATA_AS_OF}). BMO and fund names are trademarks of their respective owners.
        </p>
        <p>
          Nothing on this site is personalized investment advice. Mutual funds are not guaranteed, their values change frequently and past
          performance may not be repeated. Commissions, trailing commissions, management fees and expenses may all be associated with mutual fund
          investments. Read the Fund Facts and prospectus before investing, and speak with a licensed representative about your situation.
        </p>
      </div>
    </footer>
  )
}

export default function App() {
  useEffect(() => applyTheme(getStoredTheme()), [])
  return (
    <BrowserRouter>
      <ScrollTop />
      <Header />
      <main>
        <Suspense fallback={<div className="container page-head muted">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/funds" element={<Funds />} />
          <Route path="/funds/:id" element={<FundDetail />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="*" element={<Home />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <Assistant />
    </BrowserRouter>
  )
}
