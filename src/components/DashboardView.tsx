import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ListOrdered,
  PieChart,
  Plus,
  ScanLine,
  UserCog,
  Wallet as WalletIcon,
  WalletCards,
} from 'lucide-react';
import { AuthUser, isGuestUser } from '../utils/auth';
import {
  Budget,
  Category,
  DebtRecord,
  RecurringBill,
  SavingsGoal,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/finance';
import {
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeDailyCashflow,
  computeMonthlySummary,
  computeTotalBalance,
  filterTransactions,
  formatMonthLabel,
  formatRupiah,
  getBillDueStatus,
  getDebtDueStatus,
  getRelativeDateLabel,
  maskAccountNumber,
  resolveDisplayTime,
} from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';
import { CashflowBarChart, CategoryDonutChart } from './Charts';
import { ConfirmDialog } from './ConfirmDialog';
import { UserAvatar } from './UserAvatar';

interface DashboardViewProps {
  user: AuthUser;
  onOpenProfile: () => void;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  bills: RecurringBill[];
  debts?: DebtRecord[];
  selectedMonth: string;
  onChangeMonth: (delta: number) => void;
  hideBalances: boolean;
  onTogglePrivacy: () => void;
  onOpenNewTx: (defaultType?: TransactionType) => void;
  onOpenReceiptScanner?: () => void;
  onEditTx: (tx: Transaction) => void;
  onNavigate: (tab: 'transactions' | 'wallets' | 'budgets' | 'bills' | 'reports') => void;
  onPayBill: (billId: string) => void;
}

export function DashboardView({
  user,
  onOpenProfile,
  wallets,
  categories,
  transactions,
  budgets,
  goals,
  bills,
  debts = [],
  selectedMonth,
  onChangeMonth,
  hideBalances,
  onTogglePrivacy,
  onOpenNewTx,
  onOpenReceiptScanner,
  onEditTx,
  onNavigate,
  onPayBill,
}: DashboardViewProps) {
  const [confirmPayBill, setConfirmPayBill] = useState<RecurringBill | null>(null);
  const accStorageKey = `anggafinance_hide_acc_${user.id}`;
  const [hideAccountNumber, setHideAccountNumber] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(accStorageKey) === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleAccountNumber = () => {
    setHideAccountNumber((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(accStorageKey, String(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  const hasAnyAccountNumber = wallets.some((w) => Boolean(w.accountNumber?.trim()));
  const totalBalance = computeTotalBalance(wallets);
  const summary = computeMonthlySummary(transactions, selectedMonth);
  const dailyCashflow = computeDailyCashflow(transactions, selectedMonth);
  const expenseBreakdown = computeCategoryBreakdown(
    transactions,
    categories,
    selectedMonth,
    'expense'
  );
  const budgetStatuses = computeBudgetStatuses(budgets, transactions, categories, selectedMonth);

  const recentTransactions = filterTransactions(transactions, {
    monthKey: selectedMonth,
  }).slice(0, 5);

  const groupedRecent: Array<{ date: string; label: string; items: Transaction[] }> = [];
  for (const tx of recentTransactions) {
    const existing = groupedRecent.find((g) => g.date === tx.date);
    if (existing) {
      existing.items.push(tx);
    } else {
      groupedRecent.push({
        date: tx.date,
        label: getRelativeDateLabel(tx.date),
        items: [tx],
      });
    }
  }

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const unpaidBills = bills.filter((b) => b.lastPaidMonth !== selectedMonth);
  const topGoal = goals[0];

  const urgentBillCount = unpaidBills.filter((b) => {
    const s = getBillDueStatus(b, selectedMonth).status;
    return s === 'overdue' || s === 'today' || s === 'soon';
  }).length;
  const urgentDebtCount = debts.filter((d) => {
    const s = getDebtDueStatus(d).status;
    return s === 'overdue' || s === 'today' || s === 'soon';
  }).length;
  const totalUrgentDue = urgentBillCount + urgentDebtCount;

  return (
    <div className="space-y-6 lg:space-y-7">
      {/* User Profile Bar on Dashboard */}
      <section
        aria-label="Profil Pengguna"
        className="bg-white nb-card-sm rounded-2xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <UserAvatar
            name={user.name}
            avatarUrl={user.avatarUrl}
            className="w-11 h-11 rounded-xl text-sm"
          />
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-display font-extrabold text-black truncate">
              Halo, {user.name}
            </div>
            <div className="text-xs font-semibold text-neutral-600 truncate mt-0.5">
              {isGuestUser(user) ? 'Mode Tamu · Tersimpan di Perangkat Ini' : 'Akun Google Aktif'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="btn-press h-9 inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 rounded-xl border-2 border-black bg-[#FDE047] hover:bg-yellow-300 text-black nb-shadow-xs text-xs font-extrabold whitespace-nowrap shrink-0"
        >
          <UserCog className="w-4 h-4" />
          <span className="sm:hidden">Pengaturan</span>
          <span className="hidden sm:inline">Pengaturan Akun</span>
        </button>
      </section>

      {/* Catatan Hero Summary Card */}
      <section
        aria-label="Ringkasan Saldo Utama"
        className="rounded-2xl bg-[#34D399] text-black nb-card p-5 sm:p-6 lg:p-7 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 md:gap-6">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-black">
                Total Saldo Keseluruhan
              </span>
              <button
                type="button"
                onClick={onTogglePrivacy}
                aria-label={hideBalances ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
                className="btn-press h-7 inline-flex items-center gap-1.5 px-2.5 rounded-lg bg-white hover:bg-[#FDE047] text-black border-2 border-black nb-shadow-xs text-xs font-bold"
              >
                {hideBalances ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{hideBalances ? 'Tersembunyi' : 'Sembunyikan'}</span>
              </button>
            </div>

            <div className="text-3xl sm:text-4xl lg:text-[42px] leading-tight font-extrabold tracking-[0.01em] tabular-nums font-mono text-black break-words">
              {formatRupiah(totalBalance, hideBalances)}
            </div>

            <div className="flex lg:hidden items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onChangeMonth(-1)}
                aria-label="Bulan sebelumnya (mobile)"
                className="btn-press w-9 h-9 rounded-lg bg-white hover:bg-[#FDE047] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="h-9 inline-flex items-center justify-center text-xs sm:text-sm font-extrabold font-mono min-w-[132px] bg-white text-black border-2 border-black rounded-lg px-3">
                {formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                onClick={() => onChangeMonth(1)}
                aria-label="Bulan berikutnya (mobile)"
                className="btn-press w-9 h-9 rounded-lg bg-white hover:bg-[#FDE047] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenNewTx('expense')}
              className="btn-press h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#FDE047] hover:bg-yellow-300 text-black border-2 border-black nb-shadow-sm font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Catat Transaksi</span>
            </button>
            {onOpenReceiptScanner && (
              <button
                type="button"
                onClick={onOpenReceiptScanner}
                className="btn-press h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#38BDF8] hover:bg-sky-300 text-black border-2 border-black nb-shadow-sm font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0"
              >
                <ScanLine className="w-4 h-4" />
                <span>Scan Struk</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenNewTx('transfer')}
              className="btn-press h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-white hover:bg-neutral-100 text-black border-2 border-black nb-shadow-sm font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Transfer</span>
            </button>
          </div>
        </div>

        {/* Monthly Cashflow Metrics Strip */}
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t-2 border-black items-stretch">
          <div className="rounded-xl bg-white text-black border-2 border-black nb-shadow-xs p-3.5 min-w-0 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-700">
              <ArrowDownLeft className="w-4 h-4 text-emerald-700 shrink-0 stroke-[2.5]" />
              <span className="truncate">Pemasukan</span>
            </div>
            <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums mt-1.5 truncate">
              {formatRupiah(summary.income, hideBalances)}
            </div>
          </div>
          <div className="rounded-xl bg-white text-black border-2 border-black nb-shadow-xs p-3.5 min-w-0 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-700">
              <ArrowUpRight className="w-4 h-4 text-rose-600 shrink-0 stroke-[2.5]" />
              <span className="truncate">Pengeluaran</span>
            </div>
            <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums mt-1.5 truncate">
              {formatRupiah(summary.expense, hideBalances)}
            </div>
          </div>
          <div className="min-[380px]:col-span-2 sm:col-span-1 rounded-xl bg-[#FDE047] text-black border-2 border-black nb-shadow-xs p-3.5 min-w-0 flex sm:flex-col items-center sm:items-stretch justify-between gap-2">
            <div className="text-xs font-bold text-black whitespace-nowrap">Selisih Bersih</div>
            <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums sm:mt-1.5 truncate">
              {summary.net >= 0 ? '+' : ''}
              {formatRupiah(summary.net, hideBalances)}
            </div>
          </div>
        </div>
      </section>

      {/* Dompet & Rekening Strip */}
      <section aria-label="Dompet dan Rekening" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#38BDF8] text-black border-2 border-black flex items-center justify-center shrink-0">
              <WalletIcon className="w-4 h-4" />
            </span>
            <h2 className="text-base font-display font-extrabold text-black">Dompet &amp; Rekening</h2>
          </div>
          <div className="flex items-center gap-2">
            {hasAnyAccountNumber && (
              <button
                type="button"
                onClick={handleToggleAccountNumber}
                aria-label={
                  hideAccountNumber
                    ? 'Tampilkan nomor rekening tersamar di Beranda'
                    : 'Sembunyikan nomor rekening di Beranda'
                }
                className="btn-press h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-[11px] font-bold text-black"
              >
                {hideAccountNumber ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>{hideAccountNumber ? 'No. Rek: Tersembunyi' : 'No. Rek: Tersamar'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('wallets')}
              className="btn-press h-8 inline-flex items-center px-3 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-xs font-bold text-black nb-shadow-xs whitespace-nowrap"
            >
              Kelola Dompet
            </button>
          </div>
        </div>
        {wallets.length === 0 ? (
          <div className="bg-white nb-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-display font-extrabold text-black">Belum ada dompet atau rekening</h3>
              <p className="text-xs font-medium text-neutral-600 mt-1">
                Tambahkan dompet tunai, rekening bank, atau e-wallet Anda untuk mulai memantau saldo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('wallets')}
              className="btn-press h-10 inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-xs font-extrabold whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Dompet</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            {wallets.map((wallet) => {
              const maskedAcc =
                wallet.accountNumber && !hideAccountNumber && !hideBalances
                  ? maskAccountNumber(wallet.accountNumber)
                  : '';
              return (
                <button
                  key={wallet.id}
                  type="button"
                  onClick={() => onNavigate('wallets')}
                  className="interactive-card text-left bg-white nb-card-sm rounded-2xl p-4 sm:p-5 h-full flex items-center gap-3.5"
                >
                  <span
                    className="w-10 h-10 rounded-xl border-2 border-black flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: wallet.color }}
                  >
                    <CategoryIcon icon={wallet.icon} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-black truncate">{wallet.name}</div>
                    <div className="text-xs font-medium text-neutral-600 mt-0.5 truncate">
                      {wallet.type === 'bank'
                        ? 'Rekening Bank'
                        : wallet.type === 'ewallet'
                        ? 'Dompet Digital'
                        : wallet.type === 'savings'
                        ? 'Tabungan'
                        : 'Tunai'}
                      {maskedAcc ? ` · ${maskedAcc}` : ''}
                    </div>
                    <div className="text-base sm:text-lg font-extrabold font-mono text-black tabular-nums mt-1.5 truncate">
                      {formatRupiah(wallet.balance, hideBalances)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white nb-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#34D399] text-black border-2 border-black flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-display font-extrabold text-black">
                  Arus Kas {formatMonthLabel(selectedMonth)}
                </h2>
                <p className="text-xs font-medium text-neutral-600 mt-0.5">
                  Perbandingan pemasukan dan pengeluaran per periode tanggal
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold text-black">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#10B981] border border-black" aria-hidden="true" />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#FB7185] border border-black" aria-hidden="true" />
                Pengeluaran
              </span>
            </div>
          </div>
          <CashflowBarChart data={dailyCashflow} hideBalances={hideBalances} />
        </section>

        <section className="lg:col-span-5 bg-white nb-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#FB7185] text-black border-2 border-black flex items-center justify-center shrink-0">
                <PieChart className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-display font-extrabold text-black">Pengeluaran per Kategori</h2>
                <p className="text-xs font-medium text-neutral-600 mt-0.5">Distribusi belanja bulan ini</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="btn-press h-8 inline-flex items-center px-3 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-xs font-bold text-black nb-shadow-xs whitespace-nowrap shrink-0"
            >
              Detail
            </button>
          </div>
          <CategoryDonutChart
            items={expenseBreakdown}
            totalAmount={summary.expense}
            hideBalances={hideBalances}
          />
        </section>
      </div>

      {/* Bottom Row: Recent Transactions & Budget/Bill Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <section className="lg:col-span-7 bg-white nb-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-[#FDE047] text-black border-2 border-black flex items-center justify-center shrink-0">
                <ListOrdered className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-display font-extrabold text-black truncate">Transaksi Terbaru</h2>
                <p className="text-xs font-medium text-neutral-600 mt-0.5 truncate">5 transaksi terakhir · Klik untuk ubah</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="btn-press h-8 inline-flex items-center px-3 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-xs font-bold text-black nb-shadow-xs whitespace-nowrap shrink-0"
            >
              Lihat Semua
            </button>
          </div>

          {groupedRecent.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-medium text-neutral-600">
                Belum ada transaksi tercatat di bulan {formatMonthLabel(selectedMonth)}.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenNewTx('expense')}
                  className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold"
                >
                  <Plus className="w-4 h-4" />
                  Catat Transaksi Pertama
                </button>
                {onOpenReceiptScanner && (
                  <button
                    type="button"
                    onClick={onOpenReceiptScanner}
                    className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FDE047] hover:bg-yellow-300 text-black border-2 border-black nb-shadow-xs text-sm font-extrabold"
                  >
                    <ScanLine className="w-4 h-4" />
                    Scan Struk
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {groupedRecent.map((group) => (
                <div key={group.date}>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-600 mb-1.5 px-1">
                    {group.label}
                  </div>
                  <div className="divide-y-2 divide-neutral-200 border-t-2 border-b-2 border-black">
                    {group.items.map((tx) => {
                      const cat = categoryMap.get(tx.categoryId);
                      const wallet = walletMap.get(tx.walletId);
                      const toWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : undefined;
                      const isIncome = tx.type === 'income';
                      const isTransfer = tx.type === 'transfer';

                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => onEditTx(tx)}
                          className="w-full flex items-center justify-between gap-3 py-3 px-2.5 hover:bg-[#FEF9C3]/60 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-9 h-9 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                              style={{
                                backgroundColor: isTransfer
                                  ? '#0284C7'
                                  : cat?.color ?? '#64748B',
                              }}
                            >
                              <CategoryIcon
                                icon={isTransfer ? 'arrow-left-right' : cat?.icon ?? 'more-horizontal'}
                                className="w-4 h-4"
                              />
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-black truncate">
                                {tx.note || (isTransfer ? 'Transfer Antar Dompet' : cat?.name ?? 'Transaksi')}
                              </div>
                              <div className="text-xs font-medium text-neutral-600 truncate mt-0.5">
                                {resolveDisplayTime(tx.time, tx.createdAt)
                                  ? `${resolveDisplayTime(tx.time, tx.createdAt)} · `
                                  : ''}
                                {isTransfer
                                  ? `${wallet?.name ?? '-'} → ${toWallet?.name ?? '-'}`
                                  : `${cat?.name ?? 'Lainnya'} · ${wallet?.name ?? '-'}`}
                              </div>
                            </div>
                          </div>
                          <div
                            className={`text-sm sm:text-[15px] font-extrabold font-mono tabular-nums text-right shrink-0 ${
                              isIncome
                                ? 'text-emerald-700'
                                : isTransfer
                                ? 'text-sky-700'
                                : 'text-rose-600'
                            }`}
                          >
                            {isIncome ? '+' : isTransfer ? '' : '-'}
                            {formatRupiah(tx.amount, hideBalances)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-5 lg:space-y-6">
          {/* Budget Snapshot */}
          <section className="bg-white nb-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#C4B5FD] text-black border-2 border-black flex items-center justify-center shrink-0">
                  <WalletCards className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-display font-extrabold text-black">Pantau Anggaran</h2>
                  <p className="text-xs font-medium text-neutral-600 mt-0.5">Batas belanja kategori bulan ini</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="btn-press h-8 inline-flex items-center px-3 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-xs font-bold text-black nb-shadow-xs whitespace-nowrap shrink-0"
              >
                Atur
              </button>
            </div>

            {budgetStatuses.length === 0 ? (
              <p className="text-sm font-medium text-neutral-600 py-6 text-center">
                Belum ada anggaran untuk bulan ini.
              </p>
            ) : (
              <div className="space-y-4">
                {budgetStatuses.slice(0, 4).map((b) => {
                  const barWidth = Math.min(100, b.percentage);
                  const barColor =
                    b.status === 'exceeded'
                      ? 'bg-[#FB7185]'
                      : b.status === 'warning'
                      ? 'bg-[#FDE047]'
                      : 'bg-[#34D399]';
                  const statusLabel =
                    b.status === 'exceeded'
                      ? 'Melebihi Batas'
                      : b.status === 'warning'
                      ? 'Hampir Habis'
                      : 'Aman';

                  return (
                    <div key={b.budget.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-black truncate">{b.categoryName}</span>
                        <span
                          className={`font-extrabold shrink-0 ${
                            b.status === 'exceeded'
                              ? 'text-rose-600'
                              : b.status === 'warning'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {statusLabel} ({b.percentage}%)
                        </span>
                      </div>
                      <div className="h-3 rounded-md border-2 border-black bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full border-r-2 border-black transition-[width] duration-300 ease-out ${barColor}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs font-semibold text-neutral-700 font-mono tabular-nums">
                        <span>Terpakai {formatRupiah(b.spent, hideBalances)}</span>
                        <span>Batas {formatRupiah(b.budget.limit, hideBalances)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Unpaid Bills / Top Goal */}
          <section className="bg-white nb-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#FDE047] text-black border-2 border-black flex items-center justify-center shrink-0">
                  <CalendarClock className="w-4 h-4" />
                </span>
                <h2 className="text-base font-display font-extrabold text-black truncate">Tagihan &amp; Target</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('bills')}
                className="btn-press h-8 inline-flex items-center px-3 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-xs font-bold text-black nb-shadow-xs whitespace-nowrap shrink-0"
              >
                Lihat Tagihan
              </button>
            </div>

            {totalUrgentDue > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('bills')}
                className="btn-press w-full flex items-center justify-between gap-2 rounded-xl nb-card-sm bg-[#FDE047] px-3 py-2.5 text-left text-xs text-black hover:bg-yellow-300 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 font-extrabold min-w-0">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-black" />
                  <span className="truncate">
                    {totalUrgentDue} tagihan / utang jatuh tempo atau mendekati tenggat
                  </span>
                </span>
                <span className="font-extrabold shrink-0 underline">Cek</span>
              </button>
            )}

            {bills.length === 0 ? (
              <p className="text-xs font-medium text-neutral-600">
                Belum ada pengingat tagihan rutin yang ditambahkan.
              </p>
            ) : unpaidBills.length > 0 ? (
              <div className="divide-y-2 divide-neutral-200 border-t-2 border-black">
                {unpaidBills.slice(0, 2).map((bill) => {
                  const billCat = categoryMap.get(bill.categoryId);
                  const dueInfo = getBillDueStatus(bill, selectedMonth);
                  const isUrgent =
                    dueInfo.status === 'overdue' || dueInfo.status === 'today' || dueInfo.status === 'soon';
                  return (
                    <div key={bill.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: billCat?.color ?? '#7C3AED' }}
                        >
                          <CategoryIcon icon={billCat?.icon ?? 'zap'} className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-black truncate">
                              {bill.name}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-neutral-600 font-mono tabular-nums mt-0.5 truncate">
                            Tgl {bill.dueDay} · {formatRupiah(bill.amount, hideBalances)}
                            {isUrgent && (
                              <span
                                className={`ml-1.5 font-sans font-extrabold ${
                                  dueInfo.status === 'overdue'
                                    ? 'text-rose-600'
                                    : 'text-amber-700'
                                }`}
                              >
                                ({dueInfo.label})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmPayBill(bill)}
                        className="btn-press px-3 py-1.5 rounded-lg bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-xs font-extrabold whitespace-nowrap shrink-0"
                      >
                        Catat Bayar
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 font-bold">
                Semua tagihan rutin bulan ini sudah terbayar.
              </p>
            )}

            {topGoal && (
              <div className="pt-3.5 border-t-2 border-black space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-black min-w-0">
                    <span
                      className="w-6 h-6 rounded-md border-2 border-black flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: topGoal.color }}
                    >
                      <CategoryIcon icon={topGoal.icon} className="w-3 h-3" />
                    </span>
                    <span className="truncate">Target: {topGoal.name}</span>
                  </span>
                  <span className="font-extrabold font-mono text-emerald-700 tabular-nums shrink-0">
                    {Math.min(100, Math.round((topGoal.currentAmount / topGoal.targetAmount) * 100))}%
                  </span>
                </div>
                <div className="h-3 rounded-md border-2 border-black bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full bg-[#34D399] border-r-2 border-black transition-[width] duration-300 ease-out"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((topGoal.currentAmount / topGoal.targetAmount) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-xs font-semibold text-neutral-700 font-mono tabular-nums">
                  {formatRupiah(topGoal.currentAmount, hideBalances)} dari{' '}
                  {formatRupiah(topGoal.targetAmount, hideBalances)}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmPayBill !== null}
        variant="primary"
        title="Catat Pembayaran Tagihan?"
        description={
          confirmPayBill
            ? `Bayar tagihan "${confirmPayBill.name}" sebesar ${formatRupiah(
                confirmPayBill.amount,
                hideBalances
              )} dari dompet ${walletMap.get(confirmPayBill.walletId)?.name ?? '-'}? Transaksi pengeluaran akan dicatat otomatis.`
            : ''
        }
        confirmLabel="Ya, Catat Bayar"
        onCancel={() => setConfirmPayBill(null)}
        onConfirm={() => {
          if (confirmPayBill) {
            onPayBill(confirmPayBill.id);
            setConfirmPayBill(null);
          }
        }}
      />
    </div>
  );
}
