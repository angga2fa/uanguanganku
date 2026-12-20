import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTransactionToWallets,
  buildDebtInitialTransaction,
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeMonthlySummary,
  computeTotalBalance,
  filterTransactions,
  findLinkedDebtInitialTransaction,
  findLinkedDebtPaymentTransaction,
  formatCompactRupiah,
  formatDateTimeLabel,
  formatRupiah,
  formatThousandDigits,
  getBillDueStatus,
  getDebtDueStatus,
  getDebtPaymentSummary,
  maskAccountNumber,
  parseThousandDigits,
  resolveDisplayTime,
  sanitizeTimeHHMM,
  shiftMonthKey,
  transactionsToCsv,
} from './finance';
import { createEmptyState, DEFAULT_CATEGORIES } from '../data/seed';
import { FinanceState } from '../types/finance';
import { computeComprehensiveReportStats } from './pdfReport';

function createFixture(): FinanceState {
  return {
    wallets: [
      { id: 'wal-bca', name: 'Bank BCA', type: 'bank', balance: 14850000, icon: 'landmark', color: '#0284C7' },
      { id: 'wal-gopay', name: 'GoPay', type: 'ewallet', balance: 1425000, icon: 'smartphone', color: '#059669' },
    ],
    categories: DEFAULT_CATEGORIES,
    transactions: [
      { id: 'tx-1', type: 'income', amount: 11500000, categoryId: 'cat-gaji', walletId: 'wal-bca', date: '2026-11-25', note: 'Gaji November', createdAt: '2026-11-25T08:00:00Z' },
      { id: 'tx-2', type: 'income', amount: 2250000, categoryId: 'cat-freelance', walletId: 'wal-bca', date: '2026-11-28', note: 'Proyek desain', createdAt: '2026-11-28T10:00:00Z' },
      { id: 'tx-3', type: 'expense', amount: 2500000, categoryId: 'cat-hunian', walletId: 'wal-bca', date: '2026-11-05', note: 'Sewa rumah', createdAt: '2026-11-05T09:00:00Z' },
      { id: 'tx-4', type: 'expense', amount: 1385000, categoryId: 'cat-makan', walletId: 'wal-gopay', date: '2026-11-12', note: 'Makan harian', createdAt: '2026-11-12T12:00:00Z' },
      { id: 'tx-5', type: 'expense', amount: 522000, categoryId: 'cat-transport', walletId: 'wal-gopay', date: '2026-11-10', note: 'Transport', createdAt: '2026-11-10T15:00:00Z' },
      { id: 'tx-6', type: 'expense', amount: 185000, categoryId: 'cat-hiburan', walletId: 'wal-gopay', date: '2026-11-22', note: 'Bioskop', createdAt: '2026-11-22T19:00:00Z' },
      { id: 'tx-7', type: 'transfer', amount: 2000000, categoryId: 'transfer', walletId: 'wal-bca', toWalletId: 'wal-gopay', date: '2026-11-25', note: 'Top up', createdAt: '2026-11-25T10:00:00Z' },
    ],
    budgets: [],
    goals: [],
    debts: [],
    bills: [],
  };
}

test('createEmptyState starts completely clean without sample records', () => {
  const empty = createEmptyState();
  assert.equal(empty.wallets.length, 0);
  assert.equal(empty.transactions.length, 0);
  assert.equal(empty.budgets.length, 0);
  assert.equal(empty.goals.length, 0);
  assert.equal(empty.debts.length, 0);
  assert.equal(empty.bills.length, 0);
  assert.ok(empty.categories.length > 0);
  assert.equal(computeTotalBalance(empty.wallets), 0);
});

test('formatRupiah formats Indonesian currency accurately with hidden mode', () => {
  assert.equal(formatRupiah(1250000), 'Rp 1.250.000');
  assert.equal(formatRupiah(-50000), '-Rp 50.000');
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(900000, true), 'Rp •••••••');
  assert.equal(formatCompactRupiah(1500000), 'Rp 1,5jt');
  assert.equal(formatCompactRupiah(250000), 'Rp 250rb');
});

