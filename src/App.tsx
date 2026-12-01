import { useEffect, useState } from 'react'
import { HashRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { House, LayoutList, LogOut, Menu as MenuIcon, Package, Search as SearchIcon } from 'lucide-react'
import { ItemIcon } from './lib/icons'
import { AuthProvider, useAuth } from './lib/auth'
import { configured } from './lib/firebase'
import Dashboard from './pages/Dashboard'
import FeaturePage from './pages/FeaturePage'
import { FeatureNew, ProductNew, ProductPage } from './pages/ProductPages'
import BrowsePage from './pages/BrowsePage'
import SearchPage from './pages/SearchPage'
import SolutionPage from './pages/SolutionPage'
import Products from './pages/Products'
import { Button, FeedbackProvider, IconButton } from './components/ui'

function SignedOut() {
  const { signIn, signInDemo } = useAuth()
  return (
    <div className="center">
      <h1>UXDO</h1>
      <p className="meta">A personal UX workspace for daily to-dos and documented design decisions.</p>
      <Button variant="primary" onClick={() => signIn().catch((e) => alert(e.message))}>Sign in with Google</Button>
      <Button onClick={() => signInDemo().catch((e) => alert(`Demo mode is not available: ${e.message}`))}>Try the demo, no sign-in</Button>
      <p className="meta" style={{ maxWidth: 420 }}>The demo gives you a private test workspace. Nothing you add is shared, and it may be cleared at any time.</p>
      <p className="meta">Shared features open from their own link, no sign-in needed.</p>
    </div>
  )
}

function Setup() {
  return (
    <main>
      <h1>Connect Firebase</h1>
      <p style={{ marginTop: 8 }}>UXDO needs your Firebase project details. Copy <code>.env.example</code> to <code>.env.local</code>, fill in the four values, and restart. Steps are in the README.</p>
    </main>
  )
}

function Shell() {
  const { user, loading, signIn, logOut, isDemo } = useAuth()
  const { pathname } = useLocation()
  const [navOpen, setNavOpen] = useState(false)
  useEffect(() => setNavOpen(false), [pathname])
  const inProducts = pathname.startsWith('/products')
  const guard = (el: React.ReactElement) => (loading ? <p className="muted">Loading…</p> : user ? el : <SignedOut />)
  const routes = (
    <main>
      <Routes>
        <Route path="/" element={guard(<Dashboard />)} />
        <Route path="/features" element={guard(<BrowsePage kind="feature" />)} />
        <Route path="/solutions" element={guard(<BrowsePage kind="solution" />)} />
        <Route path="/search" element={guard(<SearchPage />)} />
        <Route path="/products" element={guard(<Products />)} />
        <Route path="/products/new" element={guard(<ProductNew />)} />
        <Route path="/products/:pid" element={guard(<ProductPage />)} />
        <Route path="/products/:pid/features/new" element={guard(<FeatureNew />)} />
        <Route path="/w/:wid/feature/:fid" element={<FeaturePage />} />
        <Route path="/w/:wid/feature/:fid/solution/:sid" element={<SolutionPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </main>
  )
  if (!user) {
    return (
      <>
        <div className="topbar">
          <Link to="/" className="wordmark" style={{ padding: 0 }}>UXDO</Link>
          {!loading && <Button onClick={() => signIn().catch((e) => alert(e.message))}>Sign in</Button>}
        </div>
        {routes}
      </>
    )
  }
  return (
    <div className="app">
      <div className={`scrim ${navOpen ? 'show' : ''}`} onClick={() => setNavOpen(false)} />
      <aside className={`sidebar ${navOpen ? 'open' : ''}`} id="sidebar">
        <Link to="/" className="wordmark">UXDO</Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end><House aria-hidden />Dashboard</NavLink>
          <NavLink to="/search"><SearchIcon aria-hidden />Search</NavLink>
          <NavLink to="/products" aria-current={inProducts ? 'page' : undefined}><Package aria-hidden />Products</NavLink>
        </nav>
        <div className="nav-label">Workspace</div>
        <nav className="nav" aria-label="Workspace">
          <NavLink to="/features"><LayoutList aria-hidden />All features</NavLink>
          <NavLink to="/solutions"><span className="nav-ico" aria-hidden><ItemIcon kind="solution" /></span>UX solutions</NavLink>
        </nav>
        <div className="sidebar-foot">
          <div className="who" title={user.email ?? ''}>{isDemo ? 'Demo account' : user.email}</div>
          <button onClick={logOut}><LogOut aria-hidden />{isDemo ? 'Exit demo' : 'Sign out'}</button>
        </div>
      </aside>
      <div className="content">
        <div className="mobilebar">
          <IconButton label="Open navigation menu" aria-expanded={navOpen} aria-controls="sidebar" onClick={() => setNavOpen(true)}><MenuIcon /></IconButton>
          <Link to="/" className="wordmark">UXDO</Link>
        </div>
        {isDemo && <div className="demo-bar" role="note">Demo mode: this is a private test workspace. What you add stays in this browser, can’t be made public, and may be cleared.</div>}
        {routes}
      </div>
    </div>
  )
}

export default function App() {
  if (!configured) return <Setup />
  return <AuthProvider><FeedbackProvider><HashRouter><Shell /></HashRouter></FeedbackProvider></AuthProvider>
}
