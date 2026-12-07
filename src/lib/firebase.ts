import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, getAuth, setPersistence } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/** False until the Firebase values are filled in; the app then shows a setup screen. */
export const configured = Boolean(config.apiKey && config.projectId)

const app = configured ? initializeApp(config) : undefined
export const auth = app ? getAuth(app) : undefined
// Keep people signed in (including demo users) across refreshes and browser restarts.
if (auth) setPersistence(auth, browserLocalPersistence).catch(() => {})
export const db = app ? getFirestore(app) : undefined