test('computeMonthlySummary excludes transfers and calculates net and savingsRate', () => {
  const fixture = createFixture();
  const summary = computeMonthlySummary(fixture.transactions, '2026-11');
  assert.equal(summary.income, 13750000);
  assert.equal(summary.expense, 4592000);
  assert.equal(summary.net, 9158000);
  assert.equal(summary.savingsRate, 67);
});

test('wallet balance updates atomically on income, expense, transfer, and revert', () => {
  const fixture = createFixture();
  const initialTotal = computeTotalBalance(fixture.wallets);

  const afterExpense = applyTransactionToWallets(fixture.wallets, {
    type: 'expense',
    amount: 150000,
    walletId: 'wal-bca',
  });
  assert.equal(computeTotalBalance(afterExpense), initialTotal - 150000);

  const afterTransfer = applyTransactionToWallets(afterExpense, {
    type: 'transfer',
    amount: 500000,
    walletId: 'wal-bca',
    toWalletId: 'wal-gopay',
  });
  assert.equal(computeTotalBalance(afterTransfer), initialTotal - 150000);
  const gopayAfter = afterTransfer.find((w) => w.id === 'wal-gopay')?.balance;
  const gopayBefore = fixture.wallets.find((w) => w.id === 'wal-gopay')?.balance ?? 0;
  assert.equal(gopayAfter, gopayBefore + 500000);

  const afterRevert = applyTransactionToWallets(
    afterTransfer,
    {
      type: 'transfer',
      amount: 500000,
      walletId: 'wal-bca',
      toWalletId: 'wal-gopay',
    },
    -1
  );
  assert.equal(afterRevert.find((w) => w.id === 'wal-gopay')?.balance, gopayBefore);
});

test('computeBudgetStatuses accurately flags safe, warning, and exceeded budgets', () => {
  const fixture = createFixture();
  const statuses = computeBudgetStatuses(
    [
      { id: 'b1', categoryId: 'cat-makan', monthKey: '2026-11', limit: 2000000 },
      { id: 'b2', categoryId: 'cat-transport', monthKey: '2026-11', limit: 600000 },
      { id: 'b3', categoryId: 'cat-hiburan', monthKey: '2026-11', limit: 150000 },
    ],
    fixture.transactions,
    fixture.categories,
    '2026-11'
  );

  const byCat = Object.fromEntries(statuses.map((s) => [s.budget.categoryId, s]));
  assert.equal(byCat['cat-makan'].status, 'safe');
  assert.equal(byCat['cat-transport'].status, 'warning');
  assert.equal(byCat['cat-hiburan'].status, 'exceeded');
});

test('filterTransactions, shiftMonthKey, category breakdown, and CSV export work cleanly', () => {
  const fixture = createFixture();
  assert.equal(shiftMonthKey('2026-11', 2), '2027-01');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');

  const gajiOnly = filterTransactions(fixture.transactions, { search: 'gaji', type: 'income' });
  assert.ok(gajiOnly.length >= 1);
  assert.ok(gajiOnly.every((t) => t.type === 'income' && t.note.toLowerCase().includes('gaji')));

  const breakdown = computeCategoryBreakdown(fixture.transactions, fixture.categories, '2026-11', 'expense');
  assert.ok(breakdown.length > 0);
  assert.equal(breakdown[0].categoryId, 'cat-hunian');

  const csv = transactionsToCsv(gajiOnly.slice(0, 1), fixture.wallets, fixture.categories);
  assert.ok(csv.startsWith('Tanggal,Jam,Tipe,Kategori,Dompet,Dompet Tujuan,Nominal,Catatan'));
});

