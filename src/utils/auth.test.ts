import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearGuestSession,
  clearLocalUserArtifacts,
  createGuestUser,
  getStoredGuestUser,
  GUEST_USER_ID,
  isAdminUser,
  isGuestUser,
  isValidAvatarDataUrl,
  isValidAvatarDisplayUrl,
  listLocalFinanceBackups,
  loadGuestFinanceState,
  saveGuestFinanceState,
} from './auth';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
  };
}

test('avatar validation accepts valid base64 data URLs and HTTPS URLs and rejects unsafe schemes', () => {
  const validPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  assert.equal(isValidAvatarDataUrl(validPng), true);
  assert.equal(isValidAvatarDisplayUrl(validPng), true);
  assert.equal(isValidAvatarDisplayUrl('https://lh3.googleusercontent.com/a/avatar'), true);

  assert.equal(isValidAvatarDataUrl('javascript:alert(1)'), false);
  assert.equal(isValidAvatarDisplayUrl('http://insecure.example.com/a.png'), false);
  assert.equal(isValidAvatarDisplayUrl('data:text/html;base64,PGh0bWw+'), false);
});

test('listLocalFinanceBackups extracts non-empty legacy browser backups safely', () => {
  const storage = createMemoryStorage({
    landeanfinance_users_v1: JSON.stringify([
      { id: 'usr-1', name: 'Angga', identifier: 'angga' },
      { id: 'usr-empty', name: 'Kosong', identifier: 'kosong' },
    ]),
    landeanfinance_data_usr_skip: '{}',
    'landeanfinance_data_usr-1': JSON.stringify({
      wallets: [{ id: 'w1', name: 'BCA', balance: 500000 }],
      transactions: [{ id: 'tx1', type: 'income', amount: 500000 }],
    }),
    'landeanfinance_data_usr-empty': JSON.stringify({
      wallets: [],
      transactions: [],
    }),
  });

  const backups = listLocalFinanceBackups(storage);
  assert.equal(backups.length, 1);
  assert.equal(backups[0].userId, 'usr-1');
  assert.equal(backups[0].walletCount, 1);
  assert.equal(backups[0].transactionCount, 1);

  const isolated = listLocalFinanceBackups(storage, 'other@example.com');
  assert.equal(isolated.length, 0);

  const matched = listLocalFinanceBackups(storage, 'ANGGA');
  assert.equal(matched.length, 1);
});

test('isAdminUser grants access exclusively to samidi5112@gmail.com and clearLocalUserArtifacts cleans up data', () => {
  assert.equal(isAdminUser({ identifier: 'samidi5112@gmail.com' }), true);
  assert.equal(isAdminUser({ identifier: '  SAMIDI5112@gmail.com ' }), true);
  assert.equal(isAdminUser({ identifier: 'other@gmail.com' }), false);
  assert.equal(isAdminUser(null), false);

  const backing = new Map<string, string>([
    ['anggafinance_hide_acc_uid-1', 'true'],
    ['landeanfinance_data_uid-1', '{"wallets":[]}'],
    [
      'landeanfinance_users_v1',
      JSON.stringify([
        { id: 'uid-1', identifier: 'user1@gmail.com' },
        { id: 'uid-2', identifier: 'user2@gmail.com' },
      ]),
    ],
  ]);
  const storage = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem: (k: string, v: string) => {
      backing.set(k, v);
    },
    removeItem: (k: string) => {
      backing.delete(k);
    },
  };

  clearLocalUserArtifacts('uid-1', 'user1@gmail.com', storage);
  assert.equal(backing.get('anggafinance_hide_acc_uid-1'), undefined);
  assert.equal(backing.get('landeanfinance_data_uid-1'), undefined);
  const remainingUsers = JSON.parse(backing.get('landeanfinance_users_v1') || '[]');
  assert.equal(remainingUsers.length, 1);
  assert.equal(remainingUsers[0].id, 'uid-2');
});

test('Guest Mode creates, restores, persists local state, and never grants admin access', () => {
  const backing = new Map<string, string>();
  const storage = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem: (k: string, v: string) => {
      backing.set(k, v);
    },
    removeItem: (k: string) => {
      backing.delete(k);
    },
  };

  const guest = createGuestUser(storage);
  assert.equal(guest.id, GUEST_USER_ID);
  assert.equal(guest.authMode, 'guest');
  assert.equal(isGuestUser(guest), true);
  assert.equal(isAdminUser(guest), false);
  assert.equal(getStoredGuestUser(storage)?.id, GUEST_USER_ID);

  const initialState = loadGuestFinanceState(GUEST_USER_ID, storage);
  assert.equal(initialState.wallets.length, 0);
  assert.ok(initialState.categories.length > 0);

  saveGuestFinanceState(
    GUEST_USER_ID,
    {
      ...initialState,
      wallets: [{ id: 'w1', name: 'Dompet Tamu', type: 'cash', balance: 150000, icon: 'wallet', color: '#059669' }],
      debts: [{ id: 'd1', personName: 'Rina', kind: 'debt', amount: 50000, note: '', isPaid: false }],
    },
    storage
  );

  const reloaded = loadGuestFinanceState(GUEST_USER_ID, storage);
  assert.equal(reloaded.wallets[0].name, 'Dompet Tamu');
  assert.equal(reloaded.debts[0].dueDate, undefined);

  const backups = listLocalFinanceBackups(storage);
  assert.equal(backups.some((b) => b.userId === GUEST_USER_ID), true);

  clearGuestSession(storage);
  assert.equal(getStoredGuestUser(storage), null);
});
