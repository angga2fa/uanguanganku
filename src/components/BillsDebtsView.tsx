import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  HandCoins,
  History,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Category, DebtRecord, RecurringBill, Wallet } from '../types/finance';
import {
  formatDateId,
  formatMonthLabel,
  formatRupiah,
  getBillDueStatus,
  getCurrentTimeHHMM,
  getDebtDueStatus,
  getDebtPaymentSummary,
  getTodayIsoDate,
  parseThousandDigits,
  resolveDisplayTime,
} from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';
import { ConfirmDialog } from './ConfirmDialog';
import { CurrencyInput } from './CurrencyInput';
import { ModalPortal } from './ModalPortal';

interface BillsDebtsViewProps {
  bills: RecurringBill[];
  debts: DebtRecord[];
  categories: Category[];
  wallets: Wallet[];
  selectedMonth: string;
  hideBalances: boolean;
  onAddBill: (bill: Omit<RecurringBill, 'id'>) => void;
  onUpdateBill: (id: string, patch: Partial<Omit<RecurringBill, 'id'>>) => void;
  onPayBill: (billId: string) => void;
  onDeleteBill: (id: string) => void;
  onAddDebt: (debt: Omit<DebtRecord, 'id' | 'isPaid'>) => void;
  onUpdateDebt: (id: string, patch: Partial<Omit<DebtRecord, 'id'>>) => void;
  onAddDebtPayment: (
    debtId: string,
    payment: { amount: number; date: string; time?: string; walletId?: string; note: string }
  ) => void;
  onDeleteDebtPayment: (debtId: string, paymentId: string) => void;
  onToggleDebtPaid: (id: string) => void;
  onDeleteDebt: (id: string) => void;
}

