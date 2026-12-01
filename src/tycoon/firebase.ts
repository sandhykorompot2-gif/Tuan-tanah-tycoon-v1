import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  DocumentSnapshot,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { FrameId, OnlinePlayerInfo, TycoonState } from './types';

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const user = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Firebase connection test: client is offline.');
    }
  }
}
void testConnection();

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function sanitizeId(raw: string, fallback: string): string {
  const clean = String(raw || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  return clean || fallback;
}

function sanitizeFriendCode(raw: string, fallbackUid: string): string {
  const upper = String(raw || '').toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, 24);
  if (upper.length >= 3) return upper;
  const suffix = fallbackUid.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'PLAYER';
  return `TT-${suffix}`;
}

function safeShortString(raw: unknown, fallback: string, maxLen: number): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  return (clean || fallback).slice(0, maxLen);
}

function safeFiniteInt(raw: unknown, min: number, fallback: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return Math.max(min, fallback);
  return Math.max(min, Math.round(num));
}

function clampLat(lat: number): number {
  if (!Number.isFinite(lat)) return -6.1754;
  return Math.max(-90, Math.min(90, lat));
}

function clampLng(lng: number): number {
  if (!Number.isFinite(lng)) return 106.8272;
  return Math.max(-180, Math.min(180, lng));
}

const PLAYER_DIRECTORY_KEYS = [
  'uid',
  'playerId',
  'friendCode',
  'name',
  'nameLower',
  'avatarId',
  'frameId',
  'netWorth',
  'level',
  'agentLevel',
  'lat',
  'lng',
  'propertiesCount',
  'totalRentCollected',
  'isOnline',
  'isPublic',
  'createdAt',
  'updatedAt',
] as const;

const USER_SAVE_KEYS = [
  'uid',
  'playerId',
  'friendCode',
  'playerName',
  'avatarId',
  'frameId',
  'cash',
  'coins',
  'diamonds',
  'shareCards',
  'lawyersCount',
  'agentLevel',
  'propertiesCount',
  'totalRentCollected',
  'createdAt',
  'updatedAt',
] as const;

function hasExactDocSchema(
  data: Record<string, unknown> | undefined,
  requiredKeys: readonly string[],
  expectedUid: string
): boolean {
  if (!data) return false;
  if (data.uid !== expectedUid) return false;
  if (!(data.createdAt instanceof Timestamp)) return false;
  const keys = Object.keys(data);
  if (keys.length !== requiredKeys.length) return false;
  return requiredKeys.every((k) => k in data);
}

async function fetchLatestDoc(ref: ReturnType<typeof doc>): Promise<DocumentSnapshot> {
  try {
    return await getDocFromServer(ref);
  } catch {
    return await getDoc(ref);
  }
}

const knownDirectoryDocs = new Set<string>();
const knownSaveDocs = new Set<string>();
const directoryWriteQueue = new Map<string, Promise<void>>();
const saveWriteQueue = new Map<string, Promise<void>>();

function enqueueByUid(
  queueMap: Map<string, Promise<void>>,
  uid: string,
  task: () => Promise<void>
): Promise<void> {
  const prev = queueMap.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  queueMap.set(uid, next);
  return next.finally(() => {
    if (queueMap.get(uid) === next) {
      queueMap.delete(uid);
    }
  });
}