test('computeComprehensiveReportStats aggregates monthly, all-time, goal, bill, and debt metrics', () => {
  const fixture = createFixture();
  fixture.goals = [
    { id: 'g1', name: 'Dana Darurat', targetAmount: 10000000, currentAmount: 4000000, deadline: '2026-12-31', color: '#059669', icon: 'piggy-bank' },
  ];
  fixture.bills = [
    { id: 'bl1', name: 'Listrik', amount: 350000, categoryId: 'cat-tagihan', walletId: 'wal-bca', dueDay: 20 },
    { id: 'bl2', name: 'Internet', amount: 400000, categoryId: 'cat-tagihan', walletId: 'wal-bca', dueDay: 10, lastPaidMonth: '2026-11' },
  ];
  fixture.debts = [
    {
      id: 'd1',
      personName: 'Budi',
      kind: 'debt',
      amount: 500000,
      paidAmount: 200000,
      payments: [
        { id: 'dp-1', debtId: 'd1', amount: 150000, date: '2026-11-10', note: 'Cicilan 1' },
        { id: 'dp-2', debtId: 'd1', amount: 50000, date: '2026-11-20', note: 'Cicilan 2' },
      ],
      dueDate: '2026-12-01',
      note: '',
      isPaid: false,
    },
    { id: 'd2', personName: 'Andi', kind: 'receivable', amount: 750000, dueDate: '2026-12-05', note: '', isPaid: false },
    { id: 'd3', personName: 'Cici', kind: 'debt', amount: 200000, dueDate: '2026-11-01', note: '', isPaid: true },
  ];

  const stats = computeComprehensiveReportStats(fixture, '2026-11');
  assert.equal(stats.totalBalance, 16275000);
  assert.equal(stats.txCountMonth, 7);
  assert.equal(stats.transferCountMonth, 1);
  assert.equal(stats.transferTotalMonth, 2000000);
  assert.equal(stats.largestIncomeTx?.amount, 11500000);
  assert.equal(stats.largestExpenseTx?.amount, 2500000);
  assert.equal(stats.allTimeIncome, 13750000);
  assert.equal(stats.allTimeExpense, 4592000);
  assert.equal(stats.goalOverallPct, 40);
  assert.equal(stats.unpaidBillsMonthCount, 1);
  assert.equal(stats.unpaidBillsMonthAmount, 350000);
  assert.equal(stats.activeDebtAmount, 300000);
  assert.equal(stats.activeReceivableAmount, 750000);
});

test('maskAccountNumber and getDebtPaymentSummary calculate masking and installment timelines accurately', () => {
  assert.equal(maskAccountNumber('1234567890'), '•••• 7890');
  assert.equal(maskAccountNumber('BCA 0812 9988'), '•••• 9988');
  assert.equal(maskAccountNumber('1234'), '••••');
  assert.equal(maskAccountNumber('   '), '');

  const debtSummary = getDebtPaymentSummary({
    id: 'debt-1',
    personName: 'Rudi',
    kind: 'debt',
    amount: 1000000,
    dueDate: '2026-12-30',
    note: '',
    isPaid: false,
    payments: [
      { id: 'p2', debtId: 'debt-1', amount: 250000, date: '2026-12-10', note: 'Tahap 2' },
      { id: 'p1', debtId: 'debt-1', amount: 300000, date: '2026-12-03', note: 'Tahap 1' },
    ],
  });

  assert.equal(debtSummary.totalAmount, 1000000);
  assert.equal(debtSummary.paidAmount, 550000);
  assert.equal(debtSummary.remainingAmount, 450000);
  assert.equal(debtSummary.progressPct, 55);
  assert.equal(debtSummary.timeline.length, 2);
  assert.equal(debtSummary.timeline[0].date, '2026-12-03');
  assert.equal(debtSummary.timeline[0].remainingAfter, 700000);
  assert.equal(debtSummary.timeline[1].date, '2026-12-10');
  assert.equal(debtSummary.timeline[1].remainingAfter, 450000);
});

