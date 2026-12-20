import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FinanceState, Transaction } from '../types/finance';
import { AuthUser } from './auth';
import {
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeDailyCashflow,
  computeMonthlySummary,
  computeMultiMonthTrend,
  computeTotalBalance,
  formatCompactRupiah,
  formatDateId,
  formatDateTimeLabel,
  formatMonthLabel,
  formatRupiah,
  getDebtPaymentSummary,
  getMonthKey,
  resolveDisplayTime,
} from './finance';

export interface ComprehensiveReportStats {
  monthSummary: ReturnType<typeof computeMonthlySummary>;
  totalBalance: number;
  txCountMonth: number;
  incomeCountMonth: number;
  expenseCountMonth: number;
  transferCountMonth: number;
  transferTotalMonth: number;
  avgDailyExpense: number;
  largestExpenseTx: Transaction | null;
  largestIncomeTx: Transaction | null;
  allTimeIncome: number;
  allTimeExpense: number;
  allTimeNet: number;
  allTimeTxCount: number;
  expenseCategoryCount: number;
  incomeCategoryCount: number;
  totalGoalCurrent: number;
  totalGoalTarget: number;
  goalOverallPct: number;
  unpaidBillsMonthCount: number;
  unpaidBillsMonthAmount: number;
  activeDebtAmount: number;
  activeReceivableAmount: number;
  dailyCashflow: ReturnType<typeof computeDailyCashflow>;
  trend6Months: ReturnType<typeof computeMultiMonthTrend>;
  expenseBreakdown: ReturnType<typeof computeCategoryBreakdown>;
  incomeBreakdown: ReturnType<typeof computeCategoryBreakdown>;
  budgetStatuses: ReturnType<typeof computeBudgetStatuses>;
}

export function computeComprehensiveReportStats(
  state: FinanceState,
  selectedMonth: string
): ComprehensiveReportStats {
  const monthSummary = computeMonthlySummary(state.transactions, selectedMonth);
  const totalBalance = computeTotalBalance(state.wallets);

  let txCountMonth = 0;
  let incomeCountMonth = 0;
  let expenseCountMonth = 0;
  let transferCountMonth = 0;
  let transferTotalMonth = 0;
  let largestExpenseTx: Transaction | null = null;
  let largestIncomeTx: Transaction | null = null;

  let allTimeIncome = 0;
  let allTimeExpense = 0;

  for (const tx of state.transactions) {
    if (tx.type === 'income') allTimeIncome += tx.amount;
    else if (tx.type === 'expense') allTimeExpense += tx.amount;

    if (getMonthKey(tx.date) !== selectedMonth) continue;
    txCountMonth++;
    if (tx.type === 'income') {
      incomeCountMonth++;
      if (!largestIncomeTx || tx.amount > largestIncomeTx.amount) {
        largestIncomeTx = tx;
      }
    } else if (tx.type === 'expense') {
      expenseCountMonth++;
      if (!largestExpenseTx || tx.amount > largestExpenseTx.amount) {
        largestExpenseTx = tx;
      }
    } else if (tx.type === 'transfer') {
      transferCountMonth++;
      transferTotalMonth += tx.amount;
    }
  }

  const [yStr, mStr] = selectedMonth.split('-');
  const daysInMonth =
    yStr && mStr ? new Date(Date.UTC(Number(yStr), Number(mStr), 0)).getUTCDate() || 30 : 30;
  const avgDailyExpense = Math.round(monthSummary.expense / Math.max(1, daysInMonth));

  const totalGoalCurrent = state.goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalTarget = state.goals.reduce((s, g) => s + g.targetAmount, 0);
  const goalOverallPct =
    totalGoalTarget > 0 ? Math.min(100, Math.round((totalGoalCurrent / totalGoalTarget) * 100)) : 0;

  const unpaidBills = state.bills.filter((b) => b.lastPaidMonth !== selectedMonth);
  const unpaidBillsMonthAmount = unpaidBills.reduce((s, b) => s + b.amount, 0);

  let activeDebtAmount = 0;
  let activeReceivableAmount = 0;
  for (const d of state.debts) {
    if (d.isPaid) continue;
    const { remainingAmount } = getDebtPaymentSummary(d);
    if (d.kind === 'debt') activeDebtAmount += remainingAmount;
    else activeReceivableAmount += remainingAmount;
  }

  return {
    monthSummary,
    totalBalance,
    txCountMonth,
    incomeCountMonth,
    expenseCountMonth,
    transferCountMonth,
    transferTotalMonth,
    avgDailyExpense,
    largestExpenseTx,
    largestIncomeTx,
    allTimeIncome,
    allTimeExpense,
    allTimeNet: allTimeIncome - allTimeExpense,
    allTimeTxCount: state.transactions.length,
    expenseCategoryCount: state.categories.filter((c) => c.type === 'expense').length,
    incomeCategoryCount: state.categories.filter((c) => c.type === 'income').length,
    totalGoalCurrent,
    totalGoalTarget,
    goalOverallPct,
    unpaidBillsMonthCount: unpaidBills.length,
    unpaidBillsMonthAmount,
    activeDebtAmount,
    activeReceivableAmount,
    dailyCashflow: computeDailyCashflow(state.transactions, selectedMonth),
    trend6Months: computeMultiMonthTrend(state.transactions, selectedMonth, 6),
    expenseBreakdown: computeCategoryBreakdown(state.transactions, state.categories, selectedMonth, 'expense'),
    incomeBreakdown: computeCategoryBreakdown(state.transactions, state.categories, selectedMonth, 'income'),
    budgetStatuses: computeBudgetStatuses(state.budgets, state.transactions, state.categories, selectedMonth),
  };
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const rec = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return typeof rec.lastAutoTable?.finalY === 'number' ? rec.lastAutoTable.finalY : fallback;
}

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 16) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionHeading(doc: jsPDF, title: string, subtitle: string, y: number): number {
  const nextY = ensureSpace(doc, y, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, nextY);

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(subtitle, 14, nextY + 4.2);
    return nextY + 7.5;
  }
  return nextY + 5;
}

