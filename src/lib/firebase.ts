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

import type {
  EggLogDoc,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  SyncEventDoc,
  VaccineDoc,
} from '../types';

const LEGACY_STORAGE_FARM_KEY = 'kukutrack_active_farm_id';
const STORAGE_FARM_PREFIX = 'kukutrack_active_farm_uid_';
const STORAGE_SESSION_KEY = 'kukutrack_last_session_v1';
const STORAGE_OFFLINE_FLOCKS_PREFIX = 'kukutrack_offline_flocks_v1_';
const STORAGE_OFFLINE_FARM_PREFIX = 'kukutrack_offline_farm_v1_';

export interface SessionUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}

export interface CachedFarmBundle {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  vaccines: VaccineDoc[];
  eggLogs: EggLogDoc[];
  syncEvents?: SyncEventDoc[];
}

export function getCachedSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionUser>;
    if (
      typeof parsed.uid === 'string' &&
      parsed.uid.length > 0 &&
      parsed.emailVerified === true
    ) {
      return {
        uid: parsed.uid,
        email: typeof parsed.email === 'string' ? parsed.email : null,
        displayName: typeof parsed.displayName === 'string' ? parsed.displayName : null,
        emailVerified: true,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setCachedSession(user: SessionUser | null): void {
  try {
    if (!user || !user.emailVerified) {
      localStorage.removeItem(STORAGE_SESSION_KEY);
      return;
    }
    localStorage.setItem(
      STORAGE_SESSION_KEY,
      JSON.stringify({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        emailVerified: true,
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function getCachedFlocksForUser(uid: string): FarmDoc[] {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(`${STORAGE_OFFLINE_FLOCKS_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FarmDoc[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f) => f && typeof f.id === 'string' && Array.isArray(f.memberUids) && f.memberUids.includes(uid)
    );
  } catch {
    return [];
  }
}

export function setCachedFlocksForUser(uid: string, flocks: FarmDoc[]): void {
  if (!uid) return;
  try {
    const safeList = flocks.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest);
    localStorage.setItem(`${STORAGE_OFFLINE_FLOCKS_PREFIX}${uid}`, JSON.stringify(safeList));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedFarmBundle(uid: string, farmId: string): CachedFarmBundle | null {
  if (!uid || !farmId) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_OFFLINE_FARM_PREFIX}${uid}_${farmId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedFarmBundle>;
    if (
      !parsed.farm ||
      parsed.farm.id !== farmId ||
      !Array.isArray(parsed.farm.memberUids) ||
      !parsed.farm.memberUids.includes(uid)
    ) {
      return null;
    }
    return {
      farm: parsed.farm,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      mortalityLogs: Array.isArray(parsed.mortalityLogs) ? parsed.mortalityLogs : [],
      vaccines: Array.isArray(parsed.vaccines) ? parsed.vaccines : [],
      eggLogs: Array.isArray(parsed.eggLogs) ? parsed.eggLogs : [],
      syncEvents: Array.isArray(parsed.syncEvents) ? parsed.syncEvents : [],
    };
  } catch {
    return null;
  }
}

export function setCachedFarmBundle(
  uid: string,
  farmId: string,
  bundle: CachedFarmBundle
): void {
  if (!uid || !farmId || !bundle.farm.memberUids.includes(uid)) return;
  try {
    const stripTimestamps = <T extends { createdAt?: unknown; updatedAt?: unknown }>(item: T) => {
      const { createdAt: _c, updatedAt: _u, ...rest } = item;
      return rest;
    };
    const payload = {
      farm: stripTimestamps(bundle.farm),
      expenses: bundle.expenses.map(stripTimestamps),
      mortalityLogs: bundle.mortalityLogs.map(stripTimestamps),
      vaccines: bundle.vaccines.map(stripTimestamps),
      eggLogs: bundle.eggLogs.map(stripTimestamps),
      syncEvents: (bundle.syncEvents || []).map(stripTimestamps),
    };
    localStorage.setItem(`${STORAGE_OFFLINE_FARM_PREFIX}${uid}_${farmId}`, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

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

export function clearUserOfflineCaches(uid?: string | null): void {
  try {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    clearStoredFarmIdForUser(uid);
    if (!uid) return;
    localStorage.removeItem(`${STORAGE_OFFLINE_FLOCKS_PREFIX}${uid}`);
    const prefix = `${STORAGE_OFFLINE_FARM_PREFIX}${uid}_`;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) {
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
  const uid = auth.currentUser?.uid ?? getCachedSession()?.uid ?? null;
  clearUserOfflineCaches(uid);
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
