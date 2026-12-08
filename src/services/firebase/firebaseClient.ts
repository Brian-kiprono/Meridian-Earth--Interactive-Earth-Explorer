import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import { APP_ENV } from '@/src/app/config/env';
import appletFirebaseConfig from '@/firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

interface ResolvedFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

function resolveFirebaseConfig(): ResolvedFirebaseConfig | null {
  // Prefer explicit VITE_FIREBASE_* overrides (for Vercel/Netlify standalone deploys)
  if (APP_ENV.VITE_FIREBASE_API_KEY && APP_ENV.VITE_FIREBASE_PROJECT_ID && APP_ENV.VITE_FIREBASE_APP_ID) {
    return {
      apiKey: APP_ENV.VITE_FIREBASE_API_KEY,
      authDomain: APP_ENV.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: APP_ENV.VITE_FIREBASE_PROJECT_ID,
      storageBucket: APP_ENV.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: APP_ENV.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: APP_ENV.VITE_FIREBASE_APP_ID,
      firestoreDatabaseId: APP_ENV.VITE_FIREBASE_DATABASE_ID || undefined,
    };
  }

  // Use AI Studio provisioned firebase-applet-config.json when present & valid
  const cfg = appletFirebaseConfig as Partial<ResolvedFirebaseConfig>;
  if (cfg.apiKey && cfg.projectId && cfg.appId && cfg.projectId !== 'remixed-project-id') {
    return {
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain ?? `${cfg.projectId}.firebaseapp.com`,
      projectId: cfg.projectId,
      storageBucket: cfg.storageBucket ?? '',
      messagingSenderId: cfg.messagingSenderId ?? '',
      appId: cfg.appId,
      firestoreDatabaseId: cfg.firestoreDatabaseId,
    };
  }

  return null;
}

const resolvedConfig = resolveFirebaseConfig();

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firestoreDb: Firestore | null = null;
let googleAuthProvider: GoogleAuthProvider | null = null;

if (resolvedConfig) {
  try {
    firebaseApp = getApps().length ? getApp() : initializeApp(resolvedConfig);
    firestoreDb = resolvedConfig.firestoreDatabaseId
      ? getFirestore(firebaseApp, resolvedConfig.firestoreDatabaseId)
      : getFirestore(firebaseApp);
    firebaseAuth = getAuth(firebaseApp);
    googleAuthProvider = new GoogleAuthProvider();
    googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (err) {
    console.error('Firebase initialization failed; falling back to local mode.', err);
    firebaseApp = null;
    firebaseAuth = null;
    firestoreDb = null;
    googleAuthProvider = null;
  }
}

export const isFirebaseConfigured = Boolean(firebaseApp && firebaseAuth && firestoreDb);
export const app = firebaseApp;
export const auth = firebaseAuth;
export const db = firestoreDb;
export const googleProvider = googleAuthProvider;

export async function testConnection(): Promise<boolean> {
  if (!firestoreDb) return false;
  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client appears offline).');
      return false;
    }
    // Permission denied on /test/connection is expected under zero-trust default deny and confirms connectivity
    return true;
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured) {
  void testConnection();
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = firebaseAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
