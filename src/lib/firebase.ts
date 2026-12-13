import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createDb() {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createDb();

export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const LEGACY_STORAGE_FARM_KEY = 'kukutrack_active_farm_id';
const STORAGE_FARM_PREFIX = 'kukutrack_active_farm_uid_';

export function getStoredFarmIdForUser(uid: string): string | null {
  if (!uid) return null;
  try {
    localStorage.removeItem(LEGACY_STORAGE_FARM_KEY);
    return localStorage.getItem(`${STORAGE_FARM_PREFIX}${uid}`);
  } catch {
    return null;
  }
}

export function setStoredFarmIdForUser(uid: string, farmId: string): void {
  if (!uid || !farmId) return;
  try {
    localStorage.removeItem(LEGACY_STORAGE_FARM_KEY);
    localStorage.setItem(`${STORAGE_FARM_PREFIX}${uid}`, farmId);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredFarmIdForUser(uid?: string | null): void {
  try {
    localStorage.removeItem(LEGACY_STORAGE_FARM_KEY);
    if (uid) {
      localStorage.removeItem(`${STORAGE_FARM_PREFIX}${uid}`);
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('kukutrack_dec10_')) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  clearStoredFarmIdForUser(auth.currentUser?.uid);
  return firebaseSignOut(auth);
}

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

export function getUserFriendlyError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const raw = err.message || '';
  if (raw.startsWith('{') && raw.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      const inner = String(parsed.error || '').toLowerCase();
      if (inner.includes('permission')) {
        return 'Action blocked by farm permissions. Make sure your account has access to this flock.';
      }
      if (inner.includes('quota')) {
        return 'Daily database quota reached. Please try again later.';
      }
      if (inner.includes('offline') || inner.includes('unavailable')) {
        return 'Cannot reach the farm database right now. Check your internet connection.';
      }
    } catch {
      return fallback;
    }
    return fallback;
  }
  return raw || fallback;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration or network connection.');
    }
  }
}

export async function deriveFarmId(farmName: string, secretPin: string): Promise<string> {
  const normalizedName = farmName.trim().toLowerCase().replace(/\s+/g, ' ');
  const normalizedPin = secretPin.trim();
  const raw = `kukutrack-v1:${normalizedName}:${normalizedPin}`;
  const encoded = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function deriveInviteHash(inviteCode: string, secretPin: string): Promise<string> {
  const normalizedCode = inviteCode.trim().toUpperCase().replace(/\s+/g, '');
  const normalizedPin = secretPin.trim();
  const raw = `kukutrack-invite-v1:${normalizedCode}:${normalizedPin}`;
  const encoded = new TextEncoder().encode(raw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
