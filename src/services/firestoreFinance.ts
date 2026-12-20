import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_CATEGORIES } from '../data/seed';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  Budget,
  Category,
  DebtPayment,
  DebtRecord,
  FinanceState,
  IconKey,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/finance';
import { BUILTIN_ICON_KEYS } from '../components/CategoryIcon';
import { AuthUser, isValidAvatarDataUrl } from '../utils/auth';
import { isBadgeIconKey, isCustomLogoDataUrl } from '../utils/customLogo';
import {
  applyTransactionToWallets,
  buildDebtInitialTransaction,
  findLinkedDebtInitialTransaction,
  findLinkedDebtPaymentTransaction,
  getCurrentTimeHHMM,
  getTodayIsoDate,
  resolveDisplayTime,
  sanitizeTimeHHMM,
} from '../utils/finance';

export interface CloudUserProfileDoc {
  ownerId: string;
  name: string;
  avatarUrl?: string;
  hideBalances: boolean;
  categoriesInitialized: boolean;
  disabled?: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AdminManagedAccount {
  uid: string;
  name: string;
  email: string;
  avatarUrl?: string;
  disabled: boolean;
  createdAt: string;
  updatedAt: string;
  walletCount: number;
  transactionCount: number;
  debtCount: number;
  totalBalance: number;
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  if (cleaned.length > 0 && /^[a-zA-Z0-9_-]+$/.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return (s || fallback).slice(0, maxLen);
}

function sanitizeHexColor(val: unknown, fallback: string): string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim()) ? val.trim() : fallback;
}

function sanitizeIcon(val: unknown, fallback: IconKey): IconKey {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (BUILTIN_ICON_KEYS.has(trimmed)) return trimmed as IconKey;
  if (isBadgeIconKey(trimmed)) return trimmed;
  if (isCustomLogoDataUrl(trimmed)) return trimmed;
  return fallback;
}

function sanitizeIsoDate(val: unknown, fallback: string): string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : fallback;
}

function sanitizeOptionalIsoDate(val: unknown): string | undefined {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : undefined;
}

function sanitizeMonthKey(val: unknown): string | undefined {
  return typeof val === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(val) ? val : undefined;
}

function sanitizeAvatarUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 400_000) return undefined;
  if (isValidAvatarDataUrl(trimmed)) return trimmed;
  if (/^https:\/\/[^\s]+$/.test(trimmed)) return trimmed;
  return undefined;
}

function tsToIso(val: unknown): string {
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function isTransientOfflineError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('network-request-failed') ||
    msg.includes('could not reach cloud firestore backend')
  );
}

async function getDocWithRetry(ref: ReturnType<typeof doc>, maxAttempts = 3) {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await getDoc(ref);
    } catch (err) {
      lastErr = err;
      if (!isTransientOfflineError(err) || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 700));
    }
  }
  throw lastErr;
}

const inFlightEnsureProfilePromises = new Map<string, Promise<AuthUser>>();

export function ensureCloudUserProfile(firebaseUser: User): Promise<AuthUser> {
  const uid = firebaseUser.uid;
  const existingPromise = inFlightEnsureProfilePromises.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = ensureCloudUserProfileInternal(firebaseUser).finally(() => {
    if (inFlightEnsureProfilePromises.get(uid) === run) {
      inFlightEnsureProfilePromises.delete(uid);
    }
  });
  inFlightEnsureProfilePromises.set(uid, run);
  return run;
}