test('time helpers validate, format, and sort transactions & installments by date and time', () => {
  assert.equal(sanitizeTimeHHMM('08:45'), '08:45');
  assert.equal(sanitizeTimeHHMM('23:59'), '23:59');
  assert.equal(sanitizeTimeHHMM('25:10'), undefined);
  assert.equal(resolveDisplayTime('09:15', '2026-12-03T01:00:00Z'), '09:15');
  assert.equal(formatDateTimeLabel('2026-12-03', '20:16'), '3 Des 2026 · 20:16');

  const sortedTx = filterTransactions(
    [
      { id: 't1', type: 'expense', amount: 10000, categoryId: 'cat-makan', walletId: 'w1', date: '2026-12-03', time: '08:30', note: 'Sarapan', createdAt: '2026-12-03T01:30:00Z' },
      { id: 't2', type: 'expense', amount: 25000, categoryId: 'cat-makan', walletId: 'w1', date: '2026-12-03', time: '19:45', note: 'Makan malam', createdAt: '2026-12-03T12:45:00Z' },
    ],
    {}
  );
  assert.equal(sortedTx[0].id, 't2');
  assert.equal(sortedTx[1].id, 't1');

  const debtTimed = getDebtPaymentSummary({
    id: 'd-time',
    personName: 'Siti',
    kind: 'debt',
    amount: 500000,
    dueDate: '2026-12-20',
    note: '',
    isPaid: false,
    payments: [
      { id: 'p-late', debtId: 'd-time', amount: 100000, date: '2026-12-03', time: '18:00', note: 'Sore' },
      { id: 'p-early', debtId: 'd-time', amount: 150000, date: '2026-12-03', time: '09:15', note: 'Pagi' },
    ],
  });
  assert.equal(debtTimed.timeline[0].id, 'p-early');
  assert.equal(debtTimed.timeline[0].remainingAfter, 350000);
  assert.equal(debtTimed.timeline[1].id, 'p-late');
  assert.equal(debtTimed.timeline[1].remainingAfter, 250000);
});

test('filterTransactions supports custom date range and sorting modes', () => {
  const fixture = createFixture();
  const rangeFiltered = filterTransactions(fixture.transactions, {
    startDate: '2026-11-10',
    endDate: '2026-11-25',
  });
  assert.ok(rangeFiltered.every((tx) => tx.date >= '2026-11-10' && tx.date <= '2026-11-25'));
  assert.equal(rangeFiltered.length, 5);

  const oldestFirst = filterTransactions(rangeFiltered, { sortBy: 'oldest' });
  assert.equal(oldestFirst[0].id, 'tx-5');
  assert.equal(oldestFirst[oldestFirst.length - 1].id, 'tx-7');

  const highestFirst = filterTransactions(fixture.transactions, { sortBy: 'highest' });
  assert.equal(highestFirst[0].id, 'tx-1');
  assert.equal(highestFirst[highestFirst.length - 1].id, 'tx-6');

  const lowestFirst = filterTransactions(fixture.transactions, { sortBy: 'lowest' });
  assert.equal(lowestFirst[0].id, 'tx-6');
  assert.equal(lowestFirst[lowestFirst.length - 1].id, 'tx-1');
});

test('formatThousandDigits and parseThousandDigits handle dot grouping, leading zeros, empty, and negative values', () => {
  assert.equal(formatThousandDigits('1500000'), '1.500.000');
  assert.equal(formatThousandDigits('00042000'), '42.000');
  assert.equal(formatThousandDigits(''), '');
  assert.equal(formatThousandDigits('abc'), '');
  assert.equal(formatThousandDigits('-250000', true), '-250.000');
  assert.equal(formatThousandDigits('-250000', false), '250.000');
  assert.equal(formatThousandDigits('-', true), '-');

  assert.equal(parseThousandDigits('1.500.000'), 1500000);
  assert.equal(parseThousandDigits('0'), 0);
  assert.equal(parseThousandDigits(''), 0);
  assert.equal(parseThousandDigits('-250.000', true), -250000);
  assert.equal(parseThousandDigits('-250.000', false), 250000);
});

