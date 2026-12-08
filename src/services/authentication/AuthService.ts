import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '@/src/services/firebase/firebaseClient';
import type { AuthUserSummary } from '@/src/types/geospatial';
import { FIREBASE_LIMITS } from '@/src/validation/schemas';

export interface AuthenticationService {
  isConfigured(): boolean;
  subscribe(callback: (user: AuthUserSummary | null, ready: boolean) => void): () => void;
  signInWithGoogle(): Promise<AuthUserSummary>;
  signOut(): Promise<void>;
}

function mapFirebaseUser(user: User): AuthUserSummary {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email || 'Explorer',
    email: user.email,
    emailVerified: user.emailVerified,
    photoURL: user.photoURL,
  };
}

async function ensureUserProfileDoc(user: User): Promise<void> {
  if (!db) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email || 'Explorer').slice(
    0,
    FIREBASE_LIMITS.MAX_DISPLAY_NAME_LENGTH
  );
  const photoUrl = user.photoURL ? user.photoURL.slice(0, 512) : undefined;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export class FirebaseAuthAdapter implements AuthenticationService {
  isConfigured(): boolean {
    return isFirebaseConfigured;
  }

  subscribe(callback: (user: AuthUserSummary | null, ready: boolean) => void): () => void {
    if (!isFirebaseConfigured || !auth) {
      callback(null, true);
      return () => {};
    }

    return onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        callback(mapFirebaseUser(fbUser), true);
      } else {
        callback(null, true);
      }
    });
  }

  async signInWithGoogle(): Promise<AuthUserSummary> {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error(
        'Firebase authentication is not configured in this environment. You can continue using Local Device Mode.'
      );
    }

    try {
      const credential = await signInWithPopup(auth, googleProvider);
      await ensureUserProfileDoc(credential.user);
      return mapFirebaseUser(credential.user);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        throw new Error(
          'Sign-in popup was blocked by your browser or preview frame. Allow popups for this site or continue in Local Device Mode.'
        );
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('Sign-in was canceled before completion.');
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'This domain is not yet authorized in Firebase Authentication settings. Local Device Mode remains fully available.'
        );
      }
      throw err;
    }
  }

  async signOut(): Promise<void> {
    if (!auth) return;
    await firebaseSignOut(auth);
  }
}

export const authService: AuthenticationService = new FirebaseAuthAdapter();
