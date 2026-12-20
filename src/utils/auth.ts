import { createEmptyState } from '../data/seed';
import { FinanceState } from '../types/finance';

export interface AuthUser {
  id: string;
  name: string;
  identifier: string;
  createdAt: string;
  avatarUrl?: string;
  authMode?: 'firebase' | 'guest';
  disabled?: boolean;
}

export const ADMIN_EMAIL = 'samidi5112@gmail.com';
export const GUEST_USER_ID = 'guest-local';
const GUEST_SESSION_KEY = 'catatan_guest_session_v1';
const GUEST_DATA_KEY_PREFIX = 'catatan_guest_data_';
const GUEST_PRIVACY_KEY_PREFIX = 'catatan_guest_hide_';

export function isAdminUser(user?: Pick<AuthUser, 'identifier' | 'authMode'> | null): boolean {
  if (user?.authMode === 'guest') return false;
  return (user?.identifier || '').trim().toLowerCase() === ADMIN_EMAIL;
}

export function isGuestUser(user?: Pick<AuthUser, 'authMode' | 'id'> | null): boolean {
  return user?.authMode === 'guest' || user?.id === GUEST_USER_ID;
}

export function getStoredGuestUser(
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): AuthUser | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUEST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed || parsed.id !== GUEST_USER_ID) return null;
    return {
      id: GUEST_USER_ID,
      name: typeof parsed.name === 'string' && parsed.name.trim().length >= 2 ? parsed.name.trim() : 'Tamu Catatan',
      identifier: 'guest@local',
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      ...(typeof parsed.avatarUrl === 'string' && isValidAvatarDisplayUrl(parsed.avatarUrl)
        ? { avatarUrl: parsed.avatarUrl }
        : {}),
      authMode: 'guest',
    };
  } catch {
    return null;
  }
}

