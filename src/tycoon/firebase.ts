/// <reference types="vite/client" />
import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
  UserInfo,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  DocumentSnapshot,
  Firestore,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  QueryDocumentSnapshot,
  QuerySnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getLeaderboardWealth, isDeveloperEmail } from './economy';
import { FrameId, GlobalChatMessage, OnlinePlayerInfo, TycoonState } from './types';

interface FirebaseAppletConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

const configModules = import.meta.glob<{ default: FirebaseAppletConfig }>(
  '/firebase-applet-config.json',
  { eager: true }
);
const rawConfig = Object.values(configModules)[0]?.default ?? null;
const hasValidConfig = Boolean(
  rawConfig &&
    typeof rawConfig.apiKey === 'string' &&
    rawConfig.apiKey.length > 0 &&
    typeof rawConfig.projectId === 'string' &&
    rawConfig.projectId.length > 0 &&
    rawConfig.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (hasValidConfig && rawConfig) {
  try {
    app = initializeApp(rawConfig);
    authInstance = getAuth(app);
    dbInstance = rawConfig.firestoreDatabaseId
      ? getFirestore(app, rawConfig.firestoreDatabaseId)
      : getFirestore(app);
  } catch (err) {
    console.error('Firebase init warning:', err);
  }
}

export const auth = authInstance;
export const db = dbInstance;

export function isFirebaseConfigured(): boolean {
  return Boolean(authInstance && dbInstance);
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
  const user = authInstance?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData.map((provider: UserInfo) => ({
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

async function testConnection(): Promise<void> {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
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
  if (!authInstance) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!authInstance) {
    throw new Error('Firebase Auth belum aktif. Selesaikan konfirmasi Firebase terlebih dahulu.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(authInstance, provider);
  return cred.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  if (!authInstance) {
    throw new Error('Firebase Auth belum aktif. Selesaikan konfirmasi Firebase terlebih dahulu.');
  }
  const cleanEmail = email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(authInstance, cleanEmail, password);
  const cleanName = displayName?.trim().slice(0, 32);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(cred.user).catch(() => {});
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  if (!authInstance) {
    throw new Error('Firebase Auth belum aktif. Selesaikan konfirmasi Firebase terlebih dahulu.');
  }
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(authInstance, cleanEmail, password);
  return cred.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (authInstance?.currentUser && !authInstance.currentUser.emailVerified) {
    await sendEmailVerification(authInstance.currentUser);
  }
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!authInstance?.currentUser) return null;
  await reload(authInstance.currentUser);
  return authInstance.currentUser;
}

export async function signOutFirebase(): Promise<void> {
  if (!authInstance) return;
  await signOut(authInstance);
}

export function formatFirebaseAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Provider Email/Password belum diaktifkan di Firebase Console (Authentication > Sign-in method). Silakan aktifkan terlebih dahulu atau gunakan Masuk Google.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'Email ini sudah terdaftar. Silakan pindah ke tab Masuk Email.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Format alamat email tidak valid.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Kata sandi terlalu pendek (minimal 6 karakter).';
  }
  if (
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found') ||
    raw.includes('auth/invalid-credential')
  ) {
    return 'Email atau kata sandi salah. Periksa kembali lalu coba lagi.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Login Google dibatalkan.';
  }
  return raw || 'Terjadi kendala autentikasi.';
}

export async function computeEmailHash(email?: string | null): Promise<string> {
  const clean = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!clean || !clean.includes('@')) return '';
  if (typeof crypto === 'undefined' || !crypto.subtle) return '';
  try {
    const encoded = new TextEncoder().encode(clean);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return '';
  }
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
  'emailHash',
  'name',
  'nameLower',
  'avatarId',
  'frameId',
  'netWorth',
  'propertyWealth',
  'isDeveloper',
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

async function fetchLatestDoc(ref: ReturnType<typeof doc>): Promise<DocumentSnapshot<DocumentData>> {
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
  email?: string | null;
  name: string;
  avatarId: string;
  frameId: FrameId;
  netWorth: number;
  propertyWealth: number;
  isDeveloper?: boolean;
  level: number;
  agentLevel: number;
  lat: number;
  lng: number;
  propertiesCount: number;
  totalRentCollected: number;
  isOnline: boolean;
}): Promise<void> {
  if (!authInstance || !dbInstance) return;
  const user = authInstance.currentUser;
  if (!user || user.uid !== params.uid || !user.emailVerified) return;

  return enqueueByUid(directoryWriteQueue, params.uid, async () => {
    if (!authInstance || !dbInstance) return;
    const activeUser = authInstance.currentUser;
    if (!activeUser || activeUser.uid !== params.uid || !activeUser.emailVerified) return;

    const path = `player_directory/${params.uid}`;
    const ref = doc(dbInstance, 'player_directory', params.uid);
    const safeName = safeShortString(params.name, 'Tuan Tanah Baru', 32);
    const safeNameLower = safeShortString(safeName.toLowerCase(), 'tuan tanah baru', 32);
    const emailHash = await computeEmailHash(params.email ?? activeUser.email ?? '');
    const verifiedDev = isDeveloperEmail(activeUser.email) && params.isDeveloper !== false;
    const safePayload = {
      playerId: sanitizeId(params.playerId, params.uid),
      friendCode: sanitizeFriendCode(params.friendCode, params.uid),
      emailHash,
      name: safeName,
      nameLower: safeNameLower,
      avatarId: safeShortString(params.avatarId, 'male_1', 32),
      frameId: safeShortString(params.frameId, 'wood', 24),
      netWorth: safeFiniteInt(params.netWorth, 0, 50000),
      propertyWealth: safeFiniteInt(params.propertyWealth, 0, 0),
      isDeveloper: verifiedDev,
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
  if (!authInstance || !dbInstance) return;
  const user = authInstance.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;

  return enqueueByUid(saveWriteQueue, uid, async () => {
    if (!authInstance || !dbInstance) return;
    const activeUser = authInstance.currentUser;
    if (!activeUser || activeUser.uid !== uid || !activeUser.emailVerified) return;

    const path = `users/${uid}/private/save`;
    const ref = doc(dbInstance, 'users', uid, 'private', 'save');
    const safeName = safeShortString(state.playerName, 'Tuan Tanah Baru', 32);
    const safePayload = {
      playerId: sanitizeId(state.playerId, uid),
      friendCode: sanitizeFriendCode(friendCode, uid),
      playerName: safeName,
      avatarId: safeShortString(state.avatarId, 'male_1', 32),
      frameId: safeShortString(state.frameId, 'wood', 24),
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
  if (!authInstance || !dbInstance) return null;
  const user = authInstance.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return null;
  const path = `users/${uid}/private/save`;
  try {
    const snap = await getDoc(doc(dbInstance, 'users', uid, 'private', 'save'));
    if (!snap.exists()) return null;
    knownSaveDocs.add(uid);
    const d = snap.data();
    return {
      playerId: String(d.playerId || uid),
      friendCode: String(d.friendCode || ''),
      playerName: String(d.playerName || 'Tuan Tanah Baru'),
      avatarId: String(d.avatarId || 'male_1'),
      frameId: (d.frameId || 'wood') as FrameId,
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
    emailHash: raw.emailHash ? String(raw.emailHash) : undefined,
    name: String(raw.name || 'Tuan Tanah'),
    avatarId: String(raw.avatarId || 'male_1'),
    frameId: (raw.frameId || 'wood') as FrameId,
    netWorth: Number(raw.netWorth || 50000),
    propertyWealth:
      raw.propertyWealth !== undefined
        ? Number(raw.propertyWealth)
        : Math.max(0, Number(raw.netWorth || 50000) - 50000),
    isDeveloper: Boolean(raw.isDeveloper),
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
  if (!dbInstance) return () => {};
  const q = query(
    collection(dbInstance, 'player_directory'),
    where('isPublic', '==', true),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const list = snapshot.docs
        .map((d: QueryDocumentSnapshot<DocumentData>) =>
          mapDocToOnlinePlayer(d.data() as Record<string, unknown>, d.id)
        )
        .sort(
          (a: OnlinePlayerInfo, b: OnlinePlayerInfo) =>
            getLeaderboardWealth(b) - getLeaderboardWealth(a)
        );
      onPlayers(list);
    },
    (error: unknown) => {
      handleFirestoreError(error, OperationType.LIST, 'player_directory');
    }
  );
}

export async function searchPlayersInFirestore(
  searchTerm: string
): Promise<OnlinePlayerInfo[]> {
  if (!dbInstance) return [];
  const needle = searchTerm.trim().toLowerCase();
  if (!needle) return [];
  try {
    const emailHashNeedle = needle.includes('@') ? await computeEmailHash(needle) : '';
    const q = query(
      collection(dbInstance, 'player_directory'),
      where('isPublic', '==', true),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d: QueryDocumentSnapshot<DocumentData>) =>
        mapDocToOnlinePlayer(d.data() as Record<string, unknown>, d.id)
      )
      .filter(
        (p: OnlinePlayerInfo) =>
          p.name.toLowerCase().includes(needle) ||
          (p.friendCode && p.friendCode.toLowerCase().includes(needle)) ||
          p.id.toLowerCase().includes(needle) ||
          (p.firebaseUid && p.firebaseUid.toLowerCase().includes(needle)) ||
          (emailHashNeedle && p.emailHash === emailHashNeedle)
      )
      .sort(
        (a: OnlinePlayerInfo, b: OnlinePlayerInfo) =>
          getLeaderboardWealth(b) - getLeaderboardWealth(a)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'player_directory');
    return [];
  }
}

export function subscribeGlobalChat(
  onMessages: (messages: GlobalChatMessage[]) => void,
  limitCount: number = 60
): () => void {
  if (!authInstance?.currentUser || !dbInstance) {
    onMessages([]);
    return () => {};
  }
  const q = query(
    collection(dbInstance, 'global_chat'),
    where('isHuman', '==', true),
    limit(120)
  );
  return onSnapshot(
    q,
    (snapshot: QuerySnapshot<DocumentData>) => {
      const items: GlobalChatMessage[] = snapshot.docs
        .map((d: QueryDocumentSnapshot<DocumentData>) => {
          const raw = d.data() as Record<string, unknown>;
          const createdMs =
            raw.createdAt &&
            typeof (raw.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (raw.createdAt as { toMillis: () => number }).toMillis()
              : Date.now();
          return {
            id: String(raw.id || d.id),
            uid: String(raw.uid || ''),
            senderId: String(raw.senderId || ''),
            senderName: String(raw.senderName || 'Tuan Tanah'),
            senderAvatarId: String(raw.senderAvatarId || 'male_1'),
            senderFrameId: (raw.senderFrameId || 'wood') as FrameId,
            isVip: Boolean(raw.isVip),
            isDeveloper: Boolean(raw.isDeveloper),
            isHuman: true as const,
            text: String(raw.text || ''),
            createdAt: createdMs,
          };
        })
        .filter((m: GlobalChatMessage) => m.text.length > 0)
        .sort((a: GlobalChatMessage, b: GlobalChatMessage) => a.createdAt - b.createdAt)
        .slice(-limitCount);
      onMessages(items);
    },
    (error: unknown) => {
      handleFirestoreError(error, OperationType.LIST, 'global_chat');
    }
  );
}

export async function sendGlobalChatMessage(params: {
  senderId: string;
  senderName: string;
  senderAvatarId: string;
  senderFrameId: FrameId;
  isVip: boolean;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!authInstance || !dbInstance) {
    return { ok: false, error: 'Layanan Cloud Chat belum tersedia saat ini.' };
  }
  const user = authInstance.currentUser;
  if (!user) {
    return { ok: false, error: 'Silakan masuk akun terlebih dahulu untuk ikut chat global.' };
  }
  if (!user.emailVerified) {
    return {
      ok: false,
      error: 'Verifikasi email Anda terlebih dahulu sebelum mengirim pesan ke Chat Global.',
    };
  }
  const cleanText = params.text.trim().slice(0, 240);
  if (!cleanText) {
    return { ok: false, error: 'Pesan tidak boleh kosong.' };
  }

  const msgId = sanitizeId(
    `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    `msg_${Date.now()}`
  );
  const path = `global_chat/${msgId}`;
  try {
    await setDoc(doc(dbInstance, 'global_chat', msgId), {
      id: msgId,
      uid: user.uid,
      senderId: sanitizeId(params.senderId, user.uid),
      senderName: safeShortString(params.senderName, 'Tuan Tanah', 32),
      senderAvatarId: safeShortString(params.senderAvatarId, 'male_1', 32),
      senderFrameId: safeShortString(params.senderFrameId, 'wood', 24),
      isVip: Boolean(params.isVip),
      isDeveloper: isDeveloperEmail(user.email),
      isHuman: true,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return { ok: false, error: 'Gagal mengirim pesan. Coba lagi.' };
  }
}

export async function deleteGlobalChatMessage(msgId: string): Promise<void> {
  if (!authInstance || !dbInstance) return;
  const user = authInstance.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanId = sanitizeId(msgId, '');
  if (!cleanId) return;
  const path = `global_chat/${cleanId}`;
  try {
    await deleteDoc(doc(dbInstance, 'global_chat', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