test('getDebtDueStatus and getBillDueStatus classify overdue, today, soon, upcoming, paid, and clamp short months', () => {
  assert.equal(getDebtDueStatus({ dueDate: '2026-12-01', isPaid: true }, '2026-12-05').status, 'paid');
  assert.deepEqual(
    getDebtDueStatus({ dueDate: '2026-12-02', isPaid: false }, '2026-12-05'),
    { status: 'overdue', daysDiff: -3, label: 'Terlewat 3 hari' }
  );
  assert.deepEqual(
    getDebtDueStatus({ dueDate: '2026-12-05', isPaid: false }, '2026-12-05'),
    { status: 'today', daysDiff: 0, label: 'Jatuh tempo hari ini' }
  );
  assert.deepEqual(
    getDebtDueStatus({ dueDate: '2026-12-08', isPaid: false }, '2026-12-05'),
    { status: 'soon', daysDiff: 3, label: 'H-3 jatuh tempo' }
  );
  assert.deepEqual(
    getDebtDueStatus({ dueDate: '2026-12-12', isPaid: false }, '2026-12-05'),
    { status: 'upcoming', daysDiff: 7, label: '7 hari lagi' }
  );
  assert.deepEqual(
    getDebtDueStatus({ dueDate: undefined, isPaid: false }, '2026-12-05'),
    { status: 'none', daysDiff: 0, label: 'Tanpa jatuh tempo' }
  );

  // February 2026 has 28 days, so dueDay: 31 clamps to 2026-02-28
  assert.deepEqual(
    getBillDueStatus({ dueDay: 31 }, '2026-02', '2026-02-26'),
    { status: 'soon', daysDiff: 2, label: 'H-2 jatuh tempo' }
  );
  assert.equal(
    getBillDueStatus({ dueDay: 31, lastPaidMonth: '2026-02' }, '2026-02', '2026-02-26').status,
    'paid'
  );
  assert.equal(
    getBillDueStatus({ dueDay: 10 }, '2026-02', '2026-02-10').status,
    'today'
  );
  assert.equal(
    getBillDueStatus({ dueDay: 5 }, '2026-02', '2026-02-10').status,
    'overdue'
  );
});

test('findLinkedDebtPaymentTransaction resolves exact transactionId and legacy fallback matches', () => {
  const fixture = createFixture();
  fixture.transactions.push(
    {
      id: 'tx-debt-exact',
      type: 'expense',
      amount: 250000,
      categoryId: 'cat-tagihan',
      walletId: 'wal-bca',
      date: '2026-12-03',
      time: '14:00',
      note: 'Cicilan utang ke Budi — Tahap 1',
      createdAt: '2026-12-03T07:00:00Z',
    },
    {
      id: 'tx-debt-legacy-morning',
      type: 'expense',
      amount: 100000,
      categoryId: 'cat-tagihan',
      walletId: 'wal-gopay',
      date: '2026-12-04',
      time: '09:00',
      note: 'Cicilan utang ke Budi',
      createdAt: '2026-12-04T02:00:00Z',
    },
    {
      id: 'tx-debt-legacy-evening',
      type: 'expense',
      amount: 100000,
      categoryId: 'cat-tagihan',
      walletId: 'wal-gopay',
      date: '2026-12-04',
      time: '20:15',
      note: 'Cicilan utang ke Budi',
      createdAt: '2026-12-04T13:15:00Z',
    },
    {
      id: 'tx-recv-legacy',
      type: 'income',
      amount: 300000,
      categoryId: 'cat-lain-masuk',
      walletId: 'wal-bca',
      date: '2026-12-04',
      time: '11:00',
      note: 'Terima cicilan piutang dari Andi — Lunas',
      createdAt: '2026-12-04T04:00:00Z',
    }
  );

  const exactMatch = findLinkedDebtPaymentTransaction(
    fixture.transactions,
    { personName: 'Budi', kind: 'debt' },
    { transactionId: 'tx-debt-exact', walletId: 'wal-bca', amount: 250000, date: '2026-12-03' }
  );
  assert.equal(exactMatch?.id, 'tx-debt-exact');

  const legacyTimedMatch = findLinkedDebtPaymentTransaction(
    fixture.transactions,
    { personName: 'Budi', kind: 'debt' },
    { walletId: 'wal-gopay', amount: 100000, date: '2026-12-04', time: '20:15' }
  );
  assert.equal(legacyTimedMatch?.id, 'tx-debt-legacy-evening');

  const receivableMatch = findLinkedDebtPaymentTransaction(
    fixture.transactions,
    { personName: 'Andi', kind: 'receivable' },
    { walletId: 'wal-bca', amount: 300000, date: '2026-12-04' }
  );
  assert.equal(receivableMatch?.id, 'tx-recv-legacy');

  const missingMatch = findLinkedDebtPaymentTransaction(
    fixture.transactions,
    { personName: 'Budi', kind: 'debt' },
    { amount: 100000, date: '2026-12-04' }
  );
  assert.equal(missingMatch, undefined);
});

