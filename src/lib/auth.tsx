import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithPopup, signOut, type User } from 'firebase/auth'
import { auth } from './firebase'

interface AuthState { user: User | null; loading: boolean; signIn: () => Promise<void>; signInDemo: () => Promise<void>; isDemo: boolean; logOut: () => Promise<void> }
const Ctx = createContext<AuthState>({ user: null, loading: true, signIn: async () => {}, signInDemo: async () => {}, isDemo: false, logOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(auth))
  useEffect(() => (auth ? onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false) }) : undefined), [])
  const value: AuthState = {
    user,
    loading,
    signIn: async () => { if (auth) await signInWithPopup(auth, new GoogleAuthProvider()) },
    signInDemo: async () => { if (auth) await signInAnonymously(auth) },
    isDemo: Boolean(user?.isAnonymous),
    logOut: async () => { if (auth) await signOut(auth) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
