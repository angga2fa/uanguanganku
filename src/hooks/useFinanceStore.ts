import { useCallback, useEffect, useRef, useState } from 'react';
import { createEmptyState } from '../data/seed';
import { auth } from '../firebase';
import {
  cloudAddBill,
  cloudAddCategory,
  cloudAddDebt,
  cloudAddDebtPayment,
  cloudAddGoal,
  cloudAddTransaction,
  cloudAddWallet,
  cloudDeleteBill,
  cloudDeleteBudget,
  cloudDeleteCategory,
  cloudDeleteDebt,
  cloudDeleteDebtPayment,
  cloudDeleteGoal,
  cloudDeleteTransaction,
  cloudDeleteWallet,
  cloudDepositToGoal,
  cloudImportState,
  cloudPayBill,
  cloudResetAllData,
  cloudToggleDebtPaid,
  cloudUpdateBill,
  cloudUpdateCategory,
  cloudUpdateDebt,
  cloudUpdateGoal,
  cloudUpdateTransaction,
  cloudUpdateWallet,
  cloudUpsertBudget,
  subscribeCloudFinanceState,
  updateCloudPrivacy,
} from '../services/firestoreFinance';
import {
  Budget,
  Category,
  DebtPayment,
  DebtRecord,
  FinanceState,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/finance';
import {
  applyTransactionToWallets,
  buildDebtInitialTransaction,
  findLinkedDebtInitialTransaction,
  findLinkedDebtPaymentTransaction,
  getCurrentTimeHHMM,
  getTodayIsoDate,
  sanitizeTimeHHMM,
} from '../utils/finance';
import {
  loadGuestFinanceState,
  loadGuestHideBalances,
  saveGuestFinanceState,
  saveGuestHideBalances,
} from '../utils/auth';

export type CloudSyncStatus = 'idle' | 'syncing' | 'error';

function formatCloudWriteError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      const msg = parsed.error.toLowerCase();
      if (msg.includes('quota exceeded')) {
        return 'Kuota harian database tercapai. Perubahan disimpan sementara di layar.';
      }
      if (msg.includes('missing or insufficient permissions')) {
        return 'Ditolak oleh Firestore Rules di Firebase Console. Salin isi firestore.rules ke project catatan-angga → Firestore Database → Rules → Publish.';
      }
      if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
        return 'Koneksi terputus saat menyinkronkan ke Cloud. Klik Coba Lagi saat online.';
      }
      return parsed.error;
    }
  } catch {
    // Plain string fallback
  }
  const lower = raw.toLowerCase();
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Koneksi ke Cloud terputus. Klik Coba Lagi untuk menyinkronkan ulang.';
  }
  return raw || 'Gagal menyinkronkan perubahan ke Cloud.';
}