async function ensureCloudUserProfileInternal(firebaseUser: User): Promise<AuthUser> {
  const uid = firebaseUser.uid;
  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const categoriesPath = `users/${uid}/categories`;
  const profileRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');

  const safeName = clampString(
    firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pengguna Catatan',
    80,
    'Pengguna'
  );
  const validName = safeName.length >= 2 ? safeName : `${safeName} User`.slice(0, 80);
  const safeEmail = clampString(firebaseUser.email || `${uid}@google.user`, 254);
  const safeAvatar = sanitizeAvatarUrl(firebaseUser.photoURL);

  let existingData: CloudUserProfileDoc | null = null;
  let profileExists = false;

  try {
    const snap = await getDocWithRetry(profileRef);
    profileExists = snap.exists();
    if (profileExists) {
      existingData = snap.data() as CloudUserProfileDoc;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  // Step 1: Create parent /users/{uid} document first so committed parent exists
  // before any subcollection rules evaluate hasParentUser(uid).
  if (!profileExists) {
    const profilePayload: Record<string, unknown> = {
      ownerId: uid,
      name: validName,
      hideBalances: false,
      categoriesInitialized: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safeAvatar) {
      profilePayload.avatarUrl = safeAvatar;
    }
    try {
      await setDoc(profileRef, profilePayload);
    } catch (error) {
      // If another tab or listener created the document concurrently, verify before failing.
      let recovered = false;
      try {
        const retrySnap = await getDocWithRetry(profileRef);
        if (retrySnap.exists()) {
          profileExists = true;
          existingData = retrySnap.data() as CloudUserProfileDoc;
          recovered = true;
        }
      } catch {
        // Ignore verification error and rethrow original CREATE failure below
      }
      if (!recovered) {
        handleFirestoreError(error, OperationType.CREATE, profilePath);
      }
    }
  }

  if (profileExists && !existingData?.ownerId) {
    const repairPayload: Record<string, unknown> = {
      ownerId: uid,
      updatedAt: serverTimestamp(),
    };
    if (typeof existingData?.hideBalances !== 'boolean') {
      repairPayload.hideBalances = false;
    }
    if (typeof existingData?.categoriesInitialized !== 'boolean') {
      repairPayload.categoriesInitialized = false;
    }
    try {
      await updateDoc(profileRef, repairPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }

  // Step 2: Ensure private/info subcollection document exists.
  try {
    const privSnap = await getDocWithRetry(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        ownerId: uid,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  // Step 3: Seed default categories in safe chunks (<= 10 ops per batch) if needed.
  if (!profileExists || existingData?.categoriesInitialized !== true) {
    try {
      const existingCatsSnap = await getDocs(
        query(collection(db, 'users', uid, 'categories'), where('ownerId', '==', uid))
      );
      const existingCatIds = new Set(existingCatsSnap.docs.map((d) => d.id));
      const missingCategories = DEFAULT_CATEGORIES.filter((cat) => !existingCatIds.has(cat.id));
      if (missingCategories.length > 0) {
        const catOps = missingCategories.map((cat) => (batch: ReturnType<typeof writeBatch>) => {
          batch.set(doc(db, 'users', uid, 'categories', cat.id), {
            ownerId: uid,
            name: clampString(cat.name, 60, 'Kategori'),
            type: cat.type,
            icon: cat.icon,
            color: cat.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await commitOpsInChunks(catOps);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, categoriesPath);
    }

    try {
      await updateDoc(profileRef, {
        categoriesInitialized: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }

  return {
    id: uid,
    name: existingData ? clampString(existingData.name, 80, validName) : validName,
    identifier: safeEmail,
    createdAt: existingData ? tsToIso(existingData.createdAt) : new Date().toISOString(),
    avatarUrl: (existingData ? sanitizeAvatarUrl(existingData.avatarUrl) : undefined) ?? safeAvatar,
    authMode: 'firebase',
    disabled: Boolean(existingData?.disabled),
  };
}

export function subscribeCloudUserProfile(
  uid: string,
  email: string,
  onProfile: (authUser: AuthUser, hideBalances: boolean) => void
): () => void {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (auth.currentUser?.uid !== uid || !snap.exists()) return;
      const data = snap.data() as CloudUserProfileDoc;
      onProfile(
        {
          id: uid,
          name: clampString(data.name, 80, 'Pengguna'),
          identifier: email,
          createdAt: tsToIso(data.createdAt),
          avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
          authMode: 'firebase',
          disabled: Boolean(data.disabled),
        },
        Boolean(data.hideBalances)
      );
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function updateCloudUserProfile(
  uid: string,
  patch: { name?: string; avatarUrl?: string | null }
): Promise<void> {
  const path = `users/${uid}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.name !== undefined) {
    const cleanName = clampString(patch.name, 80);
    if (cleanName.length < 2) {
      throw new Error('Nama lengkap minimal 2 karakter.');
    }
    updates.name = cleanName;
  }

  if (patch.avatarUrl === null) {
    updates.avatarUrl = deleteField();
  } else if (patch.avatarUrl !== undefined) {
    const valid = sanitizeAvatarUrl(patch.avatarUrl);
    if (!valid) {
      throw new Error('Format foto profil tidak valid atau ukuran terlalu besar.');
    }
    updates.avatarUrl = valid;
  }

  try {
    await updateDoc(doc(db, 'users', uid), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudPrivacy(uid: string, hideBalances: boolean): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      hideBalances: Boolean(hideBalances),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCloudFinanceState(
  uid: string,
  onStatePatch: (patch: Partial<FinanceState>) => void
): () => void {
  const unsubWallets = onSnapshot(
    query(collection(db, 'users', uid, 'wallets'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const wallets: Wallet[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          name: String(v.name || 'Dompet'),
          type: (v.type as Wallet['type']) || 'bank',
          balance: Number(v.balance) || 0,
          icon: sanitizeIcon(v.icon, 'wallet'),
          color: sanitizeHexColor(v.color, '#0284C7'),
          ...(typeof v.accountNumber === 'string' && v.accountNumber ? { accountNumber: v.accountNumber } : {}),
        };
      });
      onStatePatch({ wallets });
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/wallets`);
    }
  );

  const unsubCategories = onSnapshot(
    query(collection(db, 'users', uid, 'categories'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const categories: Category[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          name: String(v.name || 'Kategori'),
          type: v.type === 'income' ? 'income' : 'expense',
          icon: sanitizeIcon(v.icon, 'more-horizontal'),
          color: sanitizeHexColor(v.color, '#64748B'),
        };
      });
      onStatePatch({ categories });
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/categories`);
    }
  );

  const unsubTransactions = onSnapshot(
    query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const transactions: Transaction[] = snap.docs.map((d) => {
        const v = d.data();
        const createdAtIso = tsToIso(v.createdAt);
        const cleanTime = sanitizeTimeHHMM(v.time);
        return {
          id: d.id,
          type: (v.type as Transaction['type']) || 'expense',
          amount: Number(v.amount) || 0,
          categoryId: String(v.categoryId || ''),
          walletId: String(v.walletId || ''),
          ...(typeof v.toWalletId === 'string' && v.toWalletId ? { toWalletId: v.toWalletId } : {}),
          date: String(v.date || getTodayIsoDate()),
          ...(cleanTime ? { time: cleanTime } : {}),
          note: String(v.note || ''),
          createdAt: createdAtIso,
        };
      });
      transactions.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        const timeB = resolveDisplayTime(b.time, b.createdAt);
        const timeA = resolveDisplayTime(a.time, a.createdAt);
        if (timeB !== timeA) return timeB.localeCompare(timeA);
        return b.createdAt.localeCompare(a.createdAt);
      });
      onStatePatch({ transactions });
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/transactions`);
    }
  );

  const unsubBudgets = onSnapshot(
    query(collection(db, 'users', uid, 'budgets'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const budgets: Budget[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          categoryId: String(v.categoryId || ''),
          monthKey: String(v.monthKey || ''),
          limit: Number(v.limit) || 0,
        };
      });
      onStatePatch({ budgets });
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/budgets`);
    }
  );

  const unsubGoals = onSnapshot(
    query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const goals: SavingsGoal[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          name: String(v.name || 'Target'),
          targetAmount: Number(v.targetAmount) || 0,
          currentAmount: Number(v.currentAmount) || 0,
          deadline: String(v.deadline || getTodayIsoDate()),
          color: sanitizeHexColor(v.color, '#059669'),
          icon: sanitizeIcon(v.icon, 'piggy-bank'),
        };
      });
      onStatePatch({ goals });
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/goals`);
    }
  );

  let latestDebts: DebtRecord[] = [];
  let latestPayments: DebtPayment[] = [];

  const emitDebts = () => {
    const byDebt = new Map<string, DebtPayment[]>();
    for (const p of latestPayments) {
      const list = byDebt.get(p.debtId) || [];
      list.push(p);
      byDebt.set(p.debtId, list);
    }
    const merged: DebtRecord[] = latestDebts.map((d) => {
      const payments = (byDebt.get(d.id) || []).sort((a, b) => {
        const cmp = a.date.localeCompare(b.date);
        if (cmp !== 0) return cmp;
        const timeCmp = (a.time || '00:00').localeCompare(b.time || '00:00');
        return timeCmp !== 0 ? timeCmp : a.id.localeCompare(b.id);
      });
      const paidFromHistory = payments.reduce((s, p) => s + p.amount, 0);
      const paidAmount = payments.length > 0 ? Math.min(d.amount, paidFromHistory) : Math.min(d.amount, d.paidAmount ?? 0);
      return {
        ...d,
        paidAmount,
        payments,
      };
    });
    onStatePatch({ debts: merged });
  };

  const unsubDebts = onSnapshot(
    query(collection(db, 'users', uid, 'debts'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      latestDebts = snap.docs.map((d) => {
        const v = d.data();
          const parsedDueDate = sanitizeOptionalIsoDate(v.dueDate);
          return {
            id: d.id,
            personName: String(v.personName || 'Pihak'),
            kind: v.kind === 'receivable' ? 'receivable' : 'debt',
            amount: Number(v.amount) || 0,
            paidAmount: Math.max(0, Number(v.paidAmount) || 0),
            ...(parsedDueDate ? { dueDate: parsedDueDate } : {}),
            ...(typeof v.walletId === 'string' && v.walletId ? { walletId: v.walletId } : {}),
            ...(typeof v.transactionId === 'string' && v.transactionId ? { transactionId: v.transactionId } : {}),
            note: String(v.note || ''),
            isPaid: Boolean(v.isPaid),
          };
      });
      emitDebts();
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/debts`);
    }
  );

  const unsubDebtPayments = onSnapshot(
    query(collection(db, 'users', uid, 'debtPayments'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      latestPayments = snap.docs.map((d) => {
        const v = d.data();
        const createdAtIso = tsToIso(v.createdAt);
        const resolvedTime = resolveDisplayTime(v.time, createdAtIso);
        return {
          id: d.id,
          debtId: String(v.debtId || ''),
          amount: Number(v.amount) || 0,
          date: String(v.date || getTodayIsoDate()),
          ...(resolvedTime ? { time: resolvedTime } : {}),
          ...(typeof v.walletId === 'string' && v.walletId ? { walletId: v.walletId } : {}),
          ...(typeof v.transactionId === 'string' && v.transactionId
            ? { transactionId: v.transactionId }
            : {}),
          note: String(v.note || ''),
          ...(createdAtIso ? { createdAt: createdAtIso } : {}),
        };
      });
      emitDebts();
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/debtPayments`);
    }
  );

  const unsubBills = onSnapshot(
    query(collection(db, 'users', uid, 'bills'), where('ownerId', '==', uid)),
    (snap) => {
      if (auth.currentUser?.uid !== uid) return;
      const bills: RecurringBill[] = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          name: String(v.name || 'Tagihan'),
          amount: Number(v.amount) || 0,
          categoryId: String(v.categoryId || ''),
          walletId: String(v.walletId || ''),
          dueDay: Number(v.dueDay) || 1,
          ...(typeof v.lastPaidMonth === 'string' && v.lastPaidMonth ? { lastPaidMonth: v.lastPaidMonth } : {}),
        };
      });
      onStatePatch({ bills });
    },
    (error) => {
      if (auth.currentUser?.uid !== uid) return;
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/bills`);
    }
  );

  return () => {
    unsubWallets();
    unsubCategories();
    unsubTransactions();
    unsubBudgets();
    unsubGoals();
    unsubDebts();
    unsubDebtPayments();
    unsubBills();
  };
}

export async function cloudAddWallet(uid: string, input: Omit<Wallet, 'id'>, forcedId?: string): Promise<Wallet> {
  const walletId = sanitizeId(forcedId || `wal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'wal');
  const path = `users/${uid}/wallets/${walletId}`;
  const cleanName = clampString(input.name, 80, 'Dompet');
  const cleanAcc = clampString(input.accountNumber || '', 40);
  const cleanColor = sanitizeHexColor(input.color, '#0284C7');
  const cleanIcon = sanitizeIcon(input.icon, 'wallet');
  const balance = Math.round(Number(input.balance) || 0);

  const payload: Record<string, unknown> = {
    ownerId: uid,
    name: cleanName,
    type: input.type,
    balance,
    icon: cleanIcon,
    color: cleanColor,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanAcc) {
    payload.accountNumber = cleanAcc;
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'wallets', walletId), payload);
    await batch.commit();
    return {
      id: walletId,
      name: cleanName,
      type: input.type,
      balance,
      icon: cleanIcon,
      color: cleanColor,
      ...(cleanAcc ? { accountNumber: cleanAcc } : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateWallet(
  uid: string,
  id: string,
  existingWallet: Wallet,
  patch: Partial<Omit<Wallet, 'id'>>
): Promise<void> {
  const path = `users/${uid}/wallets/${id}`;
  const mergedName = clampString(patch.name ?? existingWallet.name, 80, 'Dompet');
  const mergedType = patch.type ?? existingWallet.type;
  const mergedBalance = Math.round(Number(patch.balance ?? existingWallet.balance) || 0);
  const mergedIcon = sanitizeIcon(patch.icon ?? existingWallet.icon, 'wallet');
  const mergedColor = sanitizeHexColor(patch.color ?? existingWallet.color, '#0284C7');
  const rawAcc = patch.accountNumber !== undefined ? patch.accountNumber : existingWallet.accountNumber;
  const cleanAcc = clampString(rawAcc || '', 40);

  const updates: Record<string, unknown> = {
    name: mergedName,
    type: mergedType,
    balance: mergedBalance,
    icon: mergedIcon,
    color: mergedColor,
    updatedAt: serverTimestamp(),
    accountNumber: cleanAcc ? cleanAcc : deleteField(),
  };

  try {
    await updateDoc(doc(db, 'users', uid, 'wallets', id), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteWallet(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/wallets/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'wallets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudAddCategory(
  uid: string,
  input: Omit<Category, 'id'>,
  forcedId?: string
): Promise<Category> {
  const catId = sanitizeId(forcedId || `cat-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'cat');
  const path = `users/${uid}/categories/${catId}`;
  const cleanName = clampString(input.name, 60, 'Kategori');
  const cleanIcon = sanitizeIcon(input.icon, input.type === 'income' ? 'briefcase' : 'shopping-bag');
  const cleanColor = sanitizeHexColor(input.color, input.type === 'income' ? '#059669' : '#E11D48');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'categories', catId), {
      ownerId: uid,
      name: cleanName,
      type: input.type,
      icon: cleanIcon,
      color: cleanColor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      id: catId,
      name: cleanName,
      type: input.type,
      icon: cleanIcon,
      color: cleanColor,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateCategory(
  uid: string,
  id: string,
  existingCat: Category,
  patch: Partial<Omit<Category, 'id'>>
): Promise<void> {
  const path = `users/${uid}/categories/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'categories', id), {
      name: clampString(patch.name ?? existingCat.name, 60, 'Kategori'),
      type: patch.type ?? existingCat.type,
      icon: sanitizeIcon(patch.icon ?? existingCat.icon, 'more-horizontal'),
      color: sanitizeHexColor(patch.color ?? existingCat.color, '#64748B'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteCategory(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/categories/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudAddTransaction(
  uid: string,
  wallets: Wallet[],
  input: Omit<Transaction, 'id' | 'createdAt'>,
  forcedId?: string
): Promise<Transaction> {
  const txId = sanitizeId(forcedId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'tx');
  const path = `users/${uid}/transactions/${txId}`;
  const cleanAmount = Math.max(1, Math.round(Number(input.amount) || 0));
  const cleanDate = sanitizeIsoDate(input.date, getTodayIsoDate());
  const cleanTime = sanitizeTimeHHMM(input.time) || getCurrentTimeHHMM();
  const cleanNote = clampString(input.note || '', 200);
  const cleanCategoryId = clampString(
    input.categoryId || (input.type === 'transfer' ? 'transfer' : 'cat-lainnya-out'),
    128,
    input.type === 'transfer' ? 'transfer' : 'cat-lainnya-out'
  );
  const cleanWalletId = clampString(input.walletId, 128, 'wal-default');
  const cleanToWalletId = input.type === 'transfer' ? clampString(input.toWalletId || '', 128) : '';

  const newTx: Transaction = {
    id: txId,
    type: input.type,
    amount: cleanAmount,
    categoryId: cleanCategoryId,
    walletId: cleanWalletId,
    ...(cleanToWalletId ? { toWalletId: cleanToWalletId } : {}),
    date: cleanDate,
    time: cleanTime,
    note: cleanNote,
    createdAt: new Date().toISOString(),
  };

  const nextWallets = applyTransactionToWallets(wallets, newTx, 1);

  try {
    const batch = writeBatch(db);
    const txPayload: Record<string, unknown> = {
      ownerId: uid,
      type: newTx.type,
      amount: cleanAmount,
      categoryId: cleanCategoryId,
      walletId: cleanWalletId,
      date: cleanDate,
      time: cleanTime,
      note: cleanNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanToWalletId) {
      txPayload.toWalletId = cleanToWalletId;
    }
    batch.set(doc(db, 'users', uid, 'transactions', txId), txPayload);

    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
          balance: nw.balance,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return newTx;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudUpdateTransaction(
  uid: string,
  wallets: Wallet[],
  existingTx: Transaction,
  input: Omit<Transaction, 'id' | 'createdAt'>
): Promise<void> {
  const path = `users/${uid}/transactions/${existingTx.id}`;
  const cleanAmount = Math.max(1, Math.round(Number(input.amount) || 0));
  const cleanDate = sanitizeIsoDate(input.date, existingTx.date);
  const cleanTime = sanitizeTimeHHMM(input.time);
  const cleanNote = clampString(input.note || '', 200);
  const cleanCategoryId = clampString(
    input.categoryId || (input.type === 'transfer' ? 'transfer' : 'cat-lainnya-out'),
    128,
    input.type === 'transfer' ? 'transfer' : 'cat-lainnya-out'
  );
  const cleanWalletId = clampString(input.walletId, 128, 'wal-default');
  const cleanToWalletId = input.type === 'transfer' ? clampString(input.toWalletId || '', 128) : '';

  const updatedTx: Transaction = {
    ...existingTx,
    type: input.type,
    amount: cleanAmount,
    categoryId: cleanCategoryId,
    walletId: cleanWalletId,
    ...(cleanToWalletId ? { toWalletId: cleanToWalletId } : {}),
    date: cleanDate,
    ...(cleanTime ? { time: cleanTime } : {}),
    note: cleanNote,
  };

  const revertedWallets = applyTransactionToWallets(wallets, existingTx, -1);
  const nextWallets = applyTransactionToWallets(revertedWallets, updatedTx, 1);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'transactions', existingTx.id), {
      type: updatedTx.type,
      amount: cleanAmount,
      categoryId: cleanCategoryId,
      walletId: cleanWalletId,
      toWalletId: cleanToWalletId ? cleanToWalletId : deleteField(),
      date: cleanDate,
      time: cleanTime ? cleanTime : deleteField(),
      note: cleanNote,
      updatedAt: serverTimestamp(),
    });

    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
          balance: nw.balance,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteTransaction(
  uid: string,
  wallets: Wallet[],
  existingTx: Transaction
): Promise<void> {
  const path = `users/${uid}/transactions/${existingTx.id}`;
  const nextWallets = applyTransactionToWallets(wallets, existingTx, -1);

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'transactions', existingTx.id));
    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
          balance: nw.balance,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudUpsertBudget(
  uid: string,
  existingBudget: Budget | undefined,
  categoryId: string,
  monthKey: string,
  limit: number,
  forcedId?: string
): Promise<void> {
  const cleanLimit = Math.max(1, Math.round(Number(limit) || 0));
  const cleanMonth = sanitizeMonthKey(monthKey) || getTodayIsoDate().slice(0, 7);
  const cleanCat = clampString(categoryId, 128);

  if (existingBudget) {
    const path = `users/${uid}/budgets/${existingBudget.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'budgets', existingBudget.id), {
        limit: cleanLimit,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const budId = sanitizeId(forcedId || `bud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'bud');
  const path = `users/${uid}/budgets/${budId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'budgets', budId), {
      ownerId: uid,
      categoryId: cleanCat,
      monthKey: cleanMonth,
      limit: cleanLimit,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudDeleteBudget(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/budgets/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'budgets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudAddGoal(
  uid: string,
  input: Omit<SavingsGoal, 'id'>,
  forcedId?: string
): Promise<void> {
  const goalId = sanitizeId(forcedId || `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'goal');
  const path = `users/${uid}/goals/${goalId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'goals', goalId), {
      ownerId: uid,
      name: clampString(input.name, 80, 'Target Tabungan'),
      targetAmount: Math.max(1, Math.round(Number(input.targetAmount) || 0)),
      currentAmount: Math.max(0, Math.round(Number(input.currentAmount) || 0)),
      deadline: sanitizeIsoDate(input.deadline, getTodayIsoDate()),
      color: sanitizeHexColor(input.color, '#059669'),
      icon: sanitizeIcon(input.icon, 'piggy-bank'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateGoal(
  uid: string,
  id: string,
  existingGoal: SavingsGoal,
  patch: Partial<Omit<SavingsGoal, 'id'>>
): Promise<void> {
  const path = `users/${uid}/goals/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', id), {
      name: clampString(patch.name ?? existingGoal.name, 80, 'Target Tabungan'),
      targetAmount: Math.max(1, Math.round(Number(patch.targetAmount ?? existingGoal.targetAmount) || 0)),
      currentAmount: Math.max(0, Math.round(Number(patch.currentAmount ?? existingGoal.currentAmount) || 0)),
      deadline: sanitizeIsoDate(patch.deadline ?? existingGoal.deadline, existingGoal.deadline),
      color: sanitizeHexColor(patch.color ?? existingGoal.color, '#059669'),
      icon: sanitizeIcon(patch.icon ?? existingGoal.icon, 'piggy-bank'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDepositToGoal(
  uid: string,
  wallets: Wallet[],
  goal: SavingsGoal,
  amount: number,
  walletId: string,
  txMeta?: { id?: string; date?: string; time?: string }
): Promise<void> {
  const cleanAmount = Math.max(1, Math.round(Number(amount) || 0));
  const txId = sanitizeId(txMeta?.id || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'tx');
  const path = `users/${uid}/goals/${goal.id}`;
  const cleanWalletId = clampString(walletId, 128, 'wal-default');
  const txDate = sanitizeIsoDate(txMeta?.date, getTodayIsoDate());
  const nowTime = sanitizeTimeHHMM(txMeta?.time) || getCurrentTimeHHMM();
  const nextGoalCurrentAmount =
    Math.max(0, Math.round(Number(goal.currentAmount) || 0)) + cleanAmount;

  const tx: Transaction = {
    id: txId,
    type: 'expense',
    amount: cleanAmount,
    categoryId: 'cat-lainnya-out',
    walletId: cleanWalletId,
    date: txDate,
    time: nowTime,
    note: clampString(`Setor target tabungan: ${goal.name}`, 200),
    createdAt: new Date().toISOString(),
  };
  const nextWallets = applyTransactionToWallets(wallets, tx, 1);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'goals', goal.id), {
      currentAmount: nextGoalCurrentAmount,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      type: 'expense',
      amount: cleanAmount,
      categoryId: tx.categoryId,
      walletId: cleanWalletId,
      date: tx.date,
      time: nowTime,
      note: tx.note,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
          balance: nw.balance,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudDeleteGoal(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/goals/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudAddDebt(
  uid: string,
  wallets: Wallet[],
  input: Omit<DebtRecord, 'id' | 'isPaid'> & { id?: string },
  txMeta?: { date?: string; time?: string }
): Promise<void> {
  const debtId = sanitizeId(input.id || `debt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'debt');
  const path = `users/${uid}/debts/${debtId}`;
  const cleanAmount = Math.max(1, Math.round(Number(input.amount) || 0));
  const cleanPerson = clampString(input.personName, 80, 'Pihak');
  const cleanKind = input.kind === 'receivable' ? 'receivable' : 'debt';
  const cleanDueDate = sanitizeOptionalIsoDate(input.dueDate);
  const cleanNote = clampString(input.note || '', 200);
  const cleanWalletId = input.walletId ? clampString(input.walletId, 128) : '';
  const hasLinkedWallet = Boolean(cleanWalletId && wallets.some((w) => w.id === cleanWalletId));
  const linkedTxId = hasLinkedWallet
    ? sanitizeId(input.transactionId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'tx')
    : '';

  try {
    const batch = writeBatch(db);
    const debtPayload: Record<string, unknown> = {
      ownerId: uid,
      personName: cleanPerson,
      kind: cleanKind,
      amount: cleanAmount,
      paidAmount: 0,
      note: cleanNote,
      isPaid: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanDueDate) {
      debtPayload.dueDate = cleanDueDate;
    }
    if (hasLinkedWallet) {
      debtPayload.walletId = cleanWalletId;
      debtPayload.transactionId = linkedTxId;
    }

    batch.set(doc(db, 'users', uid, 'debts', debtId), debtPayload);

    if (hasLinkedWallet) {
      const txDate = sanitizeIsoDate(txMeta?.date, getTodayIsoDate());
      const txTime = sanitizeTimeHHMM(txMeta?.time) || getCurrentTimeHHMM();
      const tx = buildDebtInitialTransaction(
        {
          personName: cleanPerson,
          kind: cleanKind,
          amount: cleanAmount,
          walletId: cleanWalletId,
          note: cleanNote,
        },
        { id: linkedTxId, date: txDate, time: txTime }
      );
      const nextWallets = applyTransactionToWallets(wallets, tx, 1);

      batch.set(doc(db, 'users', uid, 'transactions', linkedTxId), {
        ownerId: uid,
        type: tx.type,
        amount: tx.amount,
        categoryId: tx.categoryId,
        walletId: tx.walletId,
        date: tx.date,
        time: tx.time,
        note: tx.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const nw of nextWallets) {
        const old = wallets.find((w) => w.id === nw.id);
        if (old && old.balance !== nw.balance) {
          batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
            balance: nw.balance,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateDebt(
  uid: string,
  id: string,
  wallets: Wallet[],
  transactions: Transaction[],
  existingDebt: DebtRecord,
  updatedDebt: DebtRecord
): Promise<void> {
  const path = `users/${uid}/debts/${id}`;
  const mergedPerson = clampString(updatedDebt.personName ?? existingDebt.personName, 80, 'Pihak');
  const mergedKind = (updatedDebt.kind ?? existingDebt.kind) === 'receivable' ? 'receivable' : 'debt';
  const mergedAmount = Math.max(1, Math.round(Number(updatedDebt.amount ?? existingDebt.amount) || 0));
  const rawPaid = Number(updatedDebt.paidAmount ?? existingDebt.paidAmount ?? 0);
  const clampedPaid = Math.min(mergedAmount, Math.max(0, Math.round(rawPaid)));
  const mergedIsPaid =
    updatedDebt.isPaid !== undefined ? Boolean(updatedDebt.isPaid) : existingDebt.isPaid || clampedPaid >= mergedAmount;
  const mergedDueDate = sanitizeOptionalIsoDate(updatedDebt.dueDate);
  const mergedNote = clampString(updatedDebt.note ?? existingDebt.note ?? '', 200);

  const cleanWalletId = updatedDebt.walletId ? clampString(updatedDebt.walletId, 128) : '';
  const hasTargetWallet = Boolean(cleanWalletId && wallets.some((w) => w.id === cleanWalletId));
  const oldLinkedTx = findLinkedDebtInitialTransaction(transactions, existingDebt);
  const nextTxId = hasTargetWallet
    ? sanitizeId(
        updatedDebt.transactionId || oldLinkedTx?.id || existingDebt.transactionId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        'tx'
      )
    : '';

  const revertedWallets = oldLinkedTx ? applyTransactionToWallets(wallets, oldLinkedTx, -1) : wallets;
  const nextTx = hasTargetWallet
    ? buildDebtInitialTransaction(
        {
          personName: mergedPerson,
          kind: mergedKind,
          amount: mergedAmount,
          walletId: cleanWalletId,
          note: mergedNote,
        },
        {
          id: nextTxId,
          date: oldLinkedTx?.date || getTodayIsoDate(),
          time: oldLinkedTx?.time || getCurrentTimeHHMM(),
        }
      )
    : null;
  const nextWallets = nextTx ? applyTransactionToWallets(revertedWallets, nextTx, 1) : revertedWallets;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'debts', id), {
      personName: mergedPerson,
      kind: mergedKind,
      amount: mergedAmount,
      paidAmount: clampedPaid,
      dueDate: mergedDueDate ?? deleteField(),
      note: mergedNote,
      isPaid: mergedIsPaid,
      walletId: hasTargetWallet ? cleanWalletId : deleteField(),
      transactionId: hasTargetWallet ? nextTxId : deleteField(),
      updatedAt: serverTimestamp(),
    });

    if (nextTx) {
      if (oldLinkedTx) {
        batch.update(doc(db, 'users', uid, 'transactions', oldLinkedTx.id), {
          type: nextTx.type,
          amount: nextTx.amount,
          categoryId: nextTx.categoryId,
          walletId: nextTx.walletId,
          date: nextTx.date,
          time: nextTx.time,
          note: nextTx.note,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(doc(db, 'users', uid, 'transactions', nextTx.id), {
          ownerId: uid,
          type: nextTx.type,
          amount: nextTx.amount,
          categoryId: nextTx.categoryId,
          walletId: nextTx.walletId,
          date: nextTx.date,
          time: nextTx.time,
          note: nextTx.note,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } else if (oldLinkedTx) {
      batch.delete(doc(db, 'users', uid, 'transactions', oldLinkedTx.id));
    }

    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
          balance: nw.balance,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudAddDebtPayment(
  uid: string,
  wallets: Wallet[],
  debt: DebtRecord,
  paymentInput: {
    id?: string;
    amount: number;
    date: string;
    time?: string;
    walletId?: string;
    transactionId?: string;
    note?: string;
  }
): Promise<void> {
  const paymentId = sanitizeId(
    paymentInput.id || `dp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    'dp'
  );
  const cleanAmount = Math.max(1, Math.round(Number(paymentInput.amount) || 0));
  const cleanDate = sanitizeIsoDate(paymentInput.date, getTodayIsoDate());
  const cleanTime = sanitizeTimeHHMM(paymentInput.time) || getCurrentTimeHHMM();
  const cleanNote = clampString(paymentInput.note || '', 200);
  const cleanWalletId = paymentInput.walletId ? clampString(paymentInput.walletId, 128) : '';
  const hasLinkedWallet = Boolean(cleanWalletId && wallets.some((w) => w.id === cleanWalletId));
  const linkedTxId = hasLinkedWallet
    ? sanitizeId(
        paymentInput.transactionId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        'tx'
      )
    : '';

  const safeDebtAmount = Math.max(1, Math.round(Number(debt.amount) || 0));
  const currentHistoryPaid = Array.isArray(debt.payments) && debt.payments.length > 0
    ? debt.payments.reduce((s, p) => s + p.amount, 0)
    : Number(debt.paidAmount) || 0;
  const nextPaidAmount = Math.min(safeDebtAmount, Math.max(0, currentHistoryPaid) + cleanAmount);
  const nextIsPaid = debt.isPaid || nextPaidAmount >= safeDebtAmount;

  const path = `users/${uid}/debtPayments/${paymentId}`;
  try {
    const batch = writeBatch(db);
    const paymentPayload: Record<string, unknown> = {
      ownerId: uid,
      debtId: debt.id,
      amount: cleanAmount,
      date: cleanDate,
      time: cleanTime,
      note: cleanNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (hasLinkedWallet) {
      paymentPayload.walletId = cleanWalletId;
      paymentPayload.transactionId = linkedTxId;
    }

    batch.set(doc(db, 'users', uid, 'debtPayments', paymentId), paymentPayload);
    batch.update(doc(db, 'users', uid, 'debts', debt.id), {
      paidAmount: nextPaidAmount,
      isPaid: nextIsPaid,
      updatedAt: serverTimestamp(),
    });

    if (hasLinkedWallet) {
      const txType = debt.kind === 'debt' ? 'expense' : 'income';
      const txCategoryId = debt.kind === 'debt' ? 'cat-cicilan' : 'cat-lainnya-in';
      const prefix =
        debt.kind === 'debt'
          ? `Cicilan utang ke ${debt.personName}`
          : `Terima cicilan piutang dari ${debt.personName}`;
      const txNote = clampString(cleanNote ? `${prefix}: ${cleanNote}` : prefix, 200);

      const tx: Transaction = {
        id: linkedTxId,
        type: txType,
        amount: cleanAmount,
        categoryId: txCategoryId,
        walletId: cleanWalletId,
        date: cleanDate,
        time: cleanTime,
        note: txNote,
        createdAt: new Date().toISOString(),
      };
      const nextWallets = applyTransactionToWallets(wallets, tx, 1);

      batch.set(doc(db, 'users', uid, 'transactions', linkedTxId), {
        ownerId: uid,
        type: txType,
        amount: cleanAmount,
        categoryId: txCategoryId,
        walletId: cleanWalletId,
        date: cleanDate,
        time: cleanTime,
        note: txNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const nw of nextWallets) {
        const old = wallets.find((w) => w.id === nw.id);
        if (old && old.balance !== nw.balance) {
          batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
            balance: nw.balance,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudDeleteDebtPayment(
  uid: string,
  wallets: Wallet[],
  transactions: Transaction[],
  debt: DebtRecord,
  paymentId: string
): Promise<void> {
  const path = `users/${uid}/debtPayments/${paymentId}`;
  const targetPayment = (debt.payments || []).find((p) => p.id === paymentId);
  const remaining = (debt.payments || []).filter((p) => p.id !== paymentId);
  const safeDebtAmount = Math.max(1, Math.round(Number(debt.amount) || 0));
  const nextPaidAmount = Math.min(
    safeDebtAmount,
    remaining.reduce((s, p) => s + p.amount, 0)
  );
  const nextIsPaid = nextPaidAmount >= safeDebtAmount;
  const linkedTx = targetPayment
    ? findLinkedDebtPaymentTransaction(transactions, debt, targetPayment)
    : undefined;

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'debtPayments', paymentId));
    batch.update(doc(db, 'users', uid, 'debts', debt.id), {
      paidAmount: nextPaidAmount,
      isPaid: nextIsPaid,
      updatedAt: serverTimestamp(),
    });

    if (linkedTx) {
      batch.delete(doc(db, 'users', uid, 'transactions', linkedTx.id));
      const revertedWallets = applyTransactionToWallets(wallets, linkedTx, -1);
      for (const nw of revertedWallets) {
        const old = wallets.find((w) => w.id === nw.id);
        if (old && old.balance !== nw.balance) {
          batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
            balance: nw.balance,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudToggleDebtPaid(uid: string, debt: DebtRecord): Promise<void> {
  const path = `users/${uid}/debts/${debt.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'debts', debt.id), {
      isPaid: !debt.isPaid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteDebt(
  uid: string,
  wallets: Wallet[],
  transactions: Transaction[],
  debt: DebtRecord
): Promise<void> {
  const path = `users/${uid}/debts/${debt.id}`;
  try {
    const paySnap = await getDocs(
      query(
        collection(db, 'users', uid, 'debtPayments'),
        where('ownerId', '==', uid)
      )
    );
    const matchingPayDocs = paySnap.docs.filter((p) => p.data().debtId === debt.id);

    const linkedTxMap = new Map<string, Transaction>();
    const initialLinked = findLinkedDebtInitialTransaction(transactions, debt);
    if (initialLinked) {
      linkedTxMap.set(initialLinked.id, initialLinked);
    }
    for (const pay of debt.payments || []) {
      const payTx = findLinkedDebtPaymentTransaction(transactions, debt, pay);
      if (payTx) {
        linkedTxMap.set(payTx.id, payTx);
      }
    }

    let nextWallets = wallets;
    for (const ltx of linkedTxMap.values()) {
      nextWallets = applyTransactionToWallets(nextWallets, ltx, -1);
    }

    const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [
      (batch) => batch.delete(doc(db, 'users', uid, 'debts', debt.id)),
    ];
    for (const p of matchingPayDocs) {
      ops.push((batch) => batch.delete(p.ref));
    }
    for (const ltxId of linkedTxMap.keys()) {
      ops.push((batch) => batch.delete(doc(db, 'users', uid, 'transactions', ltxId)));
    }
    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        ops.push((batch) =>
          batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
            balance: nw.balance,
            updatedAt: serverTimestamp(),
          })
        );
      }
    }

    await commitOpsInChunks(ops);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudAddBill(
  uid: string,
  input: Omit<RecurringBill, 'id'>,
  forcedId?: string
): Promise<void> {
  const billId = sanitizeId(forcedId || `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'bill');
  const path = `users/${uid}/bills/${billId}`;
  const cleanPaidMonth = sanitizeMonthKey(input.lastPaidMonth);
  const payload: Record<string, unknown> = {
    ownerId: uid,
    name: clampString(input.name, 80, 'Tagihan'),
    amount: Math.max(1, Math.round(Number(input.amount) || 0)),
    categoryId: clampString(input.categoryId, 128, 'cat-tagihan'),
    walletId: clampString(input.walletId, 128, 'wal-default'),
    dueDay: Math.min(31, Math.max(1, Math.round(Number(input.dueDay) || 1))),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanPaidMonth) {
    payload.lastPaidMonth = cleanPaidMonth;
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'bills', billId), payload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateBill(
  uid: string,
  id: string,
  existingBill: RecurringBill,
  patch: Partial<Omit<RecurringBill, 'id'>>
): Promise<void> {
  const path = `users/${uid}/bills/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bills', id), {
      name: clampString(patch.name ?? existingBill.name, 80, 'Tagihan'),
      amount: Math.max(1, Math.round(Number(patch.amount ?? existingBill.amount) || 0)),
      categoryId: clampString(patch.categoryId ?? existingBill.categoryId, 128, 'cat-tagihan'),
      walletId: clampString(patch.walletId ?? existingBill.walletId, 128, 'wal-default'),
      dueDay: Math.min(31, Math.max(1, Math.round(Number(patch.dueDay ?? existingBill.dueDay) || 1))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudPayBill(
  uid: string,
  wallets: Wallet[],
  bill: RecurringBill,
  monthKey: string,
  txMeta?: { id?: string; date?: string; time?: string }
): Promise<void> {
  const cleanMonth = sanitizeMonthKey(monthKey) || getTodayIsoDate().slice(0, 7);
  const dayStr = String(Math.min(28, Math.max(1, bill.dueDay))).padStart(2, '0');
  const txId = sanitizeId(txMeta?.id || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'tx');
  const path = `users/${uid}/bills/${bill.id}`;
  const txDate = sanitizeIsoDate(txMeta?.date, `${cleanMonth}-${dayStr}`);
  const nowTime = sanitizeTimeHHMM(txMeta?.time) || getCurrentTimeHHMM();
  const cleanAmount = Math.max(1, Math.round(Number(bill.amount) || 0));
  const cleanCategoryId = clampString(bill.categoryId, 128, 'cat-tagihan');
  const cleanWalletId = clampString(bill.walletId, 128, 'wal-default');

  const tx: Transaction = {
    id: txId,
    type: 'expense',
    amount: cleanAmount,
    categoryId: cleanCategoryId,
    walletId: cleanWalletId,
    date: txDate,
    time: nowTime,
    note: clampString(`Bayar tagihan: ${bill.name}`, 200),
    createdAt: new Date().toISOString(),
  };
  const nextWallets = applyTransactionToWallets(wallets, tx, 1);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid, 'bills', bill.id), {
      lastPaidMonth: cleanMonth,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      type: 'expense',
      amount: cleanAmount,
      categoryId: cleanCategoryId,
      walletId: cleanWalletId,
      date: tx.date,
      time: nowTime,
      note: tx.note,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const nw of nextWallets) {
      const old = wallets.find((w) => w.id === nw.id);
      if (old && old.balance !== nw.balance) {
        batch.update(doc(db, 'users', uid, 'wallets', nw.id), {
          balance: nw.balance,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cloudDeleteBill(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/bills/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bills', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function commitOpsInChunks(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>
): Promise<void> {
  // Keep <= 10 ops per batch so subcollection rules using hasParentUser(uid)
  // never exceed Firestore's 20-lookup security rule limit per request.
  const CHUNK_SIZE = 10;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const fn of slice) {
      fn(batch);
    }
    await batch.commit();
  }
}

function safeRoundedInt(val: unknown, fallback: number, min?: number, max?: number): number {
  const num = Number(val);
  let rounded = Number.isFinite(num) ? Math.round(num) : fallback;
  if (min !== undefined && rounded < min) rounded = min;
  if (max !== undefined && rounded > max) rounded = max;
  return rounded;
}

export async function cloudResetAllData(uid: string): Promise<void> {
  const subcols = ['wallets', 'categories', 'transactions', 'budgets', 'goals', 'debts', 'debtPayments', 'bills'];
  const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const writeOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  let activePath = `users/${uid}`;

  try {
    for (const colName of subcols) {
      activePath = `users/${uid}/${colName}`;
      const snap = await getDocs(
        query(collection(db, 'users', uid, colName), where('ownerId', '==', uid))
      );
      for (const d of snap.docs) {
        deleteOps.push((batch) => batch.delete(d.ref));
      }
    }

    if (deleteOps.length > 0) {
      activePath = `users/${uid}/subcollections:delete`;
      await commitOpsInChunks(deleteOps);
    }

    for (const cat of DEFAULT_CATEGORIES) {
      writeOps.push((batch) =>
        batch.set(doc(db, 'users', uid, 'categories', cat.id), {
          ownerId: uid,
          name: clampString(cat.name, 60, 'Kategori'),
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    if (writeOps.length > 0) {
      activePath = `users/${uid}/categories:seed`;
      await commitOpsInChunks(writeOps);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, activePath);
  }
}

export async function cloudImportState(uid: string, nextState: FinanceState): Promise<void> {
  const subcols = ['wallets', 'categories', 'transactions', 'budgets', 'goals', 'debts', 'debtPayments', 'bills'];
  const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  const writeOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  let activePath = `users/${uid}`;

  try {
    for (const colName of subcols) {
      activePath = `users/${uid}/${colName}`;
      const snap = await getDocs(
        query(collection(db, 'users', uid, colName), where('ownerId', '==', uid))
      );
      for (const d of snap.docs) {
        deleteOps.push((batch) => batch.delete(d.ref));
      }
    }

    // Commit all deletes BEFORE any sets so recreating docs with matching IDs
    // (e.g. default categories) always evaluates as `create` rather than `update`.
    if (deleteOps.length > 0) {
      activePath = `users/${uid}/subcollections:delete`;
      await commitOpsInChunks(deleteOps);
    }

    const usedCatIds = new Set<string>();
    const categoriesToWrite =
      Array.isArray(nextState.categories) && nextState.categories.length > 0
        ? nextState.categories
        : DEFAULT_CATEGORIES;
    for (const c of categoriesToWrite) {
      const cid = sanitizeId(c.id || '', 'cat');
      if (usedCatIds.has(cid)) continue;
      usedCatIds.add(cid);
      writeOps.push((batch) =>
        batch.set(doc(db, 'users', uid, 'categories', cid), {
          ownerId: uid,
          name: clampString(c.name, 60, 'Kategori'),
          type: c.type === 'income' ? 'income' : 'expense',
          icon: sanitizeIcon(c.icon, 'more-horizontal'),
          color: sanitizeHexColor(c.color, '#64748B'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    const usedWalletIds = new Set<string>();
    for (const w of Array.isArray(nextState.wallets) ? nextState.wallets : []) {
      const wid = sanitizeId(w.id || '', 'wal');
      if (usedWalletIds.has(wid)) continue;
      usedWalletIds.add(wid);
      const cleanAcc = clampString(w.accountNumber || '', 40);
      const payload: Record<string, unknown> = {
        ownerId: uid,
        name: clampString(w.name, 80, 'Dompet'),
        type: ['cash', 'bank', 'ewallet', 'savings'].includes(w.type) ? w.type : 'bank',
        balance: safeRoundedInt(w.balance, 0),
        icon: sanitizeIcon(w.icon, 'wallet'),
        color: sanitizeHexColor(w.color, '#0284C7'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanAcc) payload.accountNumber = cleanAcc;
      writeOps.push((batch) => batch.set(doc(db, 'users', uid, 'wallets', wid), payload));
    }

    const usedTxIds = new Set<string>();
    for (const t of Array.isArray(nextState.transactions) ? nextState.transactions : []) {
      const tid = sanitizeId(t.id || '', 'tx');
      if (usedTxIds.has(tid)) continue;
      usedTxIds.add(tid);
      const txType = ['income', 'expense', 'transfer'].includes(t.type) ? t.type : 'expense';
      const toWid = txType === 'transfer' && t.toWalletId ? sanitizeId(t.toWalletId, 'wal') : '';
      const txTime = sanitizeTimeHHMM(t.time);
      const payload: Record<string, unknown> = {
        ownerId: uid,
        type: txType,
        amount: safeRoundedInt(t.amount, 1, 1),
        categoryId: clampString(t.categoryId, 128, txType === 'transfer' ? 'transfer' : 'cat-lainnya-out'),
        walletId: clampString(t.walletId, 128, 'wal-default'),
        date: sanitizeIsoDate(t.date, getTodayIsoDate()),
        note: clampString(t.note || '', 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (txTime) payload.time = txTime;
      if (toWid) payload.toWalletId = toWid;
      writeOps.push((batch) => batch.set(doc(db, 'users', uid, 'transactions', tid), payload));
    }

    const usedBudIds = new Set<string>();
    for (const b of Array.isArray(nextState.budgets) ? nextState.budgets : []) {
      const bid = sanitizeId(b.id || '', 'bud');
      if (usedBudIds.has(bid)) continue;
      usedBudIds.add(bid);
      writeOps.push((batch) =>
        batch.set(doc(db, 'users', uid, 'budgets', bid), {
          ownerId: uid,
          categoryId: clampString(b.categoryId, 128, 'cat-makan'),
          monthKey: sanitizeMonthKey(b.monthKey) || getTodayIsoDate().slice(0, 7),
          limit: safeRoundedInt(b.limit, 1, 1),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    const usedGoalIds = new Set<string>();
    for (const g of Array.isArray(nextState.goals) ? nextState.goals : []) {
      const gid = sanitizeId(g.id || '', 'goal');
      if (usedGoalIds.has(gid)) continue;
      usedGoalIds.add(gid);
      writeOps.push((batch) =>
        batch.set(doc(db, 'users', uid, 'goals', gid), {
          ownerId: uid,
          name: clampString(g.name, 80, 'Target Tabungan'),
          targetAmount: safeRoundedInt(g.targetAmount, 1, 1),
          currentAmount: safeRoundedInt(g.currentAmount, 0, 0),
          deadline: sanitizeIsoDate(g.deadline, getTodayIsoDate()),
          color: sanitizeHexColor(g.color, '#059669'),
          icon: sanitizeIcon(g.icon, 'piggy-bank'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    const usedDebtIds = new Set<string>();
    const usedPaymentIds = new Set<string>();
    for (const d of Array.isArray(nextState.debts) ? nextState.debts : []) {
      const did = sanitizeId(d.id || '', 'debt');
      if (usedDebtIds.has(did)) continue;
      usedDebtIds.add(did);
      const totalAmt = safeRoundedInt(d.amount, 1, 1);
      const rawPayments = Array.isArray(d.payments) ? d.payments : [];
      const paymentsSum = rawPayments.reduce((s, p) => s + safeRoundedInt(p.amount, 1, 1), 0);
      const paidAmt = Math.min(totalAmt, paymentsSum > 0 ? paymentsSum : safeRoundedInt(d.paidAmount, 0, 0));

      const dWalletId = d.walletId ? clampString(d.walletId, 128) : '';
      const dTxId = d.transactionId ? clampString(d.transactionId, 128) : '';
      const dDueDate = sanitizeOptionalIsoDate(d.dueDate);
      const debtDocPayload: Record<string, unknown> = {
        ownerId: uid,
        personName: clampString(d.personName, 80, 'Pihak'),
        kind: d.kind === 'receivable' ? 'receivable' : 'debt',
        amount: totalAmt,
        paidAmount: paidAmt,
        note: clampString(d.note || '', 200),
        isPaid: Boolean(d.isPaid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (dDueDate) debtDocPayload.dueDate = dDueDate;
      if (dWalletId) debtDocPayload.walletId = dWalletId;
      if (dTxId) debtDocPayload.transactionId = dTxId;

      writeOps.push((batch) => batch.set(doc(db, 'users', uid, 'debts', did), debtDocPayload));

      for (const p of rawPayments) {
        const pid = sanitizeId(p.id || '', 'dp');
        if (usedPaymentIds.has(pid)) continue;
        usedPaymentIds.add(pid);
        const payWallet = p.walletId ? clampString(p.walletId, 128) : '';
        const payTime = sanitizeTimeHHMM(p.time);
        const payTxId = p.transactionId ? clampString(p.transactionId, 128) : '';
        const pPayload: Record<string, unknown> = {
          ownerId: uid,
          debtId: did,
          amount: safeRoundedInt(p.amount, 1, 1),
          date: sanitizeIsoDate(p.date, getTodayIsoDate()),
          note: clampString(p.note || '', 200),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (payTime) pPayload.time = payTime;
        if (payWallet) pPayload.walletId = payWallet;
        if (payTxId) pPayload.transactionId = payTxId;
        writeOps.push((batch) => batch.set(doc(db, 'users', uid, 'debtPayments', pid), pPayload));
      }
    }

    const usedBillIds = new Set<string>();
    for (const bill of Array.isArray(nextState.bills) ? nextState.bills : []) {
      const billId = sanitizeId(bill.id || '', 'bill');
      if (usedBillIds.has(billId)) continue;
      usedBillIds.add(billId);
      const paidM = sanitizeMonthKey(bill.lastPaidMonth);
      const payload: Record<string, unknown> = {
        ownerId: uid,
        name: clampString(bill.name, 80, 'Tagihan'),
        amount: safeRoundedInt(bill.amount, 1, 1),
        categoryId: clampString(bill.categoryId, 128, 'cat-tagihan'),
        walletId: clampString(bill.walletId, 128, 'wal-default'),
        dueDay: safeRoundedInt(bill.dueDay, 1, 1, 31),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (paidM) payload.lastPaidMonth = paidM;
      writeOps.push((batch) => batch.set(doc(db, 'users', uid, 'bills', billId), payload));
    }

    if (writeOps.length > 0) {
      activePath = `users/${uid}/subcollections:create`;
      await commitOpsInChunks(writeOps);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, activePath);
  }
}

export async function deleteOwnCloudAccount(uid: string): Promise<void> {
  const subcols = ['wallets', 'categories', 'transactions', 'budgets', 'goals', 'debts', 'debtPayments', 'bills'];
  const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  let activePath = `users/${uid}`;

  try {
    for (const colName of subcols) {
      activePath = `users/${uid}/${colName}`;
      const snap = await getDocs(
        query(collection(db, 'users', uid, colName), where('ownerId', '==', uid))
      );
      for (const d of snap.docs) {
        deleteOps.push((batch) => batch.delete(d.ref));
      }
    }

    if (deleteOps.length > 0) {
      activePath = `users/${uid}/subcollections:delete`;
      await commitOpsInChunks(deleteOps);
    }

    activePath = `users/${uid}/private/info`;
    await deleteDoc(doc(db, 'users', uid, 'private', 'info')).catch(() => {
      // ignore if private/info already absent
    });

    activePath = `users/${uid}`;
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, activePath);
  }
}

export async function adminListAllUsers(): Promise<AdminManagedAccount[]> {
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    const accounts = await Promise.all(
      usersSnap.docs.map(async (uDoc) => {
        const data = uDoc.data() as CloudUserProfileDoc;
        const targetUid = uDoc.id;

        const [privSnap, walletsSnap, txSnap, debtsSnap] = await Promise.all([
          getDoc(doc(db, 'users', targetUid, 'private', 'info')).catch(() => null),
          getDocs(collection(db, 'users', targetUid, 'wallets')).catch(() => null),
          getDocs(collection(db, 'users', targetUid, 'transactions')).catch(() => null),
          getDocs(collection(db, 'users', targetUid, 'debts')).catch(() => null),
        ]);

        const privData = privSnap && privSnap.exists() ? (privSnap.data() as { email?: string }) : null;
        let totalBalance = 0;
        if (walletsSnap) {
          for (const w of walletsSnap.docs) {
            totalBalance += Number(w.data().balance) || 0;
          }
        }

        return {
          uid: targetUid,
          name: clampString(data.name, 80, 'Pengguna'),
          email: clampString(privData?.email || '', 254, '(Email belum tercatat)'),
          avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
          disabled: Boolean(data.disabled),
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
          walletCount: walletsSnap ? walletsSnap.size : 0,
          transactionCount: txSnap ? txSnap.size : 0,
          debtCount: debtsSnap ? debtsSnap.size : 0,
          totalBalance,
        };
      })
    );

    return accounts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminSetUserDisabled(targetUid: string, disabled: boolean): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      disabled: Boolean(disabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteUserCloudData(targetUid: string): Promise<void> {
  const subcols = ['wallets', 'categories', 'transactions', 'budgets', 'goals', 'debts', 'debtPayments', 'bills'];
  const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  let activePath = `users/${targetUid}`;

  try {
    for (const colName of subcols) {
      activePath = `users/${targetUid}/${colName}`;
      const snap = await getDocs(collection(db, 'users', targetUid, colName));
      for (const d of snap.docs) {
        deleteOps.push((batch) => batch.delete(d.ref));
      }
    }

    if (deleteOps.length > 0) {
      activePath = `users/${targetUid}/subcollections:delete`;
      await commitOpsInChunks(deleteOps);
    }

    activePath = `users/${targetUid}/private/info`;
    await deleteDoc(doc(db, 'users', targetUid, 'private', 'info')).catch(() => {
      // ignore if missing
    });

    activePath = `users/${targetUid}`;
    await deleteDoc(doc(db, 'users', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, activePath);
  }
}
