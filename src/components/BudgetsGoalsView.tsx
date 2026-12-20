import React, { useState } from 'react';
import { AlertTriangle, Pencil, Plus, Target, Trash2, WalletCards, X } from 'lucide-react';
import { Budget, Category, IconKey, SavingsGoal, Transaction, Wallet } from '../types/finance';
import {
  computeBudgetStatuses,
  formatDateId,
  formatMonthLabel,
  formatRupiah,
  parseThousandDigits,
} from '../utils/finance';
import { CategoryIcon, suggestIconForCategoryName } from './CategoryIcon';
import { ConfirmDialog } from './ConfirmDialog';
import { CurrencyInput } from './CurrencyInput';
import { IconPicker } from './IconPicker';
import { ModalPortal } from './ModalPortal';

interface BudgetsGoalsViewProps {
  budgets: Budget[];
  goals: SavingsGoal[];
  categories: Category[];
  transactions: Transaction[];
  wallets: Wallet[];
  selectedMonth: string;
  hideBalances: boolean;
  onUpsertBudget: (categoryId: string, monthKey: string, limit: number) => void;
  onDeleteBudget: (id: string) => void;
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  onUpdateGoal: (id: string, patch: Partial<Omit<SavingsGoal, 'id'>>) => void;
  onDepositGoal: (goalId: string, amount: number, walletId: string) => void;
  onDeleteGoal: (id: string) => void;
}