test('buildDebtInitialTransaction and findLinkedDebtInitialTransaction sync wallets for debts and receivables', () => {
  const fixture = createFixture();
  const initialBca = fixture.wallets.find((w) => w.id === 'wal-bca')?.balance ?? 0;

  // Debt (pinjam uang -> masuk saldo dompet sebagai pemasukan)
  const debtTx = buildDebtInitialTransaction(
    {
      personName: 'Rina',
      kind: 'debt',
      amount: 500000,
      walletId: 'wal-bca',
      note: 'Modal usaha',
    },
    { id: 'tx-debt-init', date: '2026-12-15', time: '10:00' }
  );
  assert.equal(debtTx.type, 'income');
  assert.equal(debtTx.categoryId, 'cat-lainnya-in');
  assert.equal(debtTx.walletId, 'wal-bca');
  assert.match(debtTx.note, /^Terima pinjaman \(Utang\) dari Rina: Modal usaha$/);

  const afterDebt = applyTransactionToWallets(fixture.wallets, debtTx, 1);
  assert.equal(afterDebt.find((w) => w.id === 'wal-bca')?.balance, initialBca + 500000);

  // Receivable (pinjamkan uang -> kurangi saldo dompet sebagai pengeluaran)
  const recTx = buildDebtInitialTransaction(
    {
      personName: 'Doni',
      kind: 'receivable',
      amount: 300000,
      walletId: 'wal-bca',
      note: '',
    },
    { id: 'tx-rec-init', date: '2026-12-16', time: '11:30' }
  );
  assert.equal(recTx.type, 'expense');
  assert.equal(recTx.categoryId, 'cat-lainnya-out');
  assert.equal(recTx.note, 'Pinjamkan dana (Piutang) ke Doni');

  const afterRec = applyTransactionToWallets(afterDebt, recTx, 1);
  assert.equal(afterRec.find((w) => w.id === 'wal-bca')?.balance, initialBca + 200000);

  const txs = [debtTx, recTx, ...fixture.transactions];
  assert.equal(
    findLinkedDebtInitialTransaction(txs, {
      transactionId: 'tx-debt-init',
      walletId: 'wal-bca',
      personName: 'Rina',
      kind: 'debt',
      amount: 500000,
    })?.id,
    'tx-debt-init'
  );
  assert.equal(
    findLinkedDebtInitialTransaction(txs, {
      walletId: 'wal-bca',
      personName: 'Doni',
      kind: 'receivable',
      amount: 300000,
    })?.id,
    'tx-rec-init'
  );
});