function drawDualBarChart(
  doc: jsPDF,
  title: string,
  points: Array<{ label: string; income: number; expense: number }>,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  // Card border
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x, y, width, height, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(title, x + 4, y + 6);

  // Legend
  doc.setFillColor(5, 150, 105);
  doc.rect(x + width - 46, y + 3.5, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('Masuk', x + width - 42, y + 5.7);

  doc.setFillColor(225, 29, 72);
  doc.rect(x + width - 25, y + 3.5, 2.5, 2.5, 'F');
  doc.text('Keluar', x + width - 21, y + 5.7);

  const chartLeft = x + 16;
  const chartRight = x + width - 4;
  const chartTop = y + 12;
  const chartBottom = y + height - 9;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;

  let maxVal = 0;
  for (const p of points) {
    maxVal = Math.max(maxVal, p.income, p.expense);
  }
  if (maxVal <= 0) maxVal = 100000;

  // Grid lines
  doc.setDrawColor(241, 245, 249);
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  for (let i = 0; i <= 2; i++) {
    const gy = chartBottom - (chartH * i) / 2;
    doc.line(chartLeft, gy, chartRight, gy);
    const val = Math.round((maxVal * i) / 2);
    doc.text(formatCompactRupiah(val), x + 2.5, gy + 1.5);
  }

  const count = Math.max(1, points.length);
  const slotW = chartW / count;
  const barW = Math.min(5, slotW * 0.28);

  points.forEach((p, idx) => {
    const cx = chartLeft + idx * slotW + slotW / 2;
    const incH = p.income > 0 ? Math.max(1, (p.income / maxVal) * chartH) : 0;
    const expH = p.expense > 0 ? Math.max(1, (p.expense / maxVal) * chartH) : 0;

    if (incH > 0) {
      doc.setFillColor(5, 150, 105);
      doc.rect(cx - barW - 0.6, chartBottom - incH, barW, incH, 'F');
    }
    if (expH > 0) {
      doc.setFillColor(225, 29, 72);
      doc.rect(cx + 0.6, chartBottom - expH, barW, expH, 'F');
    }

    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(p.label, cx, chartBottom + 4.5, { align: 'center' });
  });
}

export function exportFullStatisticsPdf(params: {
  state: FinanceState;
  user: Pick<AuthUser, 'name' | 'identifier'>;
  selectedMonth: string;
}): string {
  const { state, user, selectedMonth } = params;
  const stats = computeComprehensiveReportStats(state, selectedMonth);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const walletMap = new Map(state.wallets.map((w) => [w.id, w.name]));
  const categoryMap = new Map(state.categories.map((c) => [c.id, c.name]));

  // Header Banner
  doc.setFillColor(4, 120, 87);
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(marginX, 7, 10, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(4, 120, 87);
  doc.text('C', marginX + 5, 13.8, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('Catatan', marginX + 13, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Backup Data & Laporan Statistik Keuangan Lengkap', marginX + 13, 17);

  const printedAt = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Periode: ${formatMonthLabel(selectedMonth)}`, pageWidth - marginX, 11.5, {
    align: 'right',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Akun: ${user.name} (${user.identifier})`, pageWidth - marginX, 16.5, {
    align: 'right',
  });
  doc.text(`Dicetak: ${printedAt}`, pageWidth - marginX, 21.5, {
    align: 'right',
  });
  doc.text(`Total Aset Dompet: ${formatRupiah(stats.totalBalance)}`, marginX, 26.5);

  let y = 39;

  // Section 1: KPI Cards (4 cards)
  y = drawSectionHeading(
    doc,
    `1. Ringkasan Statistik Bulan ${formatMonthLabel(selectedMonth)}`,
    'Kinerja arus kas, rasio tabungan, dan metrik utama periode berjalan',
    y
  );

  const cardGap = 3;
  const cardW = (contentWidth - cardGap * 3) / 4;
  const kpiCards = [
    {
      label: 'Total Pemasukan',
      value: formatRupiah(stats.monthSummary.income),
      color: [5, 150, 105] as [number, number, number],
    },
    {
      label: 'Total Pengeluaran',
      value: formatRupiah(stats.monthSummary.expense),
      color: [225, 29, 72] as [number, number, number],
    },
    {
      label: 'Arus Kas Bersih',
      value: `${stats.monthSummary.net >= 0 ? '+' : ''}${formatRupiah(stats.monthSummary.net)}`,
      color: [15, 23, 42] as [number, number, number],
    },
    {
      label: 'Rasio Tabungan',
      value: `${stats.monthSummary.savingsRate}%`,
      color: [4, 120, 87] as [number, number, number],
    },
  ];

  kpiCards.forEach((card, i) => {
    const cx = marginX + i * (cardW + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cx, y, cardW, 17, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, cx + 3, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...card.color);
    doc.text(card.value, cx + 3, y + 12.5, { maxWidth: cardW - 6 });
  });

  y += 21;

  // Detailed Monthly & All-Time Statistics Comparison Table
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: [30, 41, 59] },
    head: [['Statistik Periode Bulan Ini', 'Nilai', 'Statistik Keseluruhan (All-Time)', 'Nilai']],
    body: [
      [
        'Jumlah Transaksi Bulan Ini',
        `${stats.txCountMonth} (${stats.incomeCountMonth} masuk, ${stats.expenseCountMonth} keluar, ${stats.transferCountMonth} transfer)`,
        'Total Pemasukan Sepanjang Waktu',
        formatRupiah(stats.allTimeIncome),
      ],
      [
        'Rata-rata Pengeluaran / Hari',
        formatRupiah(stats.avgDailyExpense),
        'Total Pengeluaran Sepanjang Waktu',
        formatRupiah(stats.allTimeExpense),
      ],
      [
        'Pemasukan Terbesar Bulan Ini',
        stats.largestIncomeTx
          ? `${formatRupiah(stats.largestIncomeTx.amount)} (${stats.largestIncomeTx.note || categoryMap.get(stats.largestIncomeTx.categoryId) || '-'})`
          : '-',
        'Akumulasi Arus Kas Bersih',
        `${stats.allTimeNet >= 0 ? '+' : ''}${formatRupiah(stats.allTimeNet)}`,
      ],
      [
        'Pengeluaran Terbesar Bulan Ini',
        stats.largestExpenseTx
          ? `${formatRupiah(stats.largestExpenseTx.amount)} (${stats.largestExpenseTx.note || categoryMap.get(stats.largestExpenseTx.categoryId) || '-'})`
          : '-',
        'Total Transaksi / Dompet / Kategori',
        `${stats.allTimeTxCount} tx · ${state.wallets.length} dompet · ${stats.expenseCategoryCount + stats.incomeCategoryCount} kategori`,
      ],
      [
        'Total Transfer Antar Dompet',
        formatRupiah(stats.transferTotalMonth),
        'Tagihan Belum Dibayar Bulan Ini',
        `${stats.unpaidBillsMonthCount} tagihan (${formatRupiah(stats.unpaidBillsMonthAmount)})`,
      ],
      [
        'Progres Target Tabungan',
        `${stats.goalOverallPct}% (${formatRupiah(stats.totalGoalCurrent)})`,
        'Sisa Utang / Piutang Aktif',
        `Utang: ${formatRupiah(stats.activeDebtAmount)} | Piutang: ${formatRupiah(stats.activeReceivableAmount)}`,
      ],
    ],
  });

  y = getLastTableY(doc, y + 40) + 7;

  // Section 2: Vector Charts
  y = drawSectionHeading(
    doc,
    '2. Grafik Statistik Arus Kas',
    'Visualisasi perbandingan pemasukan & pengeluaran 6 bulan terakhir dan periode tanggal bulan ini',
    y
  );
  y = ensureSpace(doc, y, 52);

  const halfChartW = (contentWidth - 4) / 2;
  drawDualBarChart(
    doc,
    'Tren 6 Bulan Terakhir',
    stats.trend6Months.map((t) => ({ label: t.label, income: t.income, expense: t.expense })),
    marginX,
    y,
    halfChartW,
    46
  );
  drawDualBarChart(
    doc,
    `Arus Kas ${formatMonthLabel(selectedMonth)}`,
    stats.dailyCashflow.map((d) => ({ label: d.label, income: d.income, expense: d.expense })),
    marginX + halfChartW + 4,
    y,
    halfChartW,
    46
  );
  y += 52;

  // Section 3: Wallets
  y = drawSectionHeading(
    doc,
    `3. Daftar Dompet & Rekening (${state.wallets.length})`,
    'Posisi saldo dan persentase kontribusi masing-masing akun',
    y
  );
  if (state.wallets.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Belum ada dompet atau rekening yang tercatat.', marginX, y + 3);
    y += 10;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [4, 120, 87], textColor: 255, fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.3 },
      head: [['Nama Dompet', 'Jenis', 'No. Rekening / ID', 'Porsi', 'Saldo Saat Ini']],
      body: state.wallets.map((w) => {
        const typeLabel =
          w.type === 'bank'
            ? 'Rekening Bank'
            : w.type === 'ewallet'
            ? 'Dompet Digital'
            : w.type === 'savings'
            ? 'Tabungan'
            : 'Tunai';
        const share =
          stats.totalBalance > 0 ? `${Math.round((w.balance / stats.totalBalance) * 100)}%` : '0%';
        return [w.name, typeLabel, w.accountNumber || '-', share, formatRupiah(w.balance)];
      }),
      foot: [['Total Keseluruhan', '', '', '100%', formatRupiah(stats.totalBalance)]],
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8 },
    });
    y = getLastTableY(doc, y + 25) + 7;
  }

  // Section 4: Category Breakdown (Expense & Income)
  y = drawSectionHeading(
    doc,
    `4. Statistik Kategori (${formatMonthLabel(selectedMonth)})`,
    'Distribusi pengeluaran dan sumber pemasukan per kategori',
    y
  );
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    headStyles: { fillColor: [190, 18, 60], textColor: 255, fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    head: [['Kategori Pengeluaran', 'Frekuensi', 'Porsi', 'Total Nominal']],
    body:
      stats.expenseBreakdown.length > 0
        ? stats.expenseBreakdown.map((c) => [
            c.name,
            `${c.count} transaksi`,
            `${c.percentage}%`,
            formatRupiah(c.total),
          ])
        : [['Belum ada pengeluaran pada bulan ini', '-', '-', 'Rp 0']],
  });
  y = getLastTableY(doc, y + 20) + 5;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    head: [['Kategori Pemasukan', 'Frekuensi', 'Porsi', 'Total Nominal']],
    body:
      stats.incomeBreakdown.length > 0
        ? stats.incomeBreakdown.map((c) => [
            c.name,
            `${c.count} transaksi`,
            `${c.percentage}%`,
            formatRupiah(c.total),
          ])
        : [['Belum ada pemasukan pada bulan ini', '-', '-', 'Rp 0']],
  });
  y = getLastTableY(doc, y + 20) + 7;

  // Section 5: Budgets
  y = drawSectionHeading(
    doc,
    `5. Pemantauan Anggaran (${formatMonthLabel(selectedMonth)})`,
    'Realisasi belanja dibandingkan batas anggaran kategori',
    y
  );
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    headStyles: { fillColor: [51, 65, 85], textColor: 255, fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    head: [['Kategori', 'Batas Anggaran', 'Terpakai', 'Sisa / Selisih', 'Pemakaian', 'Status']],
    body:
      stats.budgetStatuses.length > 0
        ? stats.budgetStatuses.map((b) => [
            b.categoryName,
            formatRupiah(b.budget.limit),
            formatRupiah(b.spent),
            formatRupiah(b.remaining),
            `${b.percentage}%`,
            b.status === 'exceeded' ? 'Melebihi Batas' : b.status === 'warning' ? 'Hampir Habis' : 'Aman',
          ])
        : [['Belum ada anggaran yang ditetapkan pada bulan ini', '-', '-', '-', '-', '-']],
  });
  y = getLastTableY(doc, y + 20) + 7;

  // Section 6: Goals, Bills & Debts
  y = drawSectionHeading(
    doc,
    '6. Target Tabungan, Tagihan Rutin & Utang/Piutang',
    'Rekap rencana tabungan, jadwal kewajiban bulanan, dan catatan pinjaman',
    y
  );

  if (state.goals.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [4, 120, 87], textColor: 255, fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.2 },
      head: [['Target Tabungan', 'Terkumpul', 'Target', 'Progres', 'Tenggat']],
      body: state.goals.map((g) => {
        const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
        return [
          g.name,
          formatRupiah(g.currentAmount),
          formatRupiah(g.targetAmount),
          `${pct}%`,
          formatDateId(g.deadline),
        ];
      }),
    });
    y = getLastTableY(doc, y + 20) + 5;
  }

  if (state.bills.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2.2 },
      head: [['Tagihan Rutin', 'Tgl Jatuh Tempo', 'Dompet', 'Nominal', 'Status Bulan Ini']],
      body: state.bills.map((b) => [
        b.name,
        `Tanggal ${b.dueDay}`,
        walletMap.get(b.walletId) || '-',
        formatRupiah(b.amount),
        b.lastPaidMonth === selectedMonth ? 'Sudah Dibayar' : 'Belum Dibayar',
      ]),
    });
    y = getLastTableY(doc, y + 20) + 5;
  }

  if (state.debts.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [217, 119, 6], textColor: 255, fontSize: 7.5 },
      styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
      head: [['Pihak', 'Jenis', 'Total', 'Terbayar', 'Sisa', 'Jatuh Tempo', 'Status', 'Riwayat Cicilan / Catatan']],
      body: state.debts.map((d) => {
        const s = getDebtPaymentSummary(d);
        const historyText =
          s.timeline.length > 0
            ? s.timeline
                .map(
                  (p) =>
                    `${formatDateId(p.date)}${p.time ? ` ${p.time}` : ''}: ${formatRupiah(
                      p.amount
                    )} (sisa ${formatRupiah(p.remainingAfter)})`
                )
                .join('\n')
            : d.note || '-';
        return [
          d.personName,
          d.kind === 'receivable' ? 'Piutang' : 'Utang Saya',
          formatRupiah(s.totalAmount),
          formatRupiah(s.paidAmount),
          formatRupiah(s.remainingAmount),
          d.dueDate ? formatDateId(d.dueDate) : 'Tanpa jatuh tempo',
          d.isPaid ? 'Lunas' : s.paidAmount > 0 ? `Dicicil ${s.progressPct}%` : 'Belum Lunas',
          historyText,
        ];
      }),
    });
    y = getLastTableY(doc, y + 20) + 7;
  } else if (state.goals.length === 0 && state.bills.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Belum ada target tabungan, tagihan rutin, maupun catatan utang/piutang.', marginX, y + 3);
    y += 10;
  }

  // Section 7: Full Transaction Log
  const sortedAllTx = [...state.transactions].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    const timeB = resolveDisplayTime(b.time, b.createdAt);
    const timeA = resolveDisplayTime(a.time, a.createdAt);
    if (timeB !== timeA) return timeB.localeCompare(timeA);
    return b.createdAt.localeCompare(a.createdAt);
  });

  y = drawSectionHeading(
    doc,
    `7. Riwayat Lengkap Seluruh Transaksi (${sortedAllTx.length})`,
    'Daftar lengkap catatan pemasukan, pengeluaran, dan transfer antar dompet',
    y
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2.1, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 21 },
      2: { cellWidth: 28 },
      3: { cellWidth: 32 },
      4: { cellWidth: 'auto' },
      5: { cellWidth: 28, halign: 'right' },
    },
    head: [['Tanggal & Jam', 'Tipe', 'Kategori', 'Dompet', 'Catatan', 'Nominal']],
    body:
      sortedAllTx.length > 0
        ? sortedAllTx.map((tx) => {
            const typeLabel =
              tx.type === 'income' ? 'Pemasukan' : tx.type === 'transfer' ? 'Transfer' : 'Pengeluaran';
            const catLabel =
              tx.type === 'transfer' ? 'Transfer Dompet' : categoryMap.get(tx.categoryId) || '-';
            const walLabel =
              tx.type === 'transfer'
                ? `${walletMap.get(tx.walletId) || '-'} -> ${walletMap.get(tx.toWalletId || '') || '-'}`
                : walletMap.get(tx.walletId) || '-';
            const sign = tx.type === 'income' ? '+' : tx.type === 'transfer' ? '' : '-';
            return [
              formatDateTimeLabel(tx.date, tx.time, tx.createdAt),
              typeLabel,
              catLabel,
              walLabel,
              tx.note || '-',
              `${sign}${formatRupiah(tx.amount)}`,
            ];
          })
        : [['-', '-', '-', '-', 'Belum ada transaksi yang tercatat.', 'Rp 0']],
  });

  // Page footers
  const totalPages = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Catatan — Cadangan Data Statistik Lengkap · ${user.name} (${user.identifier})`,
      marginX,
      pageHeight - 7
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 7, {
      align: 'right',
    });
  }

  const filename = `anggafinance-laporan-lengkap-${selectedMonth}.pdf`;
  doc.save(filename);
  return filename;
}