export function BudgetsGoalsView({
  budgets,
  goals,
  categories,
  transactions,
  wallets,
  selectedMonth,
  hideBalances,
  onUpsertBudget,
  onDeleteBudget,
  onAddGoal,
  onUpdateGoal,
  onDepositGoal,
  onDeleteGoal,
}: BudgetsGoalsViewProps) {
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCategoryId, setBudgetCategoryId] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('0');
  const [goalDeadline, setGoalDeadline] = useState('2027-06-01');
  const [goalIcon, setGoalIcon] = useState<IconKey>('piggy-bank');
  const [goalIconManual, setGoalIconManual] = useState(false);
  const [goalColor, setGoalColor] = useState('#059669');

  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('500000');
  const [depositWalletId, setDepositWalletId] = useState(wallets[0]?.id || '');
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'budget' | 'goal';
    id: string;
    name: string;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'budget'; categoryId: string; categoryName: string; limit: number }
    | {
        kind: 'goal';
        editId?: string;
        name: string;
        targetAmount: number;
        currentAmount: number;
        deadline: string;
        icon: IconKey;
        color: string;
      }
    | {
        kind: 'deposit';
        goalId: string;
        goalName: string;
        amount: number;
        walletId: string;
        walletName: string;
      }
    | null
  >(null);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const statuses = computeBudgetStatuses(budgets, transactions, categories, selectedMonth);

  const totalBudgetLimit = statuses.reduce((s, b) => s + b.budget.limit, 0);
  const totalBudgetSpent = statuses.reduce((s, b) => s + b.spent, 0);

  const selectedDepositWallet = wallets.find((w) => w.id === depositWalletId);
  const parsedDepositAmount = parseThousandDigits(depositAmount);
  const showDepositOverdraftWarning =
    Boolean(depositGoal) &&
    selectedDepositWallet !== undefined &&
    parsedDepositAmount > 0 &&
    parsedDepositAmount > selectedDepositWallet.balance;

  const openBudgetModal = (catId?: string, existingLimit?: number) => {
    setBudgetCategoryId(catId || expenseCategories[0]?.id || '');
    setBudgetLimit(existingLimit ? String(existingLimit) : '1000000');
    setBudgetModalOpen(true);
  };

  const openCreateGoalModal = () => {
    setEditingGoal(null);
    setGoalName('');
    setGoalTarget('');
    setGoalCurrent('0');
    setGoalDeadline('2027-06-01');
    setGoalIcon('piggy-bank');
    setGoalIconManual(false);
    setGoalColor('#059669');
    setGoalModalOpen(true);
  };

  const openEditGoalModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTarget(String(goal.targetAmount));
    setGoalCurrent(String(goal.currentAmount));
    setGoalDeadline(goal.deadline);
    setGoalIcon(goal.icon);
    setGoalIconManual(true);
    setGoalColor(goal.color);
    setGoalModalOpen(true);
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseThousandDigits(budgetLimit);
    if (!budgetCategoryId || !num || num <= 0) return;
    const catName = categories.find((c) => c.id === budgetCategoryId)?.name || 'Kategori';
    setConfirmAction({
      kind: 'budget',
      categoryId: budgetCategoryId,
      categoryName: catName,
      limit: num,
    });
  };

  const handleSaveGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseThousandDigits(goalTarget);
    const current = parseThousandDigits(goalCurrent);
    if (!goalName.trim() || !target || target <= 0) return;
    setConfirmAction({
      kind: 'goal',
      editId: editingGoal?.id,
      name: goalName.trim(),
      targetAmount: target,
      currentAmount: current,
      deadline: goalDeadline,
      icon: goalIcon,
      color: goalColor,
    });
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;
    const amt = parseThousandDigits(depositAmount);
    if (!amt || amt <= 0 || !depositWalletId) return;
    const walletName = wallets.find((w) => w.id === depositWalletId)?.name || 'Dompet';
    setConfirmAction({
      kind: 'deposit',
      goalId: depositGoal.id,
      goalName: depositGoal.name,
      amount: amt,
      walletId: depositWalletId,
      walletName,
    });
  };

  const executeConfirmedAction = () => {
    if (!confirmAction) return;
    if (confirmAction.kind === 'budget') {
      onUpsertBudget(confirmAction.categoryId, selectedMonth, confirmAction.limit);
      setBudgetModalOpen(false);
    } else if (confirmAction.kind === 'goal') {
      if (confirmAction.editId) {
        onUpdateGoal(confirmAction.editId, {
          name: confirmAction.name,
          targetAmount: confirmAction.targetAmount,
          currentAmount: confirmAction.currentAmount,
          deadline: confirmAction.deadline,
          color: confirmAction.color,
          icon: confirmAction.icon,
        });
      } else {
        onAddGoal({
          name: confirmAction.name,
          targetAmount: confirmAction.targetAmount,
          currentAmount: confirmAction.currentAmount,
          deadline: confirmAction.deadline,
          color: confirmAction.color,
          icon: confirmAction.icon,
        });
      }
      setEditingGoal(null);
      setGoalName('');
      setGoalTarget('');
      setGoalCurrent('0');
      setGoalIcon('piggy-bank');
      setGoalIconManual(false);
      setGoalColor('#059669');
      setGoalModalOpen(false);
    } else if (confirmAction.kind === 'deposit') {
      onDepositGoal(confirmAction.goalId, confirmAction.amount, confirmAction.walletId);
      setDepositGoal(null);
    }
    setConfirmAction(null);
  };

  return (
    <div className="space-y-8">
      {/* Anggaran Bulanan */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#C4B5FD] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
              <WalletCards className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-display font-extrabold text-black">
                Anggaran {formatMonthLabel(selectedMonth)}
              </h1>
              <p className="text-sm font-medium text-neutral-600 tabular-nums mt-0.5">
                Total terpakai{' '}
                <span className="font-mono font-extrabold text-black">
                  {formatRupiah(totalBudgetSpent, hideBalances)}
                </span>{' '}
                dari batas{' '}
                <span className="font-mono font-extrabold text-black">
                  {formatRupiah(totalBudgetLimit, hideBalances)}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openBudgetModal()}
            className="btn-press h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Atur Anggaran</span>
          </button>
        </div>

        {statuses.length === 0 ? (
          <div className="bg-white nb-card rounded-2xl p-8 sm:p-10 text-center space-y-3.5">
            <p className="text-sm font-bold text-neutral-700">
              Belum ada batas anggaran untuk bulan {formatMonthLabel(selectedMonth)}.
            </p>
            <button
              type="button"
              onClick={() => openBudgetModal()}
              className="btn-press px-4 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold"
            >
              Buat Anggaran Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
            {statuses.map((b) => {
              const barColor =
                b.status === 'exceeded'
                  ? 'bg-[#FB7185]'
                  : b.status === 'warning'
                  ? 'bg-[#FDE047]'
                  : 'bg-[#34D399]';
              const statusText =
                b.status === 'exceeded'
                  ? 'Melebihi Batas'
                  : b.status === 'warning'
                  ? 'Hampir Habis'
                  : 'Aman';

              return (
                <div
                  key={b.budget.id}
                  className="interactive-card bg-white nb-card rounded-2xl p-5 sm:p-6 h-full flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: b.categoryColor }}
                      >
                        <CategoryIcon icon={b.categoryIcon} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-sm font-display font-extrabold text-black truncate">{b.categoryName}</h2>
                        <div
                          className={`text-xs font-extrabold mt-0.5 tabular-nums ${
                            b.status === 'exceeded'
                              ? 'text-rose-600'
                              : b.status === 'warning'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {statusText} · {b.percentage}% terpakai
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openBudgetModal(b.budget.categoryId, b.budget.limit)}
                        className="btn-press px-2.5 py-1.5 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-xs font-bold text-black"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            kind: 'budget',
                            id: b.budget.id,
                            name: b.categoryName,
                          })
                        }
                        aria-label={`Hapus anggaran ${b.categoryName}`}
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="h-3 rounded-md border-2 border-black bg-neutral-100 overflow-hidden">
                      <div
                        className={`h-full border-r-2 border-black transition-[width] duration-300 ease-out ${barColor}`}
                        style={{ width: `${Math.min(100, b.percentage)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px] font-semibold text-neutral-700 font-mono tabular-nums pt-0.5">
                      <span>Terpakai: {formatRupiah(b.spent, hideBalances)}</span>
                      <span className="font-extrabold text-black">
                        {b.remaining >= 0
                          ? `Sisa ${formatRupiah(b.remaining, hideBalances)}`
                          : `Lebih ${formatRupiah(Math.abs(b.remaining), hideBalances)}`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Target Tabungan */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#FDE047] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-display font-extrabold text-black">Target Tabungan</h2>
              <p className="text-sm font-medium text-neutral-600 mt-0.5">
                Sisihkan dana secara berkala untuk rencana keuangan Anda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreateGoalModal}
            className="btn-press h-10 inline-flex items-center gap-2 px-4 rounded-xl border-2 border-black bg-[#FDE047] hover:bg-yellow-300 text-black nb-shadow-xs text-sm font-extrabold whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah Target</span>
          </button>
        </div>

        {goals.length === 0 ? (
          <div className="bg-white nb-card rounded-2xl p-8 sm:p-10 text-center space-y-3.5">
            <p className="text-sm font-bold text-neutral-700">
              Belum ada target tabungan yang dibuat.
            </p>
            <button
              type="button"
              onClick={openCreateGoalModal}
              className="btn-press h-10 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold"
            >
              Buat Target Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

              return (
                <div
                  key={goal.id}
                  className="interactive-card bg-white nb-card rounded-2xl p-5 sm:p-6 h-full flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: goal.color }}
                      >
                        <CategoryIcon icon={goal.icon} className="w-4.5 h-4.5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-display font-extrabold text-black truncate">{goal.name}</h3>
                        <p className="text-xs font-semibold text-neutral-600 mt-0.5">
                          Target {formatDateId(goal.deadline)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditGoalModal(goal)}
                        aria-label={`Ubah target ${goal.name}`}
                        title="Ubah target"
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FDE047] hover:text-black flex items-center justify-center text-neutral-600"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            kind: 'goal',
                            id: goal.id,
                            name: goal.name,
                          })
                        }
                        aria-label={`Hapus target ${goal.name}`}
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="font-extrabold font-mono text-black text-sm sm:text-base">
                        {formatRupiah(goal.currentAmount, hideBalances)}
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold font-mono text-emerald-700">{pct}%</span>
                    </div>
                    <div className="h-3 rounded-md border-2 border-black bg-neutral-100 overflow-hidden">
                      <div
                        className="h-full border-r-2 border-black transition-[width] duration-300 ease-out"
                        style={{ width: `${pct}%`, backgroundColor: goal.color }}
                      />
                    </div>
                    <div className="text-xs font-semibold text-neutral-700 font-mono tabular-nums leading-relaxed">
                      {remaining === 0
                        ? 'Target tercapai!'
                        : `Kurang ${formatRupiah(remaining, hideBalances)} dari ${formatRupiah(
                            goal.targetAmount,
                            hideBalances
                          )}`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDepositGoal(goal);
                      setDepositWalletId(wallets[0]?.id || '');
                      setDepositAmount('500000');
                    }}
                    className="btn-press w-full h-10 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-xs font-extrabold"
                  >
                    + Setor Tabungan
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Budget Modal */}
      {budgetModalOpen && (
        <ModalPortal onClose={() => setBudgetModalOpen(false)}>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setBudgetModalOpen(false);
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
          >
            <div className="animate-modal-panel w-full max-w-md bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#C4B5FD] text-black shrink-0">
                <h2 className="text-lg font-display font-extrabold text-black">Atur Anggaran Kategori</h2>
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  aria-label="Tutup modal anggaran"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-black flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSaveBudget} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label htmlFor="bud-cat" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Kategori Pengeluaran
                  </label>
                  <select
                    id="bud-cat"
                    value={budgetCategoryId}
                    onChange={(e) => setBudgetCategoryId(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                  >
                    {expenseCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bud-limit" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Batas Maksimal Bulan Ini (Rp)
                  </label>
                  <CurrencyInput
                    id="bud-limit"
                    value={budgetLimit}
                    onValueChange={setBudgetLimit}
                    className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setBudgetModalOpen(false)}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    Simpan Anggaran
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Goal Add/Edit Modal */}
      {goalModalOpen && (
        <ModalPortal
          onClose={() => {
            setGoalModalOpen(false);
            setEditingGoal(null);
          }}
        >
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setGoalModalOpen(false);
                setEditingGoal(null);
              }
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
          >
            <div className="animate-modal-panel w-full max-w-lg bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#FDE047] text-black shrink-0">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: goalColor }}
                  >
                    <CategoryIcon icon={goalIcon} className="w-4 h-4" />
                  </span>
                  <h2 className="text-lg font-display font-extrabold text-black">
                    {editingGoal ? 'Ubah Target Tabungan' : 'Tambah Target Tabungan'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGoalModalOpen(false);
                    setEditingGoal(null);
                  }}
                  aria-label="Tutup modal target"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-neutral-100 text-black flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSaveGoalSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label htmlFor="goal-name" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nama Target
                  </label>
                  <input
                    id="goal-name"
                    type="text"
                    maxLength={80}
                    placeholder="Contoh: Dana Pendidikan Anak, Liburan, Beli Motor"
                    value={goalName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setGoalName(nextName);
                      if (!goalIconManual) {
                        const suggested = suggestIconForCategoryName(nextName, 'expense');
                        setGoalIcon(
                          suggested === 'shopping-bag' && nextName.trim()
                            ? 'piggy-bank'
                            : nextName.trim()
                            ? suggested
                            : 'piggy-bank'
                        );
                      }
                    }}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="goal-target" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Target Nominal (Rp)
                    </label>
                    <CurrencyInput
                      id="goal-target"
                      value={goalTarget}
                      onValueChange={setGoalTarget}
                      className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="goal-current" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      {editingGoal ? 'Dana Terkumpul (Rp)' : 'Dana Awal (Rp)'}
                    </label>
                    <CurrencyInput
                      id="goal-current"
                      value={goalCurrent}
                      onValueChange={setGoalCurrent}
                      className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="goal-date" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Tanggal Target
                  </label>
                  <input
                    id="goal-date"
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div>
                  <div className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-2">
                    Warna Target
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    {['#059669', '#0284C7', '#7C3AED', '#D97706', '#E11D48', '#0F766E'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setGoalColor(col)}
                        aria-label={`Pilih warna ${col}`}
                        className={`w-7 h-7 rounded-lg border-2 border-black transition-transform ${
                          goalColor === col ? 'nb-shadow-xs scale-110 ring-2 ring-black ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>

                  <div className="p-3.5 rounded-xl bg-neutral-50 border-2 border-black">
                    <IconPicker
                      value={goalIcon}
                      onChange={(ic) => {
                        setGoalIcon(ic);
                        setGoalIconManual(true);
                      }}
                      title="Ikon Target"
                      compact
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGoalModalOpen(false);
                      setEditingGoal(null);
                    }}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    {editingGoal ? 'Simpan Perubahan' : 'Buat Target'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Deposit to Goal Modal */}
      {depositGoal && (
        <ModalPortal onClose={() => setDepositGoal(null)}>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setDepositGoal(null);
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
          >
            <div className="animate-modal-panel w-full max-w-md bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#34D399] text-black shrink-0">
                <h2 className="text-lg font-display font-extrabold text-black truncate pr-2">
                  Setor ke {depositGoal.name}
                </h2>
                <button
                  type="button"
                  onClick={() => setDepositGoal(null)}
                  aria-label="Tutup modal setor"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-black flex items-center justify-center shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleDepositSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label htmlFor="dep-amount" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nominal Setoran (Rp)
                  </label>
                  <CurrencyInput
                    id="dep-amount"
                    value={depositAmount}
                    onValueChange={setDepositAmount}
                    className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="dep-wallet" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Ambil dari Dompet
                  </label>
                  <select
                    id="dep-wallet"
                    value={depositWalletId}
                    onChange={(e) => setDepositWalletId(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                  >
                    {wallets.length === 0 ? (
                      <option value="">Belum ada dompet — tambahkan dompet dulu</option>
                    ) : (
                      wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({formatRupiah(w.balance, hideBalances)})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {showDepositOverdraftWarning && selectedDepositWallet && (
                  <div
                    role="status"
                    className="animate-reveal flex items-start gap-2.5 rounded-xl border-2 border-black bg-[#FDE047] px-3.5 py-2.5 text-xs font-semibold text-black nb-shadow-xs"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-black" />
                    <div className="leading-relaxed">
                      Saldo <strong>{selectedDepositWallet.name}</strong> saat ini{' '}
                      <span className="font-mono font-extrabold">
                        {formatRupiah(selectedDepositWallet.balance, hideBalances)}
                      </span>
                      , lebih kecil dari nominal setoran Anda.
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setDepositGoal(null)}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={wallets.length === 0 || !depositWalletId}
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs disabled:opacity-50 text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    Setor Sekarang
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      <ConfirmDialog
        isOpen={confirmAction !== null}
        variant="primary"
        title={
          confirmAction?.kind === 'budget'
            ? 'Simpan Batas Anggaran?'
            : confirmAction?.kind === 'goal'
            ? confirmAction.editId
              ? 'Simpan Perubahan Target?'
              : 'Buat Target Tabungan Baru?'
            : 'Setor ke Target Tabungan?'
        }
        description={
          confirmAction
            ? confirmAction.kind === 'budget'
              ? `Tetapkan batas anggaran kategori "${confirmAction.categoryName}" sebesar ${formatRupiah(
                  confirmAction.limit,
                  hideBalances
                )} untuk bulan ${formatMonthLabel(selectedMonth)}?`
              : confirmAction.kind === 'goal'
              ? `${confirmAction.editId ? 'Perbarui' : 'Buat'} target tabungan "${
                  confirmAction.name
                }" dengan target ${formatRupiah(confirmAction.targetAmount, hideBalances)}?`
              : `Setor ${formatRupiah(confirmAction.amount, hideBalances)} ke target "${
                  confirmAction.goalName
                }" dari dompet ${confirmAction.walletName}? Saldo dompet akan berkurang otomatis.`
            : ''
        }
        confirmLabel={
          confirmAction?.kind === 'budget'
            ? 'Ya, Simpan Anggaran'
            : confirmAction?.kind === 'goal'
            ? confirmAction.editId
              ? 'Ya, Simpan Perubahan'
              : 'Ya, Buat Target'
            : 'Ya, Setor Sekarang'
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeConfirmedAction}
      />

      <ConfirmDialog
        isOpen={confirmDelete !== null}
        title={confirmDelete?.kind === 'budget' ? 'Hapus Anggaran?' : 'Hapus Target Tabungan?'}
        description={
          confirmDelete
            ? confirmDelete.kind === 'budget'
              ? `Anda yakin ingin menghapus batas anggaran untuk kategori "${confirmDelete.name}"?`
              : `Anda yakin ingin menghapus target tabungan "${confirmDelete.name}"?`
            : ''
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === 'budget') {
            onDeleteBudget(confirmDelete.id);
          } else {
            onDeleteGoal(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