export async function syncPlayerDirectoryToFirestore(params: {
  uid: string;
  playerId: string;
  friendCode: string;
  name: string;
  avatarId: string;
  frameId: FrameId;
  netWorth: number;
  level: number;
  agentLevel: number;
  lat: number;
  lng: number;
  propertiesCount: number;
  totalRentCollected: number;
  isOnline: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== params.uid || !user.emailVerified) return;

  return enqueueByUid(directoryWriteQueue, params.uid, async () => {
    const activeUser = auth.currentUser;
    if (!activeUser || activeUser.uid !== params.uid || !activeUser.emailVerified) return;

    const path = `player_directory/${params.uid}`;
    const ref = doc(db, 'player_directory', params.uid);
    const safeName = safeShortString(params.name, 'Tuan Tanah Baru', 32);
    const safeNameLower = safeShortString(safeName.toLowerCase(), 'tuan tanah baru', 32);
    const safePayload = {
      playerId: sanitizeId(params.playerId, params.uid),
      friendCode: sanitizeFriendCode(params.friendCode, params.uid),
      name: safeName,
      nameLower: safeNameLower,
      avatarId: safeShortString(params.avatarId, 'male_1', 32),
      frameId: safeShortString(params.frameId, 'bronze', 24),
      netWorth: safeFiniteInt(params.netWorth, 0, 50000),
      level: safeFiniteInt(params.level, 1, 1),
      agentLevel: safeFiniteInt(params.agentLevel, 1, 1),
      lat: clampLat(params.lat),
      lng: clampLng(params.lng),
      propertiesCount: safeFiniteInt(params.propertiesCount, 0, 0),
      totalRentCollected: safeFiniteInt(params.totalRentCollected, 0, 0),
      isOnline: Boolean(params.isOnline),
      isPublic: true as const,
    };

    let op: OperationType = knownDirectoryDocs.has(params.uid)
      ? OperationType.UPDATE
      : OperationType.CREATE;

    try {
      if (knownDirectoryDocs.has(params.uid)) {
        try {
          op = OperationType.UPDATE;
          await updateDoc(ref, {
            ...safePayload,
            updatedAt: serverTimestamp(),
          });
          return;
        } catch {
          knownDirectoryDocs.delete(params.uid);
        }
      }

      const snap = await fetchLatestDoc(ref);
      if (!snap.exists()) {
        op = OperationType.CREATE;
        await setDoc(ref, {
          uid: params.uid,
          ...safePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        knownDirectoryDocs.add(params.uid);
        return;
      }

      const existingData = snap.data() as Record<string, unknown> | undefined;
      if (hasExactDocSchema(existingData, PLAYER_DIRECTORY_KEYS, params.uid)) {
        op = OperationType.UPDATE;
        await updateDoc(ref, {
          ...safePayload,
          updatedAt: serverTimestamp(),
        });
        knownDirectoryDocs.add(params.uid);
      } else {
        op = OperationType.UPDATE;
        const preservedCreatedAt =
          existingData?.createdAt instanceof Timestamp
            ? existingData.createdAt
            : serverTimestamp();
        await setDoc(ref, {
          uid: params.uid,
          ...safePayload,
          createdAt: preservedCreatedAt,
          updatedAt: serverTimestamp(),
        });
        knownDirectoryDocs.add(params.uid);
      }
    } catch (error) {
      handleFirestoreError(error, op, path);
    }
  });
}

export async function syncPrivateSaveToFirestore(
  uid: string,
  state: TycoonState,
  friendCode: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;

  return enqueueByUid(saveWriteQueue, uid, async () => {
    const activeUser = auth.currentUser;
    if (!activeUser || activeUser.uid !== uid || !activeUser.emailVerified) return;

    const path = `users/${uid}/private/save`;
    const ref = doc(db, 'users', uid, 'private', 'save');
    const safeName = safeShortString(state.playerName, 'Tuan Tanah Baru', 32);
    const safePayload = {
      playerId: sanitizeId(state.playerId, uid),
      friendCode: sanitizeFriendCode(friendCode, uid),
      playerName: safeName,
      avatarId: safeShortString(state.avatarId, 'male_1', 32),
      frameId: safeShortString(state.frameId, 'bronze', 24),
      cash: safeFiniteInt(state.cash, 0, 50000),
      coins: safeFiniteInt(state.coins, 0, 50),
      diamonds: safeFiniteInt(state.diamonds, 0, 25),
      shareCards: safeFiniteInt(state.shareCards ?? 0, 0, 0),
      lawyersCount: safeFiniteInt(state.lawyersCount ?? 2, 1, 2),
      agentLevel: safeFiniteInt(state.agentLevel ?? 1, 1, 1),
      propertiesCount: safeFiniteInt(state.properties.length, 0, 0),
      totalRentCollected: safeFiniteInt(state.totalRentCollected ?? 0, 0, 0),
    };

    let op: OperationType = knownSaveDocs.has(uid)
      ? OperationType.UPDATE
      : OperationType.CREATE;

    try {
      if (knownSaveDocs.has(uid)) {
        try {
          op = OperationType.UPDATE;
          await updateDoc(ref, {
            ...safePayload,
            updatedAt: serverTimestamp(),
          });
          return;
        } catch {
          knownSaveDocs.delete(uid);
        }
      }

      const snap = await fetchLatestDoc(ref);
      if (!snap.exists()) {
        op = OperationType.CREATE;
        await setDoc(ref, {
          uid,
          ...safePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        knownSaveDocs.add(uid);
        return;
      }

      const existingData = snap.data() as Record<string, unknown> | undefined;
      if (hasExactDocSchema(existingData, USER_SAVE_KEYS, uid)) {
        op = OperationType.UPDATE;
        await updateDoc(ref, {
          ...safePayload,
          updatedAt: serverTimestamp(),
        });
        knownSaveDocs.add(uid);
      } else {
        op = OperationType.UPDATE;
        const preservedCreatedAt =
          existingData?.createdAt instanceof Timestamp
            ? existingData.createdAt
            : serverTimestamp();
        await setDoc(ref, {
          uid,
          ...safePayload,
          createdAt: preservedCreatedAt,
          updatedAt: serverTimestamp(),
        });
        knownSaveDocs.add(uid);
      }
    } catch (error) {
      handleFirestoreError(error, op, path);
    }
  });
}

export interface CloudSaveSnapshot {
  playerId: string;
  friendCode: string;
  playerName: string;
  avatarId: string;
  frameId: FrameId;
  cash: number;
  coins: number;
  diamonds: number;
  shareCards: number;
  lawyersCount: number;
  agentLevel: number;
}

export async function loadPrivateSaveFromFirestore(
  uid: string
): Promise<CloudSaveSnapshot | null> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return null;
  const path = `users/${uid}/private/save`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'save'));
    if (!snap.exists()) return null;
    knownSaveDocs.add(uid);
    const d = snap.data();
    return {
      playerId: String(d.playerId || uid),
      friendCode: String(d.friendCode || ''),
      playerName: String(d.playerName || 'Tuan Tanah Baru'),
      avatarId: String(d.avatarId || 'male_1'),
      frameId: (d.frameId || 'bronze') as FrameId,
      cash: Number(d.cash ?? 50000),
      coins: Number(d.coins ?? 50),
      diamonds: Number(d.diamonds ?? 25),
      shareCards: Number(d.shareCards ?? 3),
      lawyersCount: Math.max(1, Number(d.lawyersCount ?? 2)),
      agentLevel: Math.max(1, Number(d.agentLevel ?? 1)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

function mapDocToOnlinePlayer(raw: Record<string, unknown>, docId: string): OnlinePlayerInfo {
  const updatedMs =
    raw.updatedAt && typeof (raw.updatedAt as { toMillis?: () => number }).toMillis === 'function'
      ? (raw.updatedAt as { toMillis: () => number }).toMillis()
      : Date.now();
  return {
    id: String(raw.playerId || docId),
    firebaseUid: String(raw.uid || docId),
    friendCode: raw.friendCode ? String(raw.friendCode) : undefined,
    name: String(raw.name || 'Tuan Tanah'),
    avatarId: String(raw.avatarId || 'male_1'),
    frameId: (raw.frameId || 'bronze') as FrameId,
    netWorth: Number(raw.netWorth || 50000),
    level: Math.max(1, Number(raw.level || 1)),
    agentLevel: Math.max(1, Number(raw.agentLevel || 1)),
    lat: Number(raw.lat ?? -6.1754),
    lng: Number(raw.lng ?? 106.8272),
    lastActive: updatedMs,
    propertiesCount: Number(raw.propertiesCount ?? 0),
    totalRentCollected: Number(raw.totalRentCollected ?? 0),
    isBot: false,
  };
}

export function subscribeGlobalPlayersFromFirestore(
  onPlayers: (players: OnlinePlayerInfo[]) => void
): () => void {
  const q = query(
    collection(db, 'player_directory'),
    where('isPublic', '==', true),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToOnlinePlayer(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.netWorth - a.netWorth);
      onPlayers(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'player_directory');
    }
  );
}

export async function searchPlayersInFirestore(
  searchTerm: string
): Promise<OnlinePlayerInfo[]> {
  const needle = searchTerm.trim().toLowerCase();
  if (!needle) return [];
  try {
    const q = query(
      collection(db, 'player_directory'),
      where('isPublic', '==', true),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToOnlinePlayer(d.data() as Record<string, unknown>, d.id))
      .filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          (p.friendCode && p.friendCode.toLowerCase().includes(needle)) ||
          p.id.toLowerCase().includes(needle) ||
          (p.firebaseUid && p.firebaseUid.toLowerCase().includes(needle))
      )
      .sort((a, b) => b.netWorth - a.netWorth);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'player_directory');
    return [];
  }
}