test('ICON_LIBRARY has unique keys and suggests bank/ewallet/service logos cleanly', async () => {
  const { ICON_LIBRARY, getIconLabel, suggestIconForCategoryName, suggestIconForWalletName } = await import(
    '../components/CategoryIcon'
  );
  const {
    formatBadgeIconKey,
    getBadgeIconText,
    isBadgeIconKey,
    isCustomLogoDataUrl,
    MAX_CUSTOM_LOGO_DATA_URL_LENGTH,
  } = await import('./customLogo');

  const keys = ICON_LIBRARY.map((item) => item.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.length >= 170, `Expected >= 170 icons/logos, got ${keys.length}`);
  assert.ok(keys.includes('logo-bca'));
  assert.ok(keys.includes('logo-gopay'));
  assert.ok(keys.includes('logo-shopee'));
  assert.ok(keys.includes('logo-cimb'));
  assert.ok(keys.includes('logo-seabank'));
  assert.ok(keys.includes('logo-telkomsel'));
  assert.ok(keys.includes('logo-alfamart'));
  assert.ok(keys.includes('logo-bibit'));

  assert.equal(suggestIconForWalletName('Rekening BCA Utama', 'bank'), 'logo-bca');
  assert.equal(suggestIconForWalletName('Saldo GoPay', 'ewallet'), 'logo-gopay');
  assert.equal(suggestIconForWalletName('Tabungan CIMB Niaga', 'bank'), 'logo-cimb');
  assert.equal(suggestIconForWalletName('Dompet Tunai', 'cash'), 'banknote');
  assert.equal(suggestIconForCategoryName('Belanja Shopee', 'expense'), 'logo-shopee');
  assert.equal(suggestIconForCategoryName('Tagihan PLN', 'expense'), 'logo-pln');
  assert.equal(suggestIconForCategoryName('Paket Telkomsel', 'expense'), 'logo-telkomsel');
  assert.equal(suggestIconForCategoryName('Belanja Alfamart', 'expense'), 'logo-alfamart');
  assert.equal(suggestIconForCategoryName('Investasi Bibit', 'income'), 'logo-bibit');
  assert.equal(suggestIconForCategoryName('Kopi Pagi', 'expense'), 'coffee');

  // Custom monogram badge helpers
  const badge = formatBadgeIconKey('  My  Shop  ');
  assert.equal(badge, 'badge:My Sho');
  assert.equal(isBadgeIconKey(badge), true);
  assert.equal(getBadgeIconText(badge!), 'My Sho');
  assert.equal(formatBadgeIconKey('   '), null);
  assert.equal(isBadgeIconKey('badge:'), false);
  assert.equal(getIconLabel('badge:KB'), 'Monogram "KB"');

  // Custom image logo data URL validation
  const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  assert.equal(isCustomLogoDataUrl(validPng), true);
  assert.equal(getIconLabel(validPng), 'Logo Kustom (Gambar)');
  assert.equal(isCustomLogoDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), false);
  assert.equal(isCustomLogoDataUrl('javascript:alert(1)'), false);
  assert.equal(
    isCustomLogoDataUrl('data:image/png;base64,' + 'A'.repeat(MAX_CUSTOM_LOGO_DATA_URL_LENGTH)),
    false
  );
});

test('buildReceiptHistoryNote and normalizeParsedReceipt embed detected items within 200 chars', async () => {
  const { buildReceiptHistoryNote, normalizeParsedReceipt } = await import(
    '../../shared/receiptScanner'
  );

  assert.equal(
    buildReceiptHistoryNote('Indomaret', ['Roti Tawar', 'Susu UHT', 'Air Mineral']),
    'Indomaret — Roti Tawar, Susu UHT, Air Mineral'
  );

  const longItems = Array.from({ length: 12 }, (_, idx) => `Barang Belanja Nomor ${idx + 1} Spesial`);
  const truncated = buildReceiptHistoryNote('Supermarket Besar', longItems);
  assert.ok(truncated.length <= 200);
  assert.ok(truncated.endsWith('…'));

  const parsed = normalizeParsedReceipt(
    JSON.stringify({
      isReceipt: true,
      reason: '',
      merchantName: 'Alfamart',
      transactionType: 'expense',
      totalAmount: 38500,
      date: '2026-12-18',
      time: '14:20',
      suggestedCategoryId: 'cat-belanja',
      items: ['Kopi Kaleng', 'Roti Coklat'],
      note: 'Belanja harian',
      confidence: 'high',
    }),
    [{ id: 'cat-belanja', name: 'Belanja', type: 'expense' }]
  );

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.note, 'Alfamart — Kopi Kaleng, Roti Coklat');
    assert.deepEqual(parsed.data.items, ['Kopi Kaleng', 'Roti Coklat']);
  }
});