export function useFinanceStore(
  userId: string,
  cloudHideBalances?: boolean,
  authMode: 'firebase' | 'guest' = 'firebase'
) {
  const isGuest = authMode === 'guest';
  const [state, setState] = useState<FinanceState>(() =>
    isGuest ? loadGuestFinanceState(userId) : createEmptyState()
  );
  const [hideBalances, setHideBalances] = useState<boolean>(() =>
    isGuest ? loadGuestHideBalances(userId) : Boolean(cloudHideBalances)
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !isGuest);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');
  const [syncErrorMessage, setSyncErrorMessage] = useState<string | null>(null);
  const [pendingRetryCount, setPendingRetryCount] = useState<number>(0);

  const stateRef = useRef<FinanceState>(state);
  stateRef.current = state;
  const loadedGuestUidRef = useRef<string | null>(isGuest ? userId : null);

  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const failedTasksRef = useRef<Array<() => Promise<unknown>>>([]);
  const activeCountRef = useRef(0);
  const sessionEpochRef = useRef(0);

  const enqueueCloud = useCallback(
    (task: () => Promise<unknown>) => {
      if (isGuest) return;
      const taskEpoch = sessionEpochRef.current;
      const taskUid = userId;
      activeCountRef.current += 1;
      setSyncStatus('syncing');

      writeQueueRef.current = writeQueueRef.current
        .then(async () => {
          if (sessionEpochRef.current !== taskEpoch) return;
          if (auth.currentUser?.uid !== taskUid) return;
          try {
            await task();
            if (sessionEpochRef.current !== taskEpoch) return;
            if (failedTasksRef.current.length === 0) {
              setSyncErrorMessage(null);
            }
          } catch (err) {
            if (sessionEpochRef.current !== taskEpoch) return;
            if (auth.currentUser?.uid !== taskUid) return;
            failedTasksRef.current.push(task);
            setPendingRetryCount(failedTasksRef.current.length);
            setSyncErrorMessage(formatCloudWriteError(err));
            setSyncStatus('error');
          }
        })
        .finally(() => {
          if (sessionEpochRef.current !== taskEpoch) return;
          activeCountRef.current = Math.max(0, activeCountRef.current - 1);
          if (activeCountRef.current === 0 && failedTasksRef.current.length === 0) {
            setSyncStatus('idle');
          } else if (failedTasksRef.current.length > 0) {
            setSyncStatus('error');
          }
        });
    },
    [userId, isGuest]
  );

  const retryCloudSync = useCallback(async (): Promise<boolean> => {
    const tasks = [...failedTasksRef.current];
    if (tasks.length === 0) {
      setSyncErrorMessage(null);
      setSyncStatus('idle');
      return true;
    }
    const taskEpoch = sessionEpochRef.current;
    const taskUid = userId;
    failedTasksRef.current = [];
    setPendingRetryCount(0);
    setSyncStatus('syncing');
    setSyncErrorMessage(null);

    let allOk = true;
    for (let i = 0; i < tasks.length; i++) {
      if (sessionEpochRef.current !== taskEpoch || auth.currentUser?.uid !== taskUid) {
        return false;
      }
      try {
        await tasks[i]();
      } catch (err) {
        allOk = false;
        failedTasksRef.current.push(...tasks.slice(i));
        setPendingRetryCount(failedTasksRef.current.length);
        setSyncErrorMessage(formatCloudWriteError(err));
        setSyncStatus('error');
        break;
      }
    }
    if (allOk && sessionEpochRef.current === taskEpoch) {
      setSyncStatus('idle');
      setSyncErrorMessage(null);
    }
    return allOk;
  }, [userId]);

  const clearSyncError = useCallback(() => {
    setSyncErrorMessage(null);
    if (failedTasksRef.current.length === 0) {
      setSyncStatus('idle');
    }
  }, []);

  useEffect(() => {
    const currentEpoch = ++sessionEpochRef.current;
    writeQueueRef.current = Promise.resolve();
    failedTasksRef.current = [];
    activeCountRef.current = 0;
    setPendingRetryCount(0);
    setSyncErrorMessage(null);
    setSyncStatus('idle');

    if (isGuest) {
      const guestState = loadGuestFinanceState(userId);
      stateRef.current = guestState;
      loadedGuestUidRef.current = userId;
      setState(guestState);
      setHideBalances(loadGuestHideBalances(userId));
      setIsLoading(false);
      return () => {
        sessionEpochRef.current++;
        loadedGuestUidRef.current = null;
      };
    }

    loadedGuestUidRef.current = null;
    const clean = createEmptyState();
    stateRef.current = clean;
    setState(clean);
    setIsLoading(true);

    const safetyTimer = window.setTimeout(() => {
      if (sessionEpochRef.current === currentEpoch) {
        setIsLoading(false);
      }
    }, 2400);

    const unsub = subscribeCloudFinanceState(userId, (patch) => {
      if (sessionEpochRef.current !== currentEpoch) return;
      if (auth.currentUser?.uid !== userId) return;
      setState((prev) => ({
        ...prev,
        ...patch,
      }));
      setIsLoading(false);
    });
    return () => {
      window.clearTimeout(safetyTimer);
      sessionEpochRef.current++;
      unsub();
    };
  }, [userId, isGuest]);

  useEffect(() => {
    if (isGuest && loadedGuestUidRef.current === userId) {
      saveGuestFinanceState(userId, state);
    }
  }, [state, userId, isGuest]);

  useEffect(() => {
    if (!isGuest) {
      setHideBalances(Boolean(cloudHideBalances));
    }
  }, [cloudHideBalances, isGuest]);

  const togglePrivacy = useCallback(() => {
    setHideBalances((prev) => {
      const next = !prev;
      if (isGuest) {
        saveGuestHideBalances(userId, next);
      } else {
        enqueueCloud(() => updateCloudPrivacy(userId, next));
      }
      return next;
    });
  }, [userId, isGuest, enqueueCloud]);

  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>) => {
      const resolvedTime = sanitizeTimeHHMM(input.time) || getCurrentTimeHHMM();
      const normalizedInput = {
        ...input,
        time: resolvedTime,
      };
      const newTx: Transaction = {
        ...normalizedInput,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      const walletsSnapshot = stateRef.current.wallets;
      const nextState: FinanceState = {
        ...stateRef.current,
        wallets: applyTransactionToWallets(walletsSnapshot, newTx, 1),
        transactions: [newTx, ...stateRef.current.transactions],
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudAddTransaction(userId, walletsSnapshot, normalizedInput, newTx.id));
      return newTx;
    },
    [userId, enqueueCloud]
  );

  const updateTransaction = useCallback(
    (id: string, input: Omit<Transaction, 'id' | 'createdAt'>) => {
      const prev = stateRef.current;
      const existing = prev.transactions.find((t) => t.id === id);
      if (!existing) return;

      const walletsSnapshot = prev.wallets;
      const revertedWallets = applyTransactionToWallets(walletsSnapshot, existing, -1);
      const resolvedTime = sanitizeTimeHHMM(input.time) ?? existing.time;
      const normalizedInput = {
        ...input,
        ...(resolvedTime ? { time: resolvedTime } : {}),
      };
      const updatedTx: Transaction = {
        ...existing,
        ...normalizedInput,
      };
      const nextWallets = applyTransactionToWallets(revertedWallets, updatedTx, 1);
      const nextState: FinanceState = {
        ...prev,
        wallets: nextWallets,
        transactions: prev.transactions.map((t) => (t.id === id ? updatedTx : t)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudUpdateTransaction(userId, walletsSnapshot, existing, normalizedInput));
    },
    [userId, enqueueCloud]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const existing = prev.transactions.find((t) => t.id === id);
      if (!existing) return;

      const walletsSnapshot = prev.wallets;
      const nextState: FinanceState = {
        ...prev,
        wallets: applyTransactionToWallets(walletsSnapshot, existing, -1),
        transactions: prev.transactions.filter((t) => t.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteTransaction(userId, walletsSnapshot, existing));
    },
    [userId, enqueueCloud]
  );

  const addWallet = useCallback(
    (input: Omit<Wallet, 'id'>): Wallet => {
      const newWallet: Wallet = {
        ...input,
        id: `wal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      const nextState: FinanceState = {
        ...stateRef.current,
        wallets: [...stateRef.current.wallets, newWallet],
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudAddWallet(userId, input, newWallet.id));
      return newWallet;
    },
    [userId, enqueueCloud]
  );

  const updateWallet = useCallback(
    (id: string, patch: Partial<Omit<Wallet, 'id'>>) => {
      const prev = stateRef.current;
      const existing = prev.wallets.find((w) => w.id === id);
      if (!existing) return;
      const nextState: FinanceState = {
        ...prev,
        wallets: prev.wallets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudUpdateWallet(userId, id, existing, patch));
    },
    [userId, enqueueCloud]
  );

  const deleteWallet = useCallback(
    (id: string) => {
      const nextState: FinanceState = {
        ...stateRef.current,
        wallets: stateRef.current.wallets.filter((w) => w.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteWallet(userId, id));
    },
    [userId, enqueueCloud]
  );

  const addCategory = useCallback(
    (input: Omit<Category, 'id'>): Category => {
      const newCat: Category = {
        ...input,
        id: `cat-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      const nextState: FinanceState = {
        ...stateRef.current,
        categories: [...stateRef.current.categories, newCat],
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudAddCategory(userId, input, newCat.id));
      return newCat;
    },
    [userId, enqueueCloud]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Omit<Category, 'id'>>) => {
      const prev = stateRef.current;
      const existing = prev.categories.find((c) => c.id === id);
      if (!existing) return;
      const nextState: FinanceState = {
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudUpdateCategory(userId, id, existing, patch));
    },
    [userId, enqueueCloud]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const target = prev.categories.find((c) => c.id === id);
      if (!target) return;
      const sameTypeCount = prev.categories.filter((c) => c.type === target.type).length;
      if (sameTypeCount <= 1) return;

      const nextState: FinanceState = {
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteCategory(userId, id));
    },
    [userId, enqueueCloud]
  );

  const upsertBudget = useCallback(
    (categoryId: string, monthKey: string, limit: number) => {
      const prev = stateRef.current;
      const existing = prev.budgets.find(
        (b) => b.categoryId === categoryId && b.monthKey === monthKey
      );
      let createdBudgetId: string | undefined;
      if (existing) {
        const nextState: FinanceState = {
          ...prev,
          budgets: prev.budgets.map((b) => (b.id === existing.id ? { ...b, limit } : b)),
        };
        stateRef.current = nextState;
        setState(nextState);
      } else {
        const newBudget: Budget = {
          id: `bud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          categoryId,
          monthKey,
          limit,
        };
        createdBudgetId = newBudget.id;
        const nextState: FinanceState = {
          ...prev,
          budgets: [...prev.budgets, newBudget],
        };
        stateRef.current = nextState;
        setState(nextState);
      }

      enqueueCloud(() =>
        cloudUpsertBudget(userId, existing, categoryId, monthKey, limit, createdBudgetId)
      );
    },
    [userId, enqueueCloud]
  );

  const deleteBudget = useCallback(
    (id: string) => {
      const nextState: FinanceState = {
        ...stateRef.current,
        budgets: stateRef.current.budgets.filter((b) => b.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteBudget(userId, id));
    },
    [userId, enqueueCloud]
  );

  const addGoal = useCallback(
    (input: Omit<SavingsGoal, 'id'>) => {
      const goal: SavingsGoal = {
        ...input,
        id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      const nextState: FinanceState = {
        ...stateRef.current,
        goals: [...stateRef.current.goals, goal],
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudAddGoal(userId, input, goal.id));
    },
    [userId, enqueueCloud]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Omit<SavingsGoal, 'id'>>) => {
      const prev = stateRef.current;
      const existing = prev.goals.find((g) => g.id === id);
      if (!existing) return;

      const nextState: FinanceState = {
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudUpdateGoal(userId, id, existing, patch));
    },
    [userId, enqueueCloud]
  );

  const depositToGoal = useCallback(
    (goalId: string, amount: number, walletId: string) => {
      const prev = stateRef.current;
      const goal = prev.goals.find((g) => g.id === goalId);
      if (!goal || amount <= 0) return;

      const walletsSnapshot = prev.wallets;
      const tx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'expense',
        amount,
        categoryId: 'cat-lainnya-out',
        walletId,
        date: getTodayIsoDate(),
        time: getCurrentTimeHHMM(),
        note: `Setor target tabungan: ${goal.name}`,
        createdAt: new Date().toISOString(),
      };

      const nextState: FinanceState = {
        ...prev,
        wallets: applyTransactionToWallets(walletsSnapshot, tx, 1),
        transactions: [tx, ...prev.transactions],
        goals: prev.goals.map((g) =>
          g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
        ),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() =>
        cloudDepositToGoal(userId, walletsSnapshot, goal, amount, walletId, {
          id: tx.id,
          date: tx.date,
          time: tx.time,
        })
      );
    },
    [userId, enqueueCloud]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      const nextState: FinanceState = {
        ...stateRef.current,
        goals: stateRef.current.goals.filter((g) => g.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteGoal(userId, id));
    },
    [userId, enqueueCloud]
  );

  const addDebt = useCallback(
    (input: Omit<DebtRecord, 'id' | 'isPaid'>) => {
      const prev = stateRef.current;
      const walletsSnapshot = prev.wallets;
      const hasLinkedWallet = Boolean(
        input.walletId && walletsSnapshot.some((w) => w.id === input.walletId)
      );
      const txDate = getTodayIsoDate();
      const txTime = getCurrentTimeHHMM();
      const nowIso = new Date().toISOString();
      const linkedTxId = hasLinkedWallet
        ? `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : undefined;

      const item: DebtRecord = {
        ...input,
        id: `debt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ...(hasLinkedWallet
          ? { walletId: input.walletId, transactionId: linkedTxId }
          : { walletId: undefined, transactionId: undefined }),
        paidAmount: 0,
        payments: [],
        isPaid: false,
      };

      let nextWallets = walletsSnapshot;
      let nextTransactions = prev.transactions;
      if (hasLinkedWallet && linkedTxId) {
        const initialTx = buildDebtInitialTransaction(item, {
          id: linkedTxId,
          date: txDate,
          time: txTime,
          createdAt: nowIso,
        });
        nextWallets = applyTransactionToWallets(walletsSnapshot, initialTx, 1);
        nextTransactions = [initialTx, ...prev.transactions];
      }

      const nextState: FinanceState = {
        ...prev,
        wallets: nextWallets,
        transactions: nextTransactions,
        debts: [item, ...prev.debts],
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() =>
        cloudAddDebt(userId, walletsSnapshot, item, { date: txDate, time: txTime })
      );
    },
    [userId, enqueueCloud]
  );

  const updateDebt = useCallback(
    (id: string, patch: Partial<Omit<DebtRecord, 'id' | 'payments'>>) => {
      const prev = stateRef.current;
      const existing = prev.debts.find((d) => d.id === id);
      if (!existing) return;

      const walletsSnapshot = prev.wallets;
      const txsSnapshot = prev.transactions;
      const oldLinkedTx = findLinkedDebtInitialTransaction(txsSnapshot, existing);
      const targetWalletId = 'walletId' in patch ? patch.walletId || undefined : existing.walletId;
      const hasTargetWallet = Boolean(
        targetWalletId && walletsSnapshot.some((w) => w.id === targetWalletId)
      );

      const nextAmount = Math.max(1, Math.round(Number(patch.amount ?? existing.amount) || 0));
      const nextPaid = Math.min(nextAmount, Math.max(0, Math.round(Number(patch.paidAmount ?? existing.paidAmount ?? 0))));
      const nextIsPaid =
        patch.isPaid !== undefined ? Boolean(patch.isPaid) : existing.isPaid || nextPaid >= nextAmount;

      const nextTxId = hasTargetWallet
        ? oldLinkedTx?.id || existing.transactionId || `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : undefined;

      const updated: DebtRecord = {
        ...existing,
        ...patch,
        amount: nextAmount,
        paidAmount: nextPaid,
        isPaid: nextIsPaid,
        walletId: hasTargetWallet ? targetWalletId : undefined,
        transactionId: nextTxId,
      };

      const revertedWallets = oldLinkedTx
        ? applyTransactionToWallets(walletsSnapshot, oldLinkedTx, -1)
        : walletsSnapshot;
      const nextTx = hasTargetWallet && nextTxId
        ? buildDebtInitialTransaction(updated, {
            id: nextTxId,
            date: oldLinkedTx?.date || getTodayIsoDate(),
            time: oldLinkedTx?.time || getCurrentTimeHHMM(),
            createdAt: oldLinkedTx?.createdAt || new Date().toISOString(),
          })
        : null;
      const nextWallets = nextTx
        ? applyTransactionToWallets(revertedWallets, nextTx, 1)
        : revertedWallets;

      let nextTransactions = txsSnapshot;
      if (oldLinkedTx && nextTx) {
        nextTransactions = txsSnapshot.map((t) => (t.id === oldLinkedTx.id ? nextTx : t));
      } else if (oldLinkedTx && !nextTx) {
        nextTransactions = txsSnapshot.filter((t) => t.id !== oldLinkedTx.id);
      } else if (!oldLinkedTx && nextTx) {
        nextTransactions = [nextTx, ...txsSnapshot];
      }

      const nextState: FinanceState = {
        ...prev,
        wallets: nextWallets,
        transactions: nextTransactions,
        debts: prev.debts.map((d) => (d.id === id ? updated : d)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() =>
        cloudUpdateDebt(userId, id, walletsSnapshot, txsSnapshot, existing, updated)
      );
    },
    [userId, enqueueCloud]
  );

  const addDebtPayment = useCallback(
    (
      debtId: string,
      paymentInput: { amount: number; date: string; time?: string; walletId?: string; note: string }
    ) => {
      const prev = stateRef.current;
      const target = prev.debts.find((d) => d.id === debtId);
      const cleanAmount = Math.max(1, Math.round(Number(paymentInput.amount) || 0));
      if (!target || cleanAmount <= 0) return;

      const resolvedTime = sanitizeTimeHHMM(paymentInput.time) || getCurrentTimeHHMM();
      const nowIso = new Date().toISOString();
      const walletsSnapshot = prev.wallets;
      const hasLinkedWallet = Boolean(
        paymentInput.walletId && walletsSnapshot.some((w) => w.id === paymentInput.walletId)
      );
      const linkedTxId = hasLinkedWallet
        ? `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : undefined;

      const payment: DebtPayment = {
        id: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        debtId,
        amount: cleanAmount,
        date: paymentInput.date || getTodayIsoDate(),
        time: resolvedTime,
        ...(hasLinkedWallet ? { walletId: paymentInput.walletId, transactionId: linkedTxId } : {}),
        note: paymentInput.note.trim(),
        createdAt: nowIso,
      };

      const existingPayments = Array.isArray(target.payments) ? target.payments : [];
      const nextPayments = [...existingPayments, payment].sort((a, b) => {
        const cmp = a.date.localeCompare(b.date);
        if (cmp !== 0) return cmp;
        const timeCmp = (a.time || '00:00').localeCompare(b.time || '00:00');
        return timeCmp !== 0 ? timeCmp : a.id.localeCompare(b.id);
      });
      const nextPaid = Math.min(
        target.amount,
        nextPayments.reduce((s, p) => s + p.amount, 0)
      );
      const nextIsPaid = target.isPaid || nextPaid >= target.amount;

      let nextWallets = walletsSnapshot;
      let nextTransactions = prev.transactions;

      if (hasLinkedWallet && payment.walletId && linkedTxId) {
        const txType = target.kind === 'debt' ? 'expense' : 'income';
        const txCategoryId = target.kind === 'debt' ? 'cat-cicilan' : 'cat-lainnya-in';
        const prefix =
          target.kind === 'debt'
            ? `Cicilan utang ke ${target.personName}`
            : `Terima cicilan piutang dari ${target.personName}`;
        const tx: Transaction = {
          id: linkedTxId,
          type: txType,
          amount: cleanAmount,
          categoryId: txCategoryId,
          walletId: payment.walletId,
          date: payment.date,
          time: resolvedTime,
          note: payment.note ? `${prefix}: ${payment.note}` : prefix,
          createdAt: nowIso,
        };
        nextWallets = applyTransactionToWallets(walletsSnapshot, tx, 1);
        nextTransactions = [tx, ...prev.transactions];
      }

      const nextState: FinanceState = {
        ...prev,
        wallets: nextWallets,
        transactions: nextTransactions,
        debts: prev.debts.map((d) =>
          d.id === debtId
            ? { ...d, paidAmount: nextPaid, payments: nextPayments, isPaid: nextIsPaid }
            : d
        ),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() =>
        cloudAddDebtPayment(userId, walletsSnapshot, target, {
          id: payment.id,
          amount: payment.amount,
          date: payment.date,
          time: payment.time,
          walletId: payment.walletId,
          transactionId: linkedTxId,
          note: payment.note,
        })
      );
    },
    [userId, enqueueCloud]
  );

  const deleteDebtPayment = useCallback(
    (debtId: string, paymentId: string): { revertedWalletTx: boolean } => {
      const prev = stateRef.current;
      const target = prev.debts.find((d) => d.id === debtId);
      if (!target) return { revertedWalletTx: false };

      const targetPayment = (target.payments || []).find((p) => p.id === paymentId);
      const linkedTx = targetPayment
        ? findLinkedDebtPaymentTransaction(prev.transactions, target, targetPayment)
        : undefined;

      const walletsSnapshot = prev.wallets;
      const txsSnapshot = prev.transactions;
      const remainingPayments = (target.payments || []).filter((p) => p.id !== paymentId);
      const nextPaid = Math.min(
        target.amount,
        remainingPayments.reduce((s, p) => s + p.amount, 0)
      );
      const nextIsPaid = nextPaid >= target.amount;

      const nextWallets = linkedTx
        ? applyTransactionToWallets(walletsSnapshot, linkedTx, -1)
        : walletsSnapshot;
      const nextTransactions = linkedTx
        ? txsSnapshot.filter((t) => t.id !== linkedTx.id)
        : txsSnapshot;

      const nextState: FinanceState = {
        ...prev,
        wallets: nextWallets,
        transactions: nextTransactions,
        debts: prev.debts.map((d) =>
          d.id === debtId
            ? { ...d, paidAmount: nextPaid, payments: remainingPayments, isPaid: nextIsPaid }
            : d
        ),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() =>
        cloudDeleteDebtPayment(userId, walletsSnapshot, txsSnapshot, target, paymentId)
      );
      return { revertedWalletTx: Boolean(linkedTx) };
    },
    [userId, enqueueCloud]
  );

  const toggleDebtPaid = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const target = prev.debts.find((d) => d.id === id);
      if (!target) return;

      const nextState: FinanceState = {
        ...prev,
        debts: prev.debts.map((d) => (d.id === id ? { ...d, isPaid: !d.isPaid } : d)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudToggleDebtPaid(userId, target));
    },
    [userId, enqueueCloud]
  );

  const deleteDebt = useCallback(
    (id: string): { revertedCount: number } => {
      const prev = stateRef.current;
      const target = prev.debts.find((d) => d.id === id);
      if (!target) return { revertedCount: 0 };

      const walletsSnapshot = prev.wallets;
      const txsSnapshot = prev.transactions;
      const linkedTxMap = new Map<string, Transaction>();
      const initialLinked = findLinkedDebtInitialTransaction(txsSnapshot, target);
      if (initialLinked) {
        linkedTxMap.set(initialLinked.id, initialLinked);
      }
      for (const pay of target.payments || []) {
        const payTx = findLinkedDebtPaymentTransaction(txsSnapshot, target, pay);
        if (payTx) {
          linkedTxMap.set(payTx.id, payTx);
        }
      }

      let nextWallets = walletsSnapshot;
      for (const ltx of linkedTxMap.values()) {
        nextWallets = applyTransactionToWallets(nextWallets, ltx, -1);
      }
      const nextTransactions =
        linkedTxMap.size > 0
          ? txsSnapshot.filter((t) => !linkedTxMap.has(t.id))
          : txsSnapshot;

      const nextState: FinanceState = {
        ...prev,
        wallets: nextWallets,
        transactions: nextTransactions,
        debts: prev.debts.filter((d) => d.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteDebt(userId, walletsSnapshot, txsSnapshot, target));
      return { revertedCount: linkedTxMap.size };
    },
    [userId, enqueueCloud]
  );

  const addBill = useCallback(
    (input: Omit<RecurringBill, 'id'>) => {
      const bill: RecurringBill = {
        ...input,
        id: `bill-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      };
      const nextState: FinanceState = {
        ...stateRef.current,
        bills: [...stateRef.current.bills, bill],
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudAddBill(userId, input, bill.id));
    },
    [userId, enqueueCloud]
  );

  const updateBill = useCallback(
    (id: string, patch: Partial<Omit<RecurringBill, 'id'>>) => {
      const prev = stateRef.current;
      const existing = prev.bills.find((b) => b.id === id);
      if (!existing) return;

      const nextState: FinanceState = {
        ...prev,
        bills: prev.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudUpdateBill(userId, id, existing, patch));
    },
    [userId, enqueueCloud]
  );

  const payBill = useCallback(
    (billId: string, monthKey: string) => {
      const prev = stateRef.current;
      const bill = prev.bills.find((b) => b.id === billId);
      if (!bill) return;

      const walletsSnapshot = prev.wallets;
      const dayStr = String(Math.min(28, Math.max(1, bill.dueDay))).padStart(2, '0');
      const cleanAmount = Math.max(1, Math.round(Number(bill.amount) || 0));
      const tx: Transaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'expense',
        amount: cleanAmount,
        categoryId: bill.categoryId || 'cat-tagihan',
        walletId: bill.walletId || 'wal-default',
        date: `${monthKey}-${dayStr}`,
        time: getCurrentTimeHHMM(),
        note: `Bayar tagihan: ${bill.name}`,
        createdAt: new Date().toISOString(),
      };
      const nextState: FinanceState = {
        ...prev,
        wallets: applyTransactionToWallets(walletsSnapshot, tx, 1),
        transactions: [tx, ...prev.transactions],
        bills: prev.bills.map((b) =>
          b.id === billId ? { ...b, lastPaidMonth: monthKey } : b
        ),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() =>
        cloudPayBill(userId, walletsSnapshot, bill, monthKey, {
          id: tx.id,
          date: tx.date,
          time: tx.time,
        })
      );
    },
    [userId, enqueueCloud]
  );

  const deleteBill = useCallback(
    (id: string) => {
      const nextState: FinanceState = {
        ...stateRef.current,
        bills: stateRef.current.bills.filter((b) => b.id !== id),
      };
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudDeleteBill(userId, id));
    },
    [userId, enqueueCloud]
  );

  const importState = useCallback(
    (nextState: FinanceState) => {
      stateRef.current = nextState;
      setState(nextState);

      enqueueCloud(() => cloudImportState(userId, nextState));
    },
    [userId, enqueueCloud]
  );

  const resetAllData = useCallback(() => {
    const clean = createEmptyState();
    stateRef.current = clean;
    setState(clean);

    enqueueCloud(() => cloudResetAllData(userId));
  }, [userId, enqueueCloud]);

  return {
    state,
    isLoading,
    hideBalances,
    syncStatus,
    syncErrorMessage,
    pendingRetryCount,
    retryCloudSync,
    clearSyncError,
    togglePrivacy,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addWallet,
    updateWallet,
    deleteWallet,
    addCategory,
    updateCategory,
    deleteCategory,
    upsertBudget,
    deleteBudget,
    addGoal,
    updateGoal,
    depositToGoal,
    deleteGoal,
    addDebt,
    updateDebt,
    addDebtPayment,
    deleteDebtPayment,
    toggleDebtPaid,
    deleteDebt,
    addBill,
    updateBill,
    payBill,
    deleteBill,
    importState,
    resetAllData,
  };
}