export function saveGuestUser(
  user: AuthUser,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): AuthUser {
  const normalized: AuthUser = {
    id: GUEST_USER_ID,
    name: user.name.trim().length >= 2 ? user.name.trim().slice(0, 80) : 'Tamu Catatan',
    identifier: 'guest@local',
    createdAt: user.createdAt || new Date().toISOString(),
    ...(user.avatarUrl && isValidAvatarDisplayUrl(user.avatarUrl) ? { avatarUrl: user.avatarUrl } : {}),
    authMode: 'guest',
  };
  if (storage) {
    try {
      storage.setItem(GUEST_SESSION_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export function createGuestUser(
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): AuthUser {
  const existingProfileRaw = storage?.getItem(`${GUEST_DATA_KEY_PREFIX}profile`);
  let baseName = 'Tamu Catatan';
  let createdAt = new Date().toISOString();
  let avatarUrl: string | undefined;
  if (existingProfileRaw) {
    try {
      const parsed = JSON.parse(existingProfileRaw) as Partial<AuthUser>;
      if (typeof parsed.name === 'string' && parsed.name.trim().length >= 2) {
        baseName = parsed.name.trim();
      }
      if (typeof parsed.createdAt === 'string' && parsed.createdAt) {
        createdAt = parsed.createdAt;
      }
      if (typeof parsed.avatarUrl === 'string' && isValidAvatarDisplayUrl(parsed.avatarUrl)) {
        avatarUrl = parsed.avatarUrl;
      }
    } catch {
      // ignore
    }
  }
  return saveGuestUser(
    {
      id: GUEST_USER_ID,
      name: baseName,
      identifier: 'guest@local',
      createdAt,
      ...(avatarUrl ? { avatarUrl } : {}),
      authMode: 'guest',
    },
    storage
  );
}

export function persistGuestProfileMetadata(
  user: AuthUser,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): void {
  saveGuestUser(user, storage);
  if (storage) {
    try {
      storage.setItem(
        `${GUEST_DATA_KEY_PREFIX}profile`,
        JSON.stringify({
          name: user.name,
          createdAt: user.createdAt,
          ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
        })
      );
    } catch {
      // ignore
    }
  }
}

export function clearGuestSession(
  storage: Pick<Storage, 'removeItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): void {
  if (!storage) return;
  try {
    storage.removeItem(GUEST_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function loadGuestFinanceState(
  uid = GUEST_USER_ID,
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): FinanceState {
  const base = createEmptyState();
  if (!storage) return base;
  try {
    const raw = storage.getItem(`${GUEST_DATA_KEY_PREFIX}${uid}`);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    return {
      wallets: Array.isArray(parsed.wallets) ? parsed.wallets : [],
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : base.categories,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      bills: Array.isArray(parsed.bills) ? parsed.bills : [],
    };
  } catch {
    return base;
  }
}

export function saveGuestFinanceState(
  uid = GUEST_USER_ID,
  state: FinanceState,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): void {
  if (!storage) return;
  try {
    storage.setItem(`${GUEST_DATA_KEY_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadGuestHideBalances(
  uid = GUEST_USER_ID,
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(`${GUEST_PRIVACY_KEY_PREFIX}${uid}`) === 'true';
  } catch {
    return false;
  }
}

export function saveGuestHideBalances(
  uid = GUEST_USER_ID,
  hide: boolean,
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): void {
  if (!storage) return;
  try {
    storage.setItem(`${GUEST_PRIVACY_KEY_PREFIX}${uid}`, hide ? 'true' : 'false');
  } catch {
    // ignore
  }
}

const USERS_STORAGE_KEY = 'landeanfinance_users_v1';

export function clearLocalUserArtifacts(
  uid: string,
  identifier?: string,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined
): void {
  if (!storage) return;
  try {
    storage.removeItem(`anggafinance_hide_acc_${uid}`);
    storage.removeItem(`landeanfinance_data_${uid}`);
    const rawUsers = storage.getItem(USERS_STORAGE_KEY);
    if (!rawUsers) return;
    const parsed = JSON.parse(rawUsers);
    if (!Array.isArray(parsed)) return;
    const normalizedEmail = identifier?.trim().toLowerCase();
    const kept = parsed.filter((u) => {
      if (!u || typeof u !== 'object') return false;
      const uId = typeof u.id === 'string' ? u.id : '';
      const uIdent = typeof u.identifier === 'string' ? u.identifier.trim().toLowerCase() : '';
      if (uId === uid || (normalizedEmail && uIdent === normalizedEmail)) {
        if (uId) storage.removeItem(`landeanfinance_data_${uId}`);
        return false;
      }
      return true;
    });
    storage.setItem(USERS_STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // ignore storage restrictions
  }
}

export function isValidAvatarDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length > 400_000) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function isValidAvatarDisplayUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length > 400_000) return false;
  if (isValidAvatarDataUrl(value)) return true;
  return /^https:\/\/[^\s]+$/.test(value);
}

export interface LocalFinanceBackupSummary {
  userId: string;
  name: string;
  identifier: string;
  walletCount: number;
  transactionCount: number;
  rawJson: string;
}

export function listLocalFinanceBackups(
  storage: Pick<Storage, 'getItem'> = window.localStorage,
  matchIdentifier?: string
): LocalFinanceBackupSummary[] {
  const results: LocalFinanceBackupSummary[] = [];
  try {
    // Include Guest Mode local data so users upgrading to Google Sign-In can migrate it easily
    const guestRaw = storage.getItem(`${GUEST_DATA_KEY_PREFIX}${GUEST_USER_ID}`);
    if (guestRaw) {
      const parsedGuest = JSON.parse(guestRaw) as Partial<FinanceState>;
      const wCount = Array.isArray(parsedGuest.wallets) ? parsedGuest.wallets.length : 0;
      const txCount = Array.isArray(parsedGuest.transactions) ? parsedGuest.transactions.length : 0;
      const extraCount =
        (Array.isArray(parsedGuest.budgets) ? parsedGuest.budgets.length : 0) +
        (Array.isArray(parsedGuest.goals) ? parsedGuest.goals.length : 0) +
        (Array.isArray(parsedGuest.debts) ? parsedGuest.debts.length : 0) +
        (Array.isArray(parsedGuest.bills) ? parsedGuest.bills.length : 0);
      if (wCount + txCount + extraCount > 0) {
        results.push({
          userId: GUEST_USER_ID,
          name: 'Mode Tamu (Browser Ini)',
          identifier: 'guest@local',
          walletCount: wCount,
          transactionCount: txCount,
          rawJson: guestRaw,
        });
      }
    }

    const rawUsers = storage.getItem(USERS_STORAGE_KEY);
    if (!rawUsers) return results;
    const parsedUsers = JSON.parse(rawUsers);
    if (!Array.isArray(parsedUsers)) return results;

    const normalizedMatch = matchIdentifier?.trim().toLowerCase();
    for (const u of parsedUsers) {
      if (typeof u?.id !== 'string' || typeof u?.name !== 'string' || typeof u?.identifier !== 'string') {
        continue;
      }
      if (normalizedMatch && u.identifier.trim().toLowerCase() !== normalizedMatch) {
        continue;
      }
      const raw = storage.getItem(`landeanfinance_data_${u.id}`);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        wallets?: unknown[];
        transactions?: unknown[];
        budgets?: unknown[];
        goals?: unknown[];
        debts?: unknown[];
        bills?: unknown[];
      };
      const wCount = Array.isArray(parsed.wallets) ? parsed.wallets.length : 0;
      const txCount = Array.isArray(parsed.transactions) ? parsed.transactions.length : 0;
      const extraCount =
        (Array.isArray(parsed.budgets) ? parsed.budgets.length : 0) +
        (Array.isArray(parsed.goals) ? parsed.goals.length : 0) +
        (Array.isArray(parsed.debts) ? parsed.debts.length : 0) +
        (Array.isArray(parsed.bills) ? parsed.bills.length : 0);
      if (wCount + txCount + extraCount === 0) continue;
      results.push({
        userId: u.id,
        name: u.name,
        identifier: u.identifier,
        walletCount: wCount,
        transactionCount: txCount,
        rawJson: raw,
      });
    }
    return results;
  } catch {
    return results;
  }
}
