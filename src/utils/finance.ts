import {
  Budget,
  BudgetStatus,
  Category,
  CategoryBreakdownItem,
  DebtPayment,
  DebtRecord,
  MonthlySummary,
  RecurringBill,
  Transaction,
  TransactionFilters,
  Wallet,
} from '../types/finance';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatRupiah(amount: number, hidden = false): string {
  if (hidden) {
    return 'Rp •••••••';
  }
  const isNegative = amount < 0;
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}Rp ${formatted}`;
}

export function maskAccountNumber(accountNumber: string): string {
  const trimmed = accountNumber.trim();
  if (!trimmed) return '';
  const compact = trimmed.replace(/\s+/g, '');
  if (compact.length <= 4) {
    return '••••';
  }
  return `•••• ${compact.slice(-4)}`;
}

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    const str = Number.isInteger(val) ? val.toString() : val.toFixed(1).replace('.', ',');
    return `${sign}Rp ${str}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)}rb`;
  }
  return formatRupiah(amount);
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthLabel(monthKey: string, short = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  const idx = (m || 1) - 1;
  const monthName = short ? MONTHS_SHORT_ID[idx] : MONTHS_ID[idx];
  return `${monthName} ${y}`;
}

export function formatDateId(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${MONTHS_SHORT_ID[m - 1]} ${y}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeHHMM(dateObj: Date = new Date()): string {
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function sanitizeTimeHHMM(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(trimmed) ? trimmed : undefined;
}

export function extractTimeHHMM(isoTimestamp?: string): string | undefined {
  if (!isoTimestamp) return undefined;
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return getCurrentTimeHHMM(parsed);
}

export function resolveDisplayTime(time?: string, createdAt?: string): string {
  return sanitizeTimeHHMM(time) || extractTimeHHMM(createdAt) || '';
}

export function getCurrentMonthKey(): string {
  return getTodayIsoDate().slice(0, 7);
}

export function getRelativeDateLabel(isoDate: string, referenceDate = getTodayIsoDate()): string {
  if (isoDate === referenceDate) {
    return `Hari Ini, ${formatDateId(isoDate)}`;
  }
  const [ry, rm, rd] = referenceDate.split('-').map(Number);
  const ref = new Date(Date.UTC(ry, rm - 1, rd));
  ref.setUTCDate(ref.getUTCDate() - 1);
  const yesterday = `${ref.getUTCFullYear()}-${String(ref.getUTCMonth() + 1).padStart(2, '0')}-${String(
    ref.getUTCDate()
  ).padStart(2, '0')}`;
  if (isoDate === yesterday) {
    return `Kemarin, ${formatDateId(isoDate)}`;
  }
  return formatDateId(isoDate);
}

export function formatDateTimeLabel(isoDate: string, time?: string, createdAt?: string): string {
  const resolved = resolveDisplayTime(time, createdAt);
  const dateLabel = formatDateId(isoDate);
  return resolved ? `${dateLabel} · ${resolved}` : dateLabel;
}

export function computeTotalBalance(wallets: Wallet[]): number {
  return wallets.reduce((sum, w) => sum + w.balance, 0);
}

export function computeMonthlySummary(transactions: Transaction[], monthKey: string): MonthlySummary {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (getMonthKey(tx.date) !== monthKey) continue;
    if (tx.type === 'income') income += tx.amount;
    else if (tx.type === 'expense') expense += tx.amount;
  }

  const net = income - expense;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

  return {
    monthKey,
    income,
    expense,
    net,
    savingsRate,
  };
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
  type: 'income' | 'expense'
): CategoryBreakdownItem[] {
  const map = new Map<string, { total: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    if (getMonthKey(tx.date) !== monthKey) continue;
    grandTotal += tx.amount;
    const prev = map.get(tx.categoryId) || { total: 0, count: 0 };
    map.set(tx.categoryId, { total: prev.total + tx.amount, count: prev.count + 1 });
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const items: CategoryBreakdownItem[] = [];

  for (const [categoryId, agg] of map.entries()) {
    const cat = categoryMap.get(categoryId);
    items.push({
      categoryId,
      name: cat?.name ?? 'Lainnya',
      color: cat?.color ?? '#64748B',
      icon: cat?.icon ?? 'more-horizontal',
      total: agg.total,
      percentage: grandTotal > 0 ? Math.round((agg.total / grandTotal) * 100) : 0,
      count: agg.count,
    });
  }

  return items.sort((a, b) => b.total - a.total);
}

export interface DailyCashflowPoint {
  day: number;
  label: string;
  income: number;
  expense: number;
}

export function computeDailyCashflow(transactions: Transaction[], monthKey: string): DailyCashflowPoint[] {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();

  // Group into 6 five-day buckets or exact daily points; 6 buckets keep bar chart super legible on all viewports
  const buckets: DailyCashflowPoint[] = [
    { day: 5, label: '1–5', income: 0, expense: 0 },
    { day: 10, label: '6–10', income: 0, expense: 0 },
    { day: 15, label: '11–15', income: 0, expense: 0 },
    { day: 20, label: '16–20', income: 0, expense: 0 },
    { day: 25, label: '21–25', income: 0, expense: 0 },
    { day: daysInMonth, label: `26–${daysInMonth}`, income: 0, expense: 0 },
  ];

  for (const tx of transactions) {
    if (getMonthKey(tx.date) !== monthKey) continue;
    if (tx.type === 'transfer') continue;
    const dayNum = Number(tx.date.slice(8, 10));
    const idx = Math.min(5, Math.floor((dayNum - 1) / 5));
    if (tx.type === 'income') buckets[idx].income += tx.amount;
    if (tx.type === 'expense') buckets[idx].expense += tx.amount;
  }

  return buckets;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export function computeMultiMonthTrend(
  transactions: Transaction[],
  endMonthKey: string,
  monthsCount = 6
): MonthlyTrendPoint[] {
  const points: MonthlyTrendPoint[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const mk = shiftMonthKey(endMonthKey, -i);
    const summary = computeMonthlySummary(transactions, mk);
    points.push({
      monthKey: mk,
      label: formatMonthLabel(mk, true),
      income: summary.income,
      expense: summary.expense,
      net: summary.net,
    });
  }
  return points;
}

export function computeBudgetStatuses(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): BudgetStatus[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const spentByCategory = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (getMonthKey(tx.date) !== monthKey) continue;
    spentByCategory.set(tx.categoryId, (spentByCategory.get(tx.categoryId) || 0) + tx.amount);
  }

  return budgets
    .filter((b) => b.monthKey === monthKey)
    .map((budget) => {
      const cat = categoryMap.get(budget.categoryId);
      const spent = spentByCategory.get(budget.categoryId) || 0;
      const remaining = budget.limit - spent;
      const percentage = budget.limit > 0 ? Math.round((spent / budget.limit) * 100) : 0;
      let status: BudgetStatus['status'] = 'safe';
      if (percentage >= 100) status = 'exceeded';
      else if (percentage >= 80) status = 'warning';

      return {
        budget,
        categoryName: cat?.name ?? 'Kategori',
        categoryColor: cat?.color ?? '#64748B',
        categoryIcon: cat?.icon ?? 'more-horizontal',
        spent,
        remaining,
        percentage,
        status,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export function applyTransactionToWallets(
  wallets: Wallet[],
  tx: Pick<Transaction, 'type' | 'amount' | 'walletId' | 'toWalletId'>,
  direction: 1 | -1 = 1
): Wallet[] {
  const delta = tx.amount * direction;
  return wallets.map((w) => {
    if (tx.type === 'income' && w.id === tx.walletId) {
      return { ...w, balance: w.balance + delta };
    }
    if (tx.type === 'expense' && w.id === tx.walletId) {
      return { ...w, balance: w.balance - delta };
    }
    if (tx.type === 'transfer') {
      if (w.id === tx.walletId) {
        return { ...w, balance: w.balance - delta };
      }
      if (w.id === tx.toWalletId) {
        return { ...w, balance: w.balance + delta };
      }
    }
    return w;
  });
}

export function filterTransactions(transactions: Transaction[], filters: TransactionFilters): Transaction[] {
  const search = (filters.search || '').trim().toLowerCase();
  const sortBy = filters.sortBy || 'newest';

  return transactions
    .filter((tx) => {
      if (filters.type && filters.type !== 'all' && tx.type !== filters.type) return false;
      if (filters.walletId && filters.walletId !== 'all') {
        const matchSource = tx.walletId === filters.walletId;
        const matchDest = tx.toWalletId === filters.walletId;
        if (!matchSource && !matchDest) return false;
      }
      if (filters.categoryId && filters.categoryId !== 'all' && tx.categoryId !== filters.categoryId) {
        return false;
      }
      if (filters.monthKey && filters.monthKey !== 'all' && getMonthKey(tx.date) !== filters.monthKey) {
        return false;
      }
      if (filters.startDate && tx.date < filters.startDate) {
        return false;
      }
      if (filters.endDate && tx.date > filters.endDate) {
        return false;
      }
      if (search && !tx.note.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'highest' && b.amount !== a.amount) {
        return b.amount - a.amount;
      }
      if (sortBy === 'lowest' && a.amount !== b.amount) {
        return a.amount - b.amount;
      }
      if (sortBy === 'oldest') {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        const timeA = resolveDisplayTime(a.time, a.createdAt);
        const timeB = resolveDisplayTime(b.time, b.createdAt);
        if (timeA !== timeB) return timeA.localeCompare(timeB);
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      const timeB = resolveDisplayTime(b.time, b.createdAt);
      const timeA = resolveDisplayTime(a.time, a.createdAt);
      if (timeB !== timeA) return timeB.localeCompare(timeA);
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function transactionsToCsv(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[]
): string {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const escapeCsv = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const header = ['Tanggal', 'Jam', 'Tipe', 'Kategori', 'Dompet', 'Dompet Tujuan', 'Nominal', 'Catatan'];
  const rows = transactions.map((tx) => {
    const typeLabel =
      tx.type === 'income' ? 'Pemasukan' : tx.type === 'expense' ? 'Pengeluaran' : 'Transfer';
    const categoryName = tx.type === 'transfer' ? 'Transfer Antar Dompet' : categoryMap.get(tx.categoryId) ?? '-';
    const walletName = walletMap.get(tx.walletId) ?? '-';
    const toWalletName = tx.toWalletId ? walletMap.get(tx.toWalletId) ?? '-' : '-';
    const displayTime = resolveDisplayTime(tx.time, tx.createdAt) || '-';

    return [
      tx.date,
      displayTime,
      typeLabel,
      escapeCsv(categoryName),
      escapeCsv(walletName),
      escapeCsv(toWalletName),
      String(tx.amount),
      escapeCsv(tx.note || ''),
    ].join(',');
  });

  return [header.join(','), ...rows].join('\n');
}

export interface DebtTimelineItem extends DebtPayment {
  remainingAfter: number;
}

export interface DebtPaymentSummary {
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  progressPct: number;
  timeline: DebtTimelineItem[];
}

export function getDebtPaymentSummary(debt: DebtRecord): DebtPaymentSummary {
  const totalAmount = Math.max(0, Math.round(Number(debt.amount) || 0));
  const rawPayments = Array.isArray(debt.payments) ? debt.payments : [];
  const sortedPayments = [...rawPayments].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    const timeCmp = (a.time || '00:00').localeCompare(b.time || '00:00');
    if (timeCmp !== 0) return timeCmp;
    return a.id.localeCompare(b.id);
  });

  let runningPaid = 0;
  const timeline: DebtTimelineItem[] = sortedPayments.map((p) => {
    const amt = Math.max(0, Math.round(Number(p.amount) || 0));
    runningPaid += amt;
    return {
      ...p,
      amount: amt,
      remainingAfter: Math.max(0, totalAmount - runningPaid),
    };
  });

  const recordedPaid =
    sortedPayments.length > 0
      ? runningPaid
      : Math.max(0, Math.round(Number(debt.paidAmount) || 0));

  const effectivePaid = debt.isPaid
    ? Math.max(totalAmount, recordedPaid)
    : Math.min(totalAmount, recordedPaid);

  const remainingAmount = debt.isPaid ? 0 : Math.max(0, totalAmount - effectivePaid);
  const progressPct =
    totalAmount > 0 ? Math.min(100, Math.round((effectivePaid / totalAmount) * 100)) : 0;

  return {
    totalAmount,
    paidAmount: effectivePaid,
    remainingAmount,
    progressPct,
    timeline,
  };
}

export function formatThousandDigits(value: string | number, allowNegative = false): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const isNeg = allowNegative && raw.startsWith('-');
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return isNeg ? '-' : '';
  const cleaned = digits.replace(/^0+(?=\d)/, '');
  const grouped = cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNeg ? `-${grouped}` : grouped;
}

export function parseThousandDigits(value: string, allowNegative = false): number {
  const trimmed = value.trim();
  const isNeg = allowNegative && trimmed.startsWith('-');
  const digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return isNeg ? -num : num;
}

export interface DueStatusInfo {
  status: 'overdue' | 'today' | 'soon' | 'upcoming' | 'none' | 'paid';
  daysDiff: number;
  label: string;
}

function diffIsoDays(targetIso: string, baseIso: string): number {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [by, bm, bd] = baseIso.split('-').map(Number);
  if (!ty || !tm || !td || !by || !bm || !bd) return 0;
  const targetMs = Date.UTC(ty, tm - 1, td);
  const baseMs = Date.UTC(by, bm - 1, bd);
  return Math.round((targetMs - baseMs) / 86_400_000);
}

export function getDebtDueStatus(
  debt: Pick<DebtRecord, 'dueDate' | 'isPaid'>,
  todayIso = getTodayIsoDate()
): DueStatusInfo {
  if (debt.isPaid) {
    return { status: 'paid', daysDiff: 0, label: 'Lunas' };
  }
  if (!debt.dueDate) {
    return { status: 'none', daysDiff: 0, label: 'Tanpa jatuh tempo' };
  }
  const daysDiff = diffIsoDays(debt.dueDate, todayIso);
  if (daysDiff < 0) {
    return { status: 'overdue', daysDiff, label: `Terlewat ${Math.abs(daysDiff)} hari` };
  }
  if (daysDiff === 0) {
    return { status: 'today', daysDiff: 0, label: 'Jatuh tempo hari ini' };
  }
  if (daysDiff <= 3) {
    return { status: 'soon', daysDiff, label: `H-${daysDiff} jatuh tempo` };
  }
  return { status: 'upcoming', daysDiff, label: `${daysDiff} hari lagi` };
}

export function getBillDueStatus(
  bill: Pick<RecurringBill, 'dueDay' | 'lastPaidMonth'>,
  selectedMonth: string,
  todayIso = getTodayIsoDate()
): DueStatusInfo {
  if (bill.lastPaidMonth === selectedMonth) {
    return { status: 'paid', daysDiff: 0, label: 'Lunas Bulan Ini' };
  }
  const [y, m] = selectedMonth.split('-').map(Number);
  const daysInMonth = y && m ? new Date(Date.UTC(y, m, 0)).getUTCDate() : 31;
  const clampedDay = Math.min(daysInMonth, Math.max(1, Math.round(bill.dueDay || 1)));
  const dueIso = `${selectedMonth}-${String(clampedDay).padStart(2, '0')}`;
  const daysDiff = diffIsoDays(dueIso, todayIso);
  if (daysDiff < 0) {
    return { status: 'overdue', daysDiff, label: `Terlewat ${Math.abs(daysDiff)} hari` };
  }
  if (daysDiff === 0) {
    return { status: 'today', daysDiff: 0, label: 'Jatuh tempo hari ini' };
  }
  if (daysDiff <= 3) {
    return { status: 'soon', daysDiff, label: `H-${daysDiff} jatuh tempo` };
  }
  return { status: 'upcoming', daysDiff, label: `${daysDiff} hari lagi` };
}

export function findLinkedDebtPaymentTransaction(
  transactions: Transaction[],
  debt: Pick<DebtRecord, 'personName' | 'kind'>,
  payment: Pick<DebtPayment, 'transactionId' | 'walletId' | 'amount' | 'date' | 'time'>
): Transaction | undefined {
  if (payment.transactionId) {
    const exact = transactions.find((t) => t.id === payment.transactionId);
    if (exact) return exact;
  }
  if (!payment.walletId) return undefined;
  const expectedType = debt.kind === 'debt' ? 'expense' : 'income';
  const expectedPrefix =
    debt.kind === 'debt'
      ? `Cicilan utang ke ${debt.personName}`
      : `Terima cicilan piutang dari ${debt.personName}`;

  const candidates = transactions.filter(
    (t) =>
      t.walletId === payment.walletId &&
      t.type === expectedType &&
      t.amount === payment.amount &&
      t.date === payment.date &&
      t.note.startsWith(expectedPrefix)
  );
  if (candidates.length === 0) return undefined;
  if (payment.time) {
    const timeMatch = candidates.find((c) => c.time === payment.time);
    if (timeMatch) return timeMatch;
  }
  return candidates[0];
}

export function buildDebtInitialTransaction(
  debt: Pick<DebtRecord, 'personName' | 'kind' | 'amount' | 'walletId' | 'note'>,
  options: {
    id: string;
    date?: string;
    time?: string;
    createdAt?: string;
  }
): Transaction {
  const isDebt = debt.kind === 'debt';
  const cleanPerson = debt.personName.trim() || 'Pihak';
  const prefix = isDebt
    ? `Terima pinjaman (Utang) dari ${cleanPerson}`
    : `Pinjamkan dana (Piutang) ke ${cleanPerson}`;
  const cleanNote = (debt.note || '').trim();
  const fullNote = cleanNote ? `${prefix}: ${cleanNote}` : prefix;

  return {
    id: options.id,
    type: isDebt ? 'income' : 'expense',
    amount: Math.max(1, Math.round(Number(debt.amount) || 0)),
    categoryId: isDebt ? 'cat-lainnya-in' : 'cat-lainnya-out',
    walletId: debt.walletId || '',
    date: options.date || getTodayIsoDate(),
    time: sanitizeTimeHHMM(options.time) || getCurrentTimeHHMM(),
    note: fullNote.slice(0, 200),
    createdAt: options.createdAt || new Date().toISOString(),
  };
}

export function findLinkedDebtInitialTransaction(
  transactions: Transaction[],
  debt: Pick<DebtRecord, 'transactionId' | 'walletId' | 'personName' | 'kind' | 'amount'>
): Transaction | undefined {
  if (debt.transactionId) {
    const exact = transactions.find((t) => t.id === debt.transactionId);
    if (exact) return exact;
  }
  if (!debt.walletId) return undefined;
  const isDebt = debt.kind === 'debt';
  const expectedType = isDebt ? 'income' : 'expense';
  const expectedPrefix = isDebt
    ? `Terima pinjaman (Utang) dari ${debt.personName}`
    : `Pinjamkan dana (Piutang) ke ${debt.personName}`;

  return transactions.find(
    (t) =>
      t.walletId === debt.walletId &&
      t.type === expectedType &&
      t.amount === debt.amount &&
      t.note.startsWith(expectedPrefix)
  );
}

