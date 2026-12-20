import React, { useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Database,
  Download,
  FileText,
  RotateCcw,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { Category, FinanceState, Transaction } from '../types/finance';
import { AuthUser } from '../utils/auth';
import {
  computeCategoryBreakdown,
  computeMonthlySummary,
  computeMultiMonthTrend,
  formatMonthLabel,
  formatRupiah,
} from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';
import { CashflowBarChart } from './Charts';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './ToastProvider';

interface ReportsViewProps {
  user: Pick<AuthUser, 'id' | 'name' | 'identifier'>;
  state: FinanceState;
  transactions: Transaction[];
  categories: Category[];
  selectedMonth: string;
  hideBalances: boolean;
  onImportState: (nextState: FinanceState) => void;
  onResetAll: () => void;
}

interface BackupPayload extends FinanceState {
  _backupOwnerId?: string;
  _backupOwnerEmail?: string;
  _exportedAt?: string;
}

export function ReportsView({
  user,
  state,
  transactions,
  categories,
  selectedMonth,
  hideBalances,
  onImportState,
  onResetAll,
}: ReportsViewProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmPdf, setConfirmPdf] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    data: FinanceState;
    foreignOwnerEmail?: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const summary = computeMonthlySummary(transactions, selectedMonth);
  const trend = computeMultiMonthTrend(transactions, selectedMonth, 6);
  const expenseCategories = computeCategoryBreakdown(
    transactions,
    categories,
    selectedMonth,
    'expense'
  );
  const incomeCategories = computeCategoryBreakdown(
    transactions,
    categories,
    selectedMonth,
    'income'
  );

  const handleDownloadBackup = () => {
    const payload: BackupPayload = {
      ...state,
      _backupOwnerId: user.id,
      _backupOwnerEmail: user.identifier,
      _exportedAt: new Date().toISOString(),
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anggafinance-backup-${selectedMonth}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Cadangan data JSON berhasil diunduh.');
    showToast({ type: 'success', title: 'Cadangan JSON diunduh' });
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<BackupPayload>;
        if (
          Array.isArray(parsed.wallets) &&
          Array.isArray(parsed.categories) &&
          Array.isArray(parsed.transactions)
        ) {
          const cleanState: FinanceState = {
            wallets: parsed.wallets,
            categories: parsed.categories,
            transactions: parsed.transactions,
            budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
            goals: Array.isArray(parsed.goals) ? parsed.goals : [],
            debts: Array.isArray(parsed.debts) ? parsed.debts : [],
            bills: Array.isArray(parsed.bills) ? parsed.bills : [],
          };
          const isForeign =
            typeof parsed._backupOwnerId === 'string' &&
            parsed._backupOwnerId.length > 0 &&
            parsed._backupOwnerId !== user.id;
          setPendingImport({
            data: cleanState,
            foreignOwnerEmail: isForeign
              ? parsed._backupOwnerEmail || 'akun lain'
              : undefined,
          });
        } else {
          setFeedback('Format file cadangan tidak valid.');
          showToast({ type: 'error', title: 'Format file cadangan tidak valid' });
        }
      } catch {
        setFeedback('Gagal membaca file JSON.');
        showToast({ type: 'error', title: 'Gagal membaca file JSON' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 lg:space-y-7">
      <div className="flex items-center gap-3.5">
        <span className="w-10 h-10 rounded-xl bg-[#34D399] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
          <BarChart3 className="w-5 h-5" />
        </span>
        <div>
          <h1 className="text-xl font-display font-extrabold text-black">
            Laporan Keuangan ({formatMonthLabel(selectedMonth)})
          </h1>
          <p className="text-sm font-medium text-neutral-600 mt-0.5">
            Evaluasi rasio tabungan, tren 6 bulan terakhir, dan pengelolaan cadangan data
          </p>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="bg-white nb-card-sm rounded-2xl p-4 sm:p-5 h-full flex flex-col justify-between interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-700">Total Pemasukan</div>
          <div className="text-lg sm:text-xl font-extrabold text-emerald-700 tabular-nums font-mono mt-2 break-words">
            {formatRupiah(summary.income, hideBalances)}
          </div>
        </div>
        <div className="bg-white nb-card-sm rounded-2xl p-4 sm:p-5 h-full flex flex-col justify-between interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-700">Total Pengeluaran</div>
          <div className="text-lg sm:text-xl font-extrabold text-rose-600 tabular-nums font-mono mt-2 break-words">
            {formatRupiah(summary.expense, hideBalances)}
          </div>
        </div>
        <div className="bg-white nb-card-sm rounded-2xl p-4 sm:p-5 h-full flex flex-col justify-between interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-neutral-700">Arus Kas Bersih</div>
          <div className="text-lg sm:text-xl font-extrabold text-black tabular-nums font-mono mt-2 break-words">
            {summary.net >= 0 ? '+' : ''}
            {formatRupiah(summary.net, hideBalances)}
          </div>
        </div>
        <div className="bg-[#FDE047] text-black nb-card-sm rounded-2xl p-4 sm:p-5 h-full flex flex-col justify-between interactive-card">
          <div className="text-xs font-extrabold uppercase tracking-wider text-black">Rasio Tabungan</div>
          <div className="text-lg sm:text-xl font-extrabold text-black tabular-nums font-mono mt-2">
            {summary.savingsRate}%
          </div>
        </div>
      </div>

      {/* 6-Month Trend */}
      <section className="bg-white nb-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#34D399] text-black border-2 border-black flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-display font-extrabold text-black">Tren 6 Bulan Terakhir</h2>
              <p className="text-xs font-medium text-neutral-600">Pemasukan vs Pengeluaran bulanan</p>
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
        <CashflowBarChart
          data={trend.map((t) => ({ label: t.label, income: t.income, expense: t.expense }))}
          hideBalances={hideBalances}
        />
      </section>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 items-stretch">
        <section className="bg-white nb-card rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-8 h-8 rounded-lg bg-[#FB7185] text-black border-2 border-black flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </span>
            <h2 className="text-base font-display font-extrabold text-black">Rincian Pengeluaran</h2>
          </div>
          {expenseCategories.length === 0 ? (
            <p className="text-sm font-semibold text-neutral-600 py-6 text-center">Belum ada pengeluaran bulan ini.</p>
          ) : (
            <div className="divide-y-2 divide-neutral-200 border-t-2 border-black">
              {expenseCategories.map((item) => (
                <div key={item.categoryId} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm hover:bg-[#FEF9C3]/50 px-2 rounded-lg transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: item.color }}
                    >
                      <CategoryIcon icon={item.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-bold text-black truncate">{item.name}</span>
                    <span className="text-xs font-semibold text-neutral-600 shrink-0 tabular-nums">({item.count}x)</span>
                  </div>
                  <div className="flex items-center gap-2.5 sm:gap-3 font-mono tabular-nums shrink-0">
                    <span className="w-10 text-right text-xs font-bold text-neutral-700">{item.percentage}%</span>
                    <span className="min-w-[100px] sm:min-w-[116px] text-right font-extrabold text-black">
                      {formatRupiah(item.total, hideBalances)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white nb-card rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-8 h-8 rounded-lg bg-[#34D399] text-black border-2 border-black flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
            <h2 className="text-base font-display font-extrabold text-black">Sumber Pemasukan</h2>
          </div>
          {incomeCategories.length === 0 ? (
            <p className="text-sm font-semibold text-neutral-600 py-6 text-center">Belum ada pemasukan bulan ini.</p>
          ) : (
            <div className="divide-y-2 divide-neutral-200 border-t-2 border-black">
              {incomeCategories.map((item) => (
                <div key={item.categoryId} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm hover:bg-[#FEF9C3]/50 px-2 rounded-lg transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: item.color }}
                    >
                      <CategoryIcon icon={item.icon} className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-bold text-black truncate">{item.name}</span>
                    <span className="text-xs font-semibold text-neutral-600 shrink-0 tabular-nums">({item.count}x)</span>
                  </div>
                  <div className="flex items-center gap-2.5 sm:gap-3 font-mono tabular-nums shrink-0">
                    <span className="w-10 text-right text-xs font-bold text-neutral-700">{item.percentage}%</span>
                    <span className="min-w-[100px] sm:min-w-[116px] text-right font-extrabold text-emerald-700">
                      {formatRupiah(item.total, hideBalances)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Backup & Reset */}
      <section className="bg-white nb-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-8 h-8 rounded-lg bg-[#38BDF8] text-black border-2 border-black flex items-center justify-center shrink-0 mt-0.5">
            <Database className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-display font-extrabold text-black">Cadangan &amp; Pulihkan Data</h2>
            <p className="text-xs font-medium text-neutral-600 mt-1 leading-relaxed">
              Semua catatan tersimpan otomatis di Cloud sehingga dapat dibuka dari perangkat mana pun. Unduh laporan PDF statistik lengkap atau file JSON untuk cadangan pribadi.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmPdf(true)}
            className="btn-press h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-xs sm:text-sm font-extrabold"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Unduh Backup PDF (Full Statistik)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBackup}
            className="btn-press h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#FDE047] hover:bg-yellow-300 text-black border-2 border-black nb-shadow-xs text-xs sm:text-sm font-extrabold"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Unduh Cadangan JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-press h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border-2 border-black bg-white text-black hover:bg-[#FDE047] hover:text-black nb-shadow-xs text-xs sm:text-sm font-bold"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Pulihkan dari JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleUploadBackup}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn-press h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#FB7185] hover:bg-rose-400 text-black border-2 border-black nb-shadow-xs text-xs sm:text-sm font-extrabold"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Hapus Semua Data</span>
          </button>
        </div>

        {feedback && (
          <p className="animate-reveal text-xs font-extrabold text-emerald-700">{feedback}</p>
        )}
      </section>

      <ConfirmDialog
        isOpen={pendingImport !== null}
        variant={pendingImport?.foreignOwnerEmail ? 'danger' : 'primary'}
        title={
          pendingImport?.foreignOwnerEmail
            ? 'Peringatan: File Milik Akun Lain!'
            : 'Pulihkan Data dari Cadangan?'
        }
        description={
          pendingImport?.foreignOwnerEmail
            ? `File cadangan ini berasal dari akun lain ("${pendingImport.foreignOwnerEmail}"), bukan akun aktif Anda. Mengimpor file ini akan menimpa seluruh data di akun Anda agar tidak tercampur. Tetap lanjutkan?`
            : 'Data keuangan Anda saat ini akan digantikan dengan isi file cadangan JSON yang Anda pilih. Pastikan Anda setuju sebelum melanjutkan.'
        }
        confirmLabel={
          pendingImport?.foreignOwnerEmail
            ? 'Ya, Timpa dengan Data Ini'
            : 'Ya, Pulihkan Data'
        }
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            onImportState(pendingImport.data);
            setPendingImport(null);
            setFeedback('Data cadangan berhasil dipulihkan.');
            showToast({ type: 'success', title: 'Data cadangan berhasil dipulihkan' });
          }
        }}
      />

      <ConfirmDialog
        isOpen={confirmReset}
        title="Hapus Semua Data?"
        description="Seluruh dompet, transaksi, anggaran, target tabungan, tagihan, dan catatan utang akan dihapus bersih. Pastikan Anda sudah mengunduh cadangan JSON jika masih diperlukan."
        confirmLabel="Ya, Hapus Semua"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetAll();
          setConfirmReset(false);
          setFeedback('Semua data berhasil dihapus bersih.');
          showToast({ type: 'info', title: 'Semua data keuangan telah dihapus bersih' });
        }}
      />

      <ConfirmDialog
        isOpen={confirmPdf}
        variant="primary"
        title="Unduh Backup PDF Lengkap?"
        description={`Laporan PDF untuk periode ${formatMonthLabel(
          selectedMonth
        )} akan dibuat lengkap dengan seluruh statistik, grafik arus kas, rincian dompet, kategori, anggaran, target tabungan, tagihan, utang/piutang, dan riwayat transaksi.${
          hideBalances ? ' Nominal saldo ditampilkan penuh di dalam dokumen PDF cadangan.' : ''
        }`}
        confirmLabel="Ya, Unduh PDF"
        onCancel={() => setConfirmPdf(false)}
        onConfirm={() => {
          setConfirmPdf(false);
          setFeedback('Menyiapkan dokumen PDF lengkap...');
          void import('../utils/pdfReport')
            .then(({ exportFullStatisticsPdf }) => {
              const filename = exportFullStatisticsPdf({ state, user, selectedMonth });
              setFeedback(`Backup PDF lengkap berhasil diunduh (${filename}).`);
              showToast({ type: 'success', title: 'Backup PDF berhasil diunduh', description: filename });
            })
            .catch(() => {
              setFeedback('Gagal membuat file PDF. Silakan coba lagi.');
              showToast({ type: 'error', title: 'Gagal membuat file PDF' });
            });
        }}
      />
    </div>
  );
}
