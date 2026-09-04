import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'

/*
 * Firebase is prepared but intentionally not required for the app to run.
 * Initialization is lazy and only happens when real credentials exist in the
 * environment (see .env.example), so local development and CI never need keys.
 *
 * Future features (saved experiments, progress tracking, classrooms) should
 * import `getFirebaseApp()` and derive their service (auth/firestore) from it.
 */

function readConfig(): FirebaseOptions | null {
  const env = import.meta.env
  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID) return null
  const config: FirebaseOptions = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
  }
  // Optional keys are added conditionally to satisfy exactOptionalPropertyTypes.
  if (env.VITE_FIREBASE_AUTH_DOMAIN) config.authDomain = env.VITE_FIREBASE_AUTH_DOMAIN
  if (env.VITE_FIREBASE_STORAGE_BUCKET) config.storageBucket = env.VITE_FIREBASE_STORAGE_BUCKET
  if (env.VITE_FIREBASE_MESSAGING_SENDER_ID)
    config.messagingSenderId = env.VITE_FIREBASE_MESSAGING_SENDER_ID
  if (env.VITE_FIREBASE_APP_ID) config.appId = env.VITE_FIREBASE_APP_ID
  return config
}

export function isFirebaseConfigured(): boolean {
  return readConfig() !== null
}

export function getFirebaseApp(): FirebaseApp | null {
  const config = readConfig()
  if (!config) return null
  return getApps()[0] ?? initializeApp(config)
}
