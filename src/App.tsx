import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { configured } from './lib/firebase'
import Dashboard from './pages/Dashboard'
import FeaturePage from './pages/FeaturePage'
import Products from './pages/Products'

function SignedOut() {
  const { signIn } = useAuth()
  return (
    <section className="center">
      <h1>UXDO</h1>
      <p>A personal UX workspace for daily to-dos and documented design decisions.</p>
      <button className="primary" onClick={() => signIn().catch((e) => alert(e.message))}>Sign in with Google</button>
      <p className="muted">Shared features open from their own link, no sign-in needed.</p>
    </section>
  )
}

function Setup() {
  return (
    <section>
      <h1>Almost there: connect Firebase</h1>
      <p>UXDO needs your Firebase project details. Copy <code>.env.example</code> to <code>.env.local</code>, fill in the four values, and restart. Steps are in the README.</p>
    </section>
  )
}

function Shell() {
  const { user, loading, signIn, logOut } = useAuth()
  const guard = (el: React.ReactElement) => (loading ? <p className="muted">Loading…</p> : user ? el : <SignedOut />)
  return (
    <>
      <header>
        <Link to="/" className="brand">UXDO</Link>
        {user && <nav><Link to="/">Dashboard</Link><Link to="/products">Products</Link></nav>}
        <span className="grow" />
        {user ? <button onClick={logOut}>Sign out</button> : !loading && <button onClick={() => signIn().catch((e) => alert(e.message))}>Sign in</button>}
      </header>
      <main>
        <Routes>
          <Route path="/" element={guard(<Dashboard />)} />
          <Route path="/products" element={guard(<Products />)} />
          <Route path="/w/:wid/feature/:fid" element={<FeaturePage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  if (!configured) return <main><Setup /></main>
  return <AuthProvider><HashRouter><Shell /></HashRouter></AuthProvider>
}