export function BillsDebtsView({
  bills,
  debts,
  categories,
  wallets,
  selectedMonth,
  hideBalances,
  onAddBill,
  onUpdateBill,
  onPayBill,
  onDeleteBill,
  onAddDebt,
  onUpdateDebt,
  onAddDebtPayment,
  onDeleteDebtPayment,
  onToggleDebtPaid,
  onDeleteDebt,
}: BillsDebtsViewProps) {
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('20');
  const [billCategoryId, setBillCategoryId] = useState('cat-tagihan');
  const [billWalletId, setBillWalletId] = useState(wallets[0]?.id || '');

  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtRecord | null>(null);
  const [debtPerson, setDebtPerson] = useState('');
  const [debtKind, setDebtKind] = useState<'debt' | 'receivable'>('debt');
  const [debtAmount, setDebtAmount] = useState('');
  const [debtHasDueDate, setDebtHasDueDate] = useState(true);
  const [debtDueDate, setDebtDueDate] = useState(getTodayIsoDate);
  const [debtWalletId, setDebtWalletId] = useState('');
  const [debtNote, setDebtNote] = useState('');

  // Cicilan (Installment) modal state
  const [payingDebt, setPayingDebt] = useState<DebtRecord | null>(null);
  const [cicilAmount, setCicilAmount] = useState('');
  const [cicilDate, setCicilDate] = useState(getTodayIsoDate);
  const [cicilTime, setCicilTime] = useState(getCurrentTimeHHMM);
  const [cicilWalletId, setCicilWalletId] = useState('');
  const [cicilNote, setCicilNote] = useState('');
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: 'bill' | 'debt'; id: string; name: string; hasSyncedWallet?: boolean }
    | { kind: 'debt-payment'; debtId: string; paymentId: string; label: string }
    | null
  >(null);

  const [confirmAction, setConfirmAction] = useState<
    | {
        kind: 'save-bill';
        editId?: string;
        name: string;
        amount: number;
        dueDay: number;
        categoryId: string;
        walletId: string;
      }
    | { kind: 'pay-bill'; bill: RecurringBill }
    | {
        kind: 'save-debt';
        editId?: string;
        personName: string;
        debtKind: 'debt' | 'receivable';
        amount: number;
        dueDate?: string;
        walletId?: string;
        note: string;
      }
    | { kind: 'toggle-debt'; debt: DebtRecord }
    | null
  >(null);

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const totalDebt = debts
    .filter((d) => !d.isPaid && d.kind === 'debt')
    .reduce((s, d) => s + getDebtPaymentSummary(d).remainingAmount, 0);
  const totalReceivable = debts
    .filter((d) => !d.isPaid && d.kind === 'receivable')
    .reduce((s, d) => s + getDebtPaymentSummary(d).remainingAmount, 0);

  const openAddBillModal = () => {
    setEditingBill(null);
    setBillName('');
    setBillAmount('');
    setBillDueDay('20');
    setBillCategoryId(expenseCategories[0]?.id || 'cat-tagihan');
    setBillWalletId(wallets[0]?.id || '');
    setBillModalOpen(true);
  };

  const openEditBillModal = (bill: RecurringBill) => {
    setEditingBill(bill);
    setBillName(bill.name);
    setBillAmount(String(bill.amount));
    setBillDueDay(String(bill.dueDay));
    setBillCategoryId(bill.categoryId);
    setBillWalletId(bill.walletId);
    setBillModalOpen(true);
  };

  const openAddDebtModal = () => {
    setEditingDebt(null);
    setDebtPerson('');
    setDebtKind('debt');
    setDebtAmount('');
    setDebtHasDueDate(true);
    setDebtDueDate(getTodayIsoDate());
    setDebtWalletId(wallets[0]?.id || '');
    setDebtNote('');
    setDebtModalOpen(true);
  };

  const openEditDebtModal = (debt: DebtRecord) => {
    setEditingDebt(debt);
    setDebtPerson(debt.personName);
    setDebtKind(debt.kind);
    setDebtAmount(String(debt.amount));
    const hasDue = Boolean(debt.dueDate);
    setDebtHasDueDate(hasDue);
    setDebtDueDate(debt.dueDate || '');
    setDebtWalletId(debt.walletId || '');
    setDebtNote(debt.note || '');
    setDebtModalOpen(true);
  };

  const handleBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseThousandDigits(billAmount);
    const due = Math.min(31, Math.max(1, Number(billDueDay) || 1));
    if (!billName.trim() || !amt || amt <= 0) return;
    setConfirmAction({
      kind: 'save-bill',
      editId: editingBill?.id,
      name: billName.trim(),
      amount: amt,
      dueDay: due,
      categoryId: billCategoryId,
      walletId: billWalletId,
    });
  };

  const handleDebtSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseThousandDigits(debtAmount);
    if (!debtPerson.trim() || !amt || amt <= 0) return;
    const cleanDueDate = debtHasDueDate && debtDueDate ? debtDueDate : undefined;
    setConfirmAction({
      kind: 'save-debt',
      editId: editingDebt?.id,
      personName: debtPerson.trim(),
      debtKind,
      amount: amt,
      dueDate: cleanDueDate,
      walletId: debtWalletId || undefined,
      note: debtNote.trim(),
    });
  };

  const openCicilModal = (debt: DebtRecord) => {
    const summary = getDebtPaymentSummary(debt);
    const preferredWallet =
      debt.walletId && wallets.some((w) => w.id === debt.walletId)
        ? debt.walletId
        : wallets[0]?.id || '';
    setPayingDebt(debt);
    setCicilAmount(summary.remainingAmount > 0 ? String(summary.remainingAmount) : '');
    setCicilDate(getTodayIsoDate());
    setCicilTime(getCurrentTimeHHMM());
    setCicilWalletId(preferredWallet);
    setCicilNote('');
  };

  const handleSubmitCicil = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebt) return;
    const amt = parseThousandDigits(cicilAmount);
    if (amt <= 0) return;
    onAddDebtPayment(payingDebt.id, {
      amount: amt,
      date: cicilDate || getTodayIsoDate(),
      time: cicilTime || getCurrentTimeHHMM(),
      walletId: cicilWalletId || undefined,
      note: cicilNote.trim(),
    });
    setPayingDebt(null);
  };

  const executeConfirmedAction = () => {
    if (!confirmAction) return;
    if (confirmAction.kind === 'save-bill') {
      const payload = {
        name: confirmAction.name,
        amount: confirmAction.amount,
        dueDay: confirmAction.dueDay,
        categoryId: confirmAction.categoryId,
        walletId: confirmAction.walletId,
      };
      if (confirmAction.editId) {
        onUpdateBill(confirmAction.editId, payload);
      } else {
        onAddBill(payload);
      }
      setEditingBill(null);
      setBillName('');
      setBillAmount('');
      setBillModalOpen(false);
    } else if (confirmAction.kind === 'pay-bill') {
      onPayBill(confirmAction.bill.id);
    } else if (confirmAction.kind === 'save-debt') {
      const payload = {
        personName: confirmAction.personName,
        kind: confirmAction.debtKind,
        amount: confirmAction.amount,
        dueDate: confirmAction.dueDate,
        walletId: confirmAction.walletId,
        note: confirmAction.note,
      };
      if (confirmAction.editId) {
        onUpdateDebt(confirmAction.editId, payload);
      } else {
        onAddDebt(payload);
      }
      setEditingDebt(null);
      setDebtPerson('');
      setDebtAmount('');
      setDebtWalletId('');
      setDebtNote('');
      setDebtModalOpen(false);
    } else if (confirmAction.kind === 'toggle-debt') {
      onToggleDebtPaid(confirmAction.debt.id);
    }
    setConfirmAction(null);
  };

  const payingDebtSummary = payingDebt ? getDebtPaymentSummary(payingDebt) : null;
  const parsedCicilAmt = parseThousandDigits(cicilAmount);
  const projectedRemaining = payingDebtSummary
    ? Math.max(0, payingDebtSummary.remainingAmount - parsedCicilAmt)
    : 0;
  const selectedCicilWallet = wallets.find((w) => w.id === cicilWalletId);
  const showCicilOverdraftWarning =
    payingDebt?.kind === 'debt' &&
    selectedCicilWallet !== undefined &&
    parsedCicilAmt > 0 &&
    parsedCicilAmt > selectedCicilWallet.balance;

  const parsedDebtAmt = parseThousandDigits(debtAmount);
  const selectedDebtWallet = wallets.find((w) => w.id === debtWalletId);
  const showDebtOverdraftWarning =
    debtKind === 'receivable' &&
    selectedDebtWallet !== undefined &&
    parsedDebtAmt > 0 &&
    parsedDebtAmt > selectedDebtWallet.balance;

  return (
    <div className="space-y-8">
      {/* Tagihan Rutin */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#C4B5FD] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-display font-extrabold text-black">
                Tagihan Rutin ({formatMonthLabel(selectedMonth)})
              </h1>
              <p className="text-sm font-medium text-neutral-600 mt-0.5">
                Bayar tagihan bulanan dengan satu klik, otomatis tercatat ke transaksi dan dompet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddBillModal}
            className="btn-press h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah Tagihan</span>
          </button>
        </div>

        <div className="bg-white nb-card rounded-2xl divide-y-2 divide-neutral-200 overflow-hidden">
          {bills.length === 0 ? (
            <div className="p-8 sm:p-10 text-center text-sm font-bold text-neutral-600">
              Belum ada pengingat tagihan rutin.
            </div>
          ) : (
            bills.map((bill) => {
              const isPaidThisMonth = bill.lastPaidMonth === selectedMonth;
              const cat = categoryMap.get(bill.categoryId);
              const dueInfo = getBillDueStatus(bill, selectedMonth);
              const showDueAlert =
                !isPaidThisMonth &&
                (dueInfo.status === 'overdue' || dueInfo.status === 'today' || dueInfo.status === 'soon');

              return (
                <div
                  key={bill.id}
                  className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-[#FEF9C3]/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat?.color ?? '#7C3AED' }}
                    >
                      <CategoryIcon icon={cat?.icon ?? 'zap'} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-black truncate">
                          {bill.name}
                        </span>
                        {showDueAlert && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 ${
                              dueInfo.status === 'overdue'
                                ? 'text-rose-600'
                                : 'text-amber-700'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>{dueInfo.label}</span>
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-medium text-neutral-600 mt-0.5 tabular-nums truncate">
                        {cat ? `${cat.name} · ` : ''}Jatuh tempo setiap tanggal {bill.dueDay} · Dompet{' '}
                        {walletMap.get(bill.walletId) ?? '-'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0">
                    <span className="text-sm font-extrabold font-mono tabular-nums text-black">
                      {formatRupiah(bill.amount, hideBalances)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isPaidThisMonth ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 mr-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Lunas Bulan Ini
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ kind: 'pay-bill', bill })}
                          className="btn-press px-3.5 py-1.5 rounded-lg bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-xs font-extrabold whitespace-nowrap"
                        >
                          Catat Bayar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditBillModal(bill)}
                        aria-label={`Ubah tagihan ${bill.name}`}
                        title="Ubah tagihan"
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FDE047] hover:text-black flex items-center justify-center text-neutral-600"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            kind: 'bill',
                            id: bill.id,
                            name: bill.name,
                          })
                        }
                        aria-label={`Hapus tagihan ${bill.name}`}
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Utang & Piutang */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[#FDE047] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
              <HandCoins className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-display font-extrabold text-black">Catatan Utang &amp; Piutang</h2>
              <p className="text-sm font-medium text-neutral-600 tabular-nums mt-0.5">
                Sisa utang:{' '}
                <strong className="font-mono font-extrabold text-rose-600">{formatRupiah(totalDebt, hideBalances)}</strong>
                {' · '}
                Sisa piutang:{' '}
                <strong className="font-mono font-extrabold text-emerald-700">{formatRupiah(totalReceivable, hideBalances)}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddDebtModal}
            className="btn-press h-10 inline-flex items-center gap-2 px-4 rounded-xl border-2 border-black bg-[#FDE047] hover:bg-yellow-300 text-black nb-shadow-xs text-sm font-extrabold whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Catat Utang / Piutang</span>
          </button>
        </div>

        <div className="bg-white nb-card rounded-2xl divide-y-2 divide-neutral-200 overflow-hidden">
          {debts.length === 0 ? (
            <div className="p-8 sm:p-10 text-center text-sm font-bold text-neutral-600">
              Tidak ada catatan utang atau piutang.
            </div>
          ) : (
            debts.map((item) => {
              const summary = getDebtPaymentSummary(item);
              const isDebt = item.kind === 'debt';
              const hasPayments = summary.timeline.length > 0;
              const isHistoryOpen = hasPayments && expandedHistoryIds[item.id] === true;
              const dueInfo = getDebtDueStatus(item);
              const showDueAlert =
                !item.isPaid &&
                (dueInfo.status === 'overdue' || dueInfo.status === 'today' || dueInfo.status === 'soon');

              return (
                <div key={item.id} className="p-4 sm:px-6 sm:py-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-lg border-2 border-black flex items-center justify-center text-black shrink-0 ${
                          isDebt ? 'bg-[#FB7185]' : 'bg-[#34D399]'
                        }`}
                      >
                        {isDebt ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownLeft className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-black truncate">
                            {item.personName}
                          </span>
                          <span className="text-neutral-400" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`text-xs font-extrabold shrink-0 ${
                              isDebt ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            {isDebt ? 'Utang Saya' : 'Piutang (Dipinjam)'}
                          </span>
                          {item.isPaid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-extrabold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Lunas
                            </span>
                          ) : (
                            showDueAlert && (
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 ${
                                  dueInfo.status === 'overdue'
                                    ? 'text-rose-600'
                                    : 'text-amber-700'
                                }`}
                              >
                                <AlertTriangle className="w-3 h-3" />
                                <span>{dueInfo.label}</span>
                              </span>
                            )
                          )}
                        </div>
                        <div className="text-xs font-medium text-neutral-600 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>
                            {item.dueDate ? `Jatuh tempo ${formatDateId(item.dueDate)}` : 'Tanpa jatuh tempo'}
                          </span>
                          {item.walletId && walletMap.get(item.walletId) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-black">
                                {isDebt ? 'Masuk ke' : 'Dari dompet'} {walletMap.get(item.walletId)}
                              </span>
                            </>
                          )}
                          {hasPayments && (() => {
                            const latestPay = summary.timeline[summary.timeline.length - 1];
                            const latestTime = resolveDisplayTime(latestPay.time, latestPay.createdAt);
                            return (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums font-bold text-black">
                                  Cicilan terakhir {formatDateId(latestPay.date)}
                                  {latestTime ? ` (${latestTime})` : ''}
                                </span>
                              </>
                            );
                          })()}
                          {item.note && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[260px]">{item.note}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isPaid && (
                        <button
                          type="button"
                          onClick={() => openCicilModal(item)}
                          className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDE047] hover:bg-yellow-300 text-black border-2 border-black nb-shadow-xs text-xs font-extrabold whitespace-nowrap"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>{isDebt ? 'Bayar Cicilan' : 'Terima Cicilan'}</span>
                        </button>
                      )}

                      {hasPayments && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryIds((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          aria-expanded={isHistoryOpen}
                          className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 border-black bg-white text-black hover:bg-[#FDE047] hover:text-black nb-shadow-xs text-xs font-bold whitespace-nowrap"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Riwayat ({summary.timeline.length})</span>
                          {isHistoryOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setConfirmAction({ kind: 'toggle-debt', debt: item })}
                        className={`btn-press px-3 py-1.5 rounded-lg border-2 border-black nb-shadow-xs text-xs font-extrabold whitespace-nowrap ${
                          item.isPaid
                            ? 'bg-neutral-200 text-black hover:bg-neutral-300'
                            : 'bg-[#34D399] text-black hover:bg-[#10B981]'
                        }`}
                      >
                        {item.isPaid ? 'Lunas (Batal?)' : 'Tandai Lunas'}
                      </button>

                      <div className="flex items-center gap-0.5 ml-auto md:ml-0">
                        <button
                          type="button"
                          onClick={() => openEditDebtModal(item)}
                          aria-label={`Ubah catatan ${item.personName}`}
                          title="Ubah catatan"
                          className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FDE047] hover:text-black flex items-center justify-center text-neutral-600"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              kind: 'debt',
                              id: item.id,
                              name: item.personName,
                              hasSyncedWallet: Boolean(
                                item.walletId ||
                                  item.transactionId ||
                                  (item.payments || []).some((p) => Boolean(p.walletId || p.transactionId))
                              ),
                            })
                          }
                          aria-label={`Hapus catatan ${item.personName}`}
                          className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Ringkasan Total, Sudah Dibayar, Sisa & Progress */}
                  <div className="rounded-xl bg-neutral-50 border-2 border-black p-3.5 sm:p-4 space-y-2.5">
                    <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-3 text-xs sm:text-sm">
                      <div className="min-w-0 flex min-[380px]:block items-center justify-between">
                        <div className="text-[11px] font-bold text-neutral-700">
                          {isDebt ? 'Total Utang' : 'Total Piutang'}
                        </div>
                        <div className="font-extrabold font-mono tabular-nums text-black truncate min-[380px]:mt-0.5">
                          {formatRupiah(summary.totalAmount, hideBalances)}
                        </div>
                      </div>
                      <div className="min-w-0 flex min-[380px]:block items-center justify-between">
                        <div className="text-[11px] font-bold text-neutral-700">
                          {isDebt ? 'Sudah Dibayar' : 'Sudah Diterima'}
                        </div>
                        <div className="font-extrabold font-mono tabular-nums text-emerald-700 truncate min-[380px]:mt-0.5">
                          {formatRupiah(summary.paidAmount, hideBalances)}
                        </div>
                      </div>
                      <div className="min-w-0 flex min-[380px]:block items-center justify-between min-[380px]:text-right">
                        <div className="text-[11px] font-bold text-neutral-700">
                          {isDebt ? 'Sisa Utang' : 'Sisa Piutang'}
                        </div>
                        <div
                          className={`font-extrabold font-mono tabular-nums truncate min-[380px]:mt-0.5 ${
                            item.isPaid || summary.remainingAmount === 0
                              ? 'text-neutral-500'
                              : isDebt
                              ? 'text-rose-600'
                              : 'text-amber-700'
                          }`}
                        >
                          {formatRupiah(summary.remainingAmount, hideBalances)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-3 rounded-md border-2 border-black bg-white overflow-hidden">
                        <div
                          className={`h-full border-r-2 border-black transition-[width] duration-300 ease-out ${
                            item.isPaid || summary.progressPct >= 100
                              ? 'bg-[#34D399]'
                              : isDebt
                              ? 'bg-[#FDE047]'
                              : 'bg-[#34D399]'
                          }`}
                          style={{ width: `${summary.progressPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-extrabold font-mono tabular-nums text-black shrink-0">
                        {summary.progressPct}%
                      </span>
                    </div>
                  </div>

                  {/* Riwayat Cicilan */}
                  {isHistoryOpen && (
                    <div className="animate-reveal rounded-xl border-2 border-black bg-white overflow-hidden">
                      <div className="px-4 py-2.5 bg-[#FEF9C3] border-b-2 border-black flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-black">
                        <span>Riwayat Cicilan ({summary.timeline.length}x)</span>
                        <span className="text-neutral-700">Tanggal · Jam · Bayar · Sisa</span>
                      </div>
                      <div className="divide-y-2 divide-neutral-200">
                        {summary.timeline.map((pay, idx) => {
                          const displayTime = resolveDisplayTime(pay.time, pay.createdAt);
                          return (
                            <div
                              key={pay.id}
                              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 text-xs hover:bg-[#FEF9C3]/40 transition-colors"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                                  <span className="font-extrabold text-black">
                                    Cicilan #{idx + 1}
                                  </span>
                                  <span className="text-neutral-400" aria-hidden="true">·</span>
                                  <span className="text-neutral-700 font-semibold">
                                    {formatDateId(pay.date)}
                                  </span>
                                  <span className="text-neutral-400" aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-black">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span>{displayTime || '00:00'}</span>
                                  </span>
                                  {pay.walletId && walletMap.get(pay.walletId) && (
                                    <>
                                      <span className="text-neutral-400" aria-hidden="true">·</span>
                                      <span className="text-neutral-600 font-semibold">
                                        {walletMap.get(pay.walletId)}
                                      </span>
                                    </>
                                  )}
                                </div>
                                {pay.note && (
                                  <div className="text-[11px] font-medium text-neutral-600 truncate">
                                    {pay.note}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-1 sm:pt-0 border-t-2 border-neutral-200 sm:border-0">
                                <div className="sm:text-right tabular-nums flex sm:block items-center gap-3">
                                  <div className="font-extrabold font-mono text-emerald-700">
                                    {isDebt ? 'Bayar' : 'Terima'}{' '}
                                    {formatRupiah(pay.amount, hideBalances)}
                                  </div>
                                  <div className="text-[11px] font-bold font-mono text-neutral-600">
                                    Sisa {formatRupiah(pay.remainingAfter, hideBalances)}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({
                                      kind: 'debt-payment',
                                      debtId: item.id,
                                      paymentId: pay.id,
                                      label: `${formatDateId(pay.date)}${
                                        displayTime ? ` pukul ${displayTime}` : ''
                                      } sebesar ${formatRupiah(pay.amount, hideBalances)}`,
                                    })
                                  }
                                  aria-label={`Hapus cicilan ${formatDateId(pay.date)}`}
                                  className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-600 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Cicil / Bayar Cicilan Modal */}
      {payingDebt && payingDebtSummary && (
        <ModalPortal onClose={() => setPayingDebt(null)}>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setPayingDebt(null);
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cicil-modal-title"
          >
            <div className="animate-modal-panel w-full max-w-md bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#FDE047] text-black shrink-0">
                <div className="min-w-0 pr-2">
                  <h2 id="cicil-modal-title" className="text-lg font-display font-extrabold text-black">
                    {payingDebt.kind === 'debt' ? 'Bayar Cicilan Utang' : 'Terima Cicilan Piutang'}
                  </h2>
                  <p className="text-xs font-bold text-black/80 mt-0.5 truncate">{payingDebt.personName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPayingDebt(null)}
                  aria-label="Tutup modal cicilan"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-neutral-100 text-black flex items-center justify-center shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitCicil} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-neutral-50 border-2 border-black p-3 text-xs sm:text-sm">
                  <div>
                    <div className="text-[11px] font-bold text-neutral-700">Total Awal</div>
                    <div className="font-extrabold font-mono tabular-nums text-black mt-0.5">
                      {formatRupiah(payingDebtSummary.totalAmount, hideBalances)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-neutral-700">Terbayar</div>
                    <div className="font-extrabold font-mono tabular-nums text-emerald-700 mt-0.5">
                      {formatRupiah(payingDebtSummary.paidAmount, hideBalances)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-neutral-700">Sisa Saat Ini</div>
                    <div className="font-extrabold font-mono tabular-nums text-rose-600 mt-0.5">
                      {formatRupiah(payingDebtSummary.remainingAmount, hideBalances)}
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="cicil-amt" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nominal Cicilan (Rp)
                  </label>
                  <CurrencyInput
                    id="cicil-amt"
                    value={cicilAmount}
                    onValueChange={setCicilAmount}
                    className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB]"
                    required
                  />
                  {payingDebtSummary.remainingAmount > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {[
                        { label: '25%', value: Math.max(1, Math.round(payingDebtSummary.remainingAmount * 0.25)) },
                        { label: '50%', value: Math.max(1, Math.round(payingDebtSummary.remainingAmount * 0.5)) },
                        { label: 'Lunasi Sisa', value: payingDebtSummary.remainingAmount },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setCicilAmount(String(preset.value))}
                          className="btn-press px-2.5 py-1 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] hover:text-black text-[11px] font-bold text-black"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-neutral-700 tabular-nums">
                    <span>
                      Sisa setelah bayar:{' '}
                      <strong className={projectedRemaining === 0 ? 'text-emerald-700' : 'text-black'}>
                        {projectedRemaining === 0
                          ? 'Rp 0 (Langsung Lunas)'
                          : formatRupiah(projectedRemaining, hideBalances)}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cicil-date" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Tanggal Bayar
                    </label>
                    <input
                      id="cicil-date"
                      type="date"
                      value={cicilDate}
                      onChange={(e) => setCicilDate(e.target.value)}
                      className="w-full h-11 px-3 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="cicil-time" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Jam Bayar
                    </label>
                    <input
                      id="cicil-time"
                      type="time"
                      value={cicilTime}
                      onChange={(e) => setCicilTime(e.target.value)}
                      className="w-full h-11 px-3 text-sm font-bold font-mono text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-neutral-50 border-2 border-black px-3 py-2 text-xs font-semibold text-neutral-700">
                  <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="tabular-nums">
                    Waktu transaksi tercatat:{' '}
                    <strong className="text-black font-mono">
                      {formatDateId(cicilDate)} · {cicilTime || getCurrentTimeHHMM()}
                    </strong>
                  </span>
                </div>

                <div>
                  <label htmlFor="cicil-wallet" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    {payingDebt.kind === 'debt'
                      ? 'Ambil dari Dompet (Tersinkronisasi)'
                      : 'Masukkan ke Dompet (Tersinkronisasi)'}
                  </label>
                  <select
                    id="cicil-wallet"
                    value={cicilWalletId}
                    onChange={(e) => setCicilWalletId(e.target.value)}
                    className="w-full h-11 px-3 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                  >
                    <option value="">Jangan ubah saldo dompet</option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.balance, hideBalances)})
                      </option>
                    ))}
                  </select>
                </div>

                {showCicilOverdraftWarning && selectedCicilWallet && (
                  <div
                    role="status"
                    className="animate-reveal flex items-start gap-2.5 rounded-xl border-2 border-black bg-[#FDE047] px-3.5 py-2.5 text-xs font-semibold text-black nb-shadow-xs"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-black" />
                    <div className="leading-relaxed">
                      Saldo <strong>{selectedCicilWallet.name}</strong> saat ini{' '}
                      <span className="font-mono font-extrabold">
                        {formatRupiah(selectedCicilWallet.balance, hideBalances)}
                      </span>
                      , lebih kecil dari nominal cicilan Anda.
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="cicil-note" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Catatan Cicilan (Opsional)
                  </label>
                  <input
                    id="cicil-note"
                    type="text"
                    maxLength={200}
                    placeholder="Contoh: Transfer BCA cicilan ke-1"
                    value={cicilNote}
                    onChange={(e) => setCicilNote(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setPayingDebt(null)}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    Simpan Cicilan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Add / Edit Bill Modal */}
      {billModalOpen && (
        <ModalPortal
          onClose={() => {
            setBillModalOpen(false);
            setEditingBill(null);
          }}
        >
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setBillModalOpen(false);
                setEditingBill(null);
              }
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
          >
            <div className="animate-modal-panel w-full max-w-md bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#C4B5FD] text-black shrink-0">
                <h2 className="text-lg font-display font-extrabold text-black">
                  {editingBill ? 'Ubah Tagihan Rutin' : 'Tambah Tagihan Rutin'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setBillModalOpen(false);
                    setEditingBill(null);
                  }}
                  aria-label="Tutup modal tagihan"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-black flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleBillSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label htmlFor="bill-name" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nama Tagihan
                  </label>
                  <input
                    id="bill-name"
                    type="text"
                    maxLength={80}
                    placeholder="Contoh: PDAM, Iuran Komplek"
                    value={billName}
                    onChange={(e) => setBillName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="bill-amt" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Nominal (Rp)
                    </label>
                    <CurrencyInput
                      id="bill-amt"
                      value={billAmount}
                      onValueChange={setBillAmount}
                      className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="bill-day" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Tanggal Jatuh Tempo
                    </label>
                    <input
                      id="bill-day"
                      type="number"
                      min="1"
                      max="31"
                      value={billDueDay}
                      onChange={(e) => setBillDueDay(e.target.value)}
                      className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="bill-cat" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Kategori
                    </label>
                    <select
                      id="bill-cat"
                      value={billCategoryId}
                      onChange={(e) => setBillCategoryId(e.target.value)}
                      className="w-full h-11 px-3 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                    >
                      {expenseCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="bill-wal" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Dompet Pembayar
                    </label>
                    <select
                      id="bill-wal"
                      value={billWalletId}
                      onChange={(e) => setBillWalletId(e.target.value)}
                      className="w-full h-11 px-3 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                    >
                      {wallets.length === 0 ? (
                        <option value="wal-default">Dompet Default</option>
                      ) : (
                        wallets.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBillModalOpen(false);
                      setEditingBill(null);
                    }}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    {editingBill ? 'Simpan Perubahan' : 'Simpan Tagihan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Add / Edit Debt Modal */}
      {debtModalOpen && (
        <ModalPortal
          onClose={() => {
            setDebtModalOpen(false);
            setEditingDebt(null);
          }}
        >
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setDebtModalOpen(false);
                setEditingDebt(null);
              }
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
          >
            <div className="animate-modal-panel w-full max-w-md bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#FDE047] text-black shrink-0">
                <h2 className="text-lg font-display font-extrabold text-black">
                  {editingDebt ? 'Ubah Catatan Utang / Piutang' : 'Catat Utang / Piutang'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setDebtModalOpen(false);
                    setEditingDebt(null);
                  }}
                  aria-label="Tutup modal utang"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-neutral-100 text-black flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleDebtSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 border-2 border-black rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDebtKind('debt')}
                    className={`py-2 rounded-lg text-xs font-extrabold transition-colors ${
                      debtKind === 'debt'
                        ? 'bg-[#FB7185] text-black border-2 border-black'
                        : 'text-neutral-700 border-2 border-transparent'
                    }`}
                  >
                    Utang Saya
                  </button>
                  <button
                    type="button"
                    onClick={() => setDebtKind('receivable')}
                    className={`py-2 rounded-lg text-xs font-extrabold transition-colors ${
                      debtKind === 'receivable'
                        ? 'bg-[#34D399] text-black border-2 border-black'
                        : 'text-neutral-700 border-2 border-transparent'
                    }`}
                  >
                    Piutang (Orang Pinjam)
                  </button>
                </div>
                <div>
                  <label htmlFor="debt-person" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nama Pihak / Keterangan
                  </label>
                  <input
                    id="debt-person"
                    type="text"
                    maxLength={80}
                    placeholder="Contoh: Budi Santoso"
                    value={debtPerson}
                    onChange={(e) => setDebtPerson(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="debt-amt" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Nominal Total (Rp)
                    </label>
                    <CurrencyInput
                      id="debt-amt"
                      value={debtAmount}
                      onValueChange={setDebtAmount}
                      className="w-full h-11 px-3.5 text-base font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="debt-due" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700">
                        Jatuh Tempo (Opsional)
                      </label>
                    </div>
                    <input
                      id="debt-due"
                      type="date"
                      disabled={!debtHasDueDate}
                      value={debtHasDueDate ? debtDueDate : ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDebtDueDate(val);
                        setDebtHasDueDate(Boolean(val));
                      }}
                      className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl disabled:opacity-45 disabled:bg-neutral-100"
                    />
                    <label className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-neutral-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!debtHasDueDate}
                        onChange={(e) => {
                          const noDue = e.target.checked;
                          setDebtHasDueDate(!noDue);
                          if (!noDue && !debtDueDate) {
                            setDebtDueDate(getTodayIsoDate());
                          }
                        }}
                        className="w-4 h-4 accent-black rounded border-2 border-black cursor-pointer"
                      />
                      <span>Tanpa tanggal jatuh tempo</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label htmlFor="debt-wallet" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    {debtKind === 'debt'
                      ? 'Masuk ke Dompet (Tersinkronisasi)'
                      : 'Ambil dari Dompet (Tersinkronisasi)'}
                  </label>
                  <select
                    id="debt-wallet"
                    value={debtWalletId}
                    onChange={(e) => setDebtWalletId(e.target.value)}
                    className="w-full h-11 px-3 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                  >
                    <option value="">Catatan saja (jangan ubah saldo dompet)</option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.balance, hideBalances)})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] font-medium text-neutral-600">
                    {debtWalletId
                      ? debtKind === 'debt'
                        ? 'Nominal pinjaman otomatis menambah saldo dompet terpilih dan tercatat di riwayat transaksi.'
                        : 'Nominal pinjaman otomatis mengurangi saldo dompet terpilih dan tercatat di riwayat transaksi.'
                      : 'Hanya mencatat pengingat utang/piutang tanpa memengaruhi saldo dompet.'}
                  </p>
                </div>
                {showDebtOverdraftWarning && selectedDebtWallet && (
                  <div
                    role="status"
                    className="animate-reveal flex items-start gap-2.5 rounded-xl border-2 border-black bg-[#FDE047] px-3.5 py-2.5 text-xs font-semibold text-black nb-shadow-xs"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-black" />
                    <div className="leading-relaxed">
                      Saldo <strong>{selectedDebtWallet.name}</strong> saat ini{' '}
                      <span className="font-mono font-extrabold">
                        {formatRupiah(selectedDebtWallet.balance, hideBalances)}
                      </span>
                      , lebih kecil dari nominal yang dipinjamkan.
                    </div>
                  </div>
                )}
                <div>
                  <label htmlFor="debt-note" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Catatan (Opsional)
                  </label>
                  <input
                    id="debt-note"
                    type="text"
                    maxLength={200}
                    value={debtNote}
                    onChange={(e) => setDebtNote(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDebtModalOpen(false);
                      setEditingDebt(null);
                    }}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    {editingDebt ? 'Simpan Perubahan' : 'Simpan Catatan'}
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
          confirmAction?.kind === 'save-bill'
            ? confirmAction.editId
              ? 'Simpan Perubahan Tagihan?'
              : 'Tambah Tagihan Rutin?'
            : confirmAction?.kind === 'pay-bill'
            ? 'Catat Pembayaran Tagihan?'
            : confirmAction?.kind === 'save-debt'
            ? confirmAction.editId
              ? 'Simpan Perubahan Utang/Piutang?'
              : 'Simpan Catatan Utang/Piutang?'
            : confirmAction?.debt.isPaid
            ? 'Batalkan Status Lunas?'
            : 'Tandai Sudah Lunas?'
        }
        description={
          confirmAction
            ? confirmAction.kind === 'save-bill'
              ? `${confirmAction.editId ? 'Perbarui' : 'Simpan'} pengingat tagihan "${
                  confirmAction.name
                }" sebesar ${formatRupiah(confirmAction.amount, hideBalances)} setiap tanggal ${
                  confirmAction.dueDay
                }?`
              : confirmAction.kind === 'pay-bill'
              ? `Bayar tagihan "${confirmAction.bill.name}" sebesar ${formatRupiah(
                  confirmAction.bill.amount,
                  hideBalances
                )} dari dompet ${walletMap.get(confirmAction.bill.walletId) ?? '-'}? Transaksi pengeluaran akan dicatat otomatis.`
              : confirmAction.kind === 'save-debt'
              ? `${confirmAction.editId ? 'Perbarui' : 'Catat'} ${
                  confirmAction.debtKind === 'debt' ? 'utang' : 'piutang'
                } atas nama "${confirmAction.personName}" sebesar ${formatRupiah(
                  confirmAction.amount,
                  hideBalances
                )}${
                  confirmAction.walletId && walletMap.get(confirmAction.walletId)
                    ? ` (tersinkronisasi ${
                        confirmAction.debtKind === 'debt' ? 'masuk ke' : 'diambil dari'
                      } dompet ${walletMap.get(confirmAction.walletId)})`
                    : ' (tanpa ubah saldo dompet)'
                }?`
              : `${
                  confirmAction.debt.isPaid
                    ? 'Kembalikan status catatan'
                    : 'Tandai lunas catatan'
                } atas nama "${confirmAction.debt.personName}" sebesar ${formatRupiah(
                  confirmAction.debt.amount,
                  hideBalances
                )}?`
            : ''
        }
        confirmLabel={
          confirmAction?.kind === 'pay-bill'
            ? 'Ya, Catat Bayar'
            : confirmAction?.kind === 'toggle-debt'
            ? 'Ya, Ubah Status'
            : 'Ya, Simpan'
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeConfirmedAction}
      />

      <ConfirmDialog
        isOpen={confirmDelete !== null}
        title={
          confirmDelete?.kind === 'bill'
            ? 'Hapus Tagihan Rutin?'
            : confirmDelete?.kind === 'debt-payment'
            ? 'Hapus Riwayat Cicilan?'
            : 'Hapus Catatan Utang/Piutang?'
        }
        description={
          confirmDelete
            ? confirmDelete.kind === 'bill'
              ? `Anda yakin ingin menghapus pengingat tagihan "${confirmDelete.name}"?`
              : confirmDelete.kind === 'debt-payment'
              ? `Hapus catatan cicilan tanggal ${confirmDelete.label}? Sisa utang/piutang akan dihitung ulang dan transaksi dompet terkait (jika ada) akan dibatalkan otomatis.`
              : confirmDelete.hasSyncedWallet
              ? `Anda yakin ingin menghapus catatan utang/piutang atas nama "${confirmDelete.name}"? Saldo dompet dan transaksi yang tersinkronisasi akan disesuaikan otomatis.`
              : `Anda yakin ingin menghapus catatan utang/piutang atas nama "${confirmDelete.name}" beserta riwayat cicilannya?`
            : ''
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === 'bill') {
            onDeleteBill(confirmDelete.id);
          } else if (confirmDelete.kind === 'debt-payment') {
            onDeleteDebtPayment(confirmDelete.debtId, confirmDelete.paymentId);
          } else {
            onDeleteDebt(confirmDelete.id);
          }
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
