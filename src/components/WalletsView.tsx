import React, { useState } from 'react';
import { ArrowLeftRight, Pencil, Plus, Trash2, Wallet as WalletIcon, X } from 'lucide-react';
import { IconKey, Wallet, WalletType } from '../types/finance';
import {
  computeTotalBalance,
  formatRupiah,
  maskAccountNumber,
  parseThousandDigits,
} from '../utils/finance';
import { CategoryIcon, suggestIconForWalletName } from './CategoryIcon';
import { ConfirmDialog } from './ConfirmDialog';
import { CurrencyInput } from './CurrencyInput';
import { IconPicker } from './IconPicker';
import { ModalPortal } from './ModalPortal';

interface WalletsViewProps {
  wallets: Wallet[];
  hideBalances: boolean;
  onAddWallet: (wallet: Omit<Wallet, 'id'>) => void;
  onUpdateWallet: (id: string, patch: Partial<Omit<Wallet, 'id'>>) => void;
  onDeleteWallet: (id: string) => void;
  onOpenTransfer: () => void;
}

const WALLET_TYPE_OPTIONS: Array<{ value: WalletType; label: string; shortLabel: string; icon: IconKey }> = [
  { value: 'bank', label: 'Rekening Bank', shortLabel: 'Bank', icon: 'landmark' },
  { value: 'ewallet', label: 'Dompet Digital (E-Wallet)', shortLabel: 'E-Wallet', icon: 'smartphone' },
  { value: 'cash', label: 'Tunai', shortLabel: 'Tunai', icon: 'wallet' },
  { value: 'savings', label: 'Tabungan / Investasi', shortLabel: 'Tabungan', icon: 'piggy-bank' },
];

const WALLET_COLORS = ['#0284C7', '#059669', '#D97706', '#0F766E', '#7C3AED', '#E11D48'];

export function WalletsView({
  wallets,
  hideBalances,
  onAddWallet,
  onUpdateWallet,
  onDeleteWallet,
  onOpenTransfer,
}: WalletsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [balance, setBalance] = useState('0');
  const [icon, setIcon] = useState<IconKey>('landmark');
  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [accountNumber, setAccountNumber] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Wallet | null>(null);
  const [pendingSave, setPendingSave] = useState<Omit<Wallet, 'id'> | null>(null);

  const totalBalance = computeTotalBalance(wallets);
  const positiveSum = wallets.reduce((sum, w) => sum + (w.balance > 0 ? w.balance : 0), 0);

  const openAdd = () => {
    setEditingWallet(null);
    setName('');
    setType('bank');
    setBalance('0');
    setIcon('landmark');
    setIconManuallyPicked(false);
    setColor(WALLET_COLORS[0]);
    setAccountNumber('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (w: Wallet) => {
    setEditingWallet(w);
    setName(w.name);
    setType(w.type);
    setBalance(String(w.balance));
    setIcon(w.icon);
    setIconManuallyPicked(true);
    setColor(w.color);
    setAccountNumber(w.accountNumber || '');
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama dompet wajib diisi.');
      return;
    }
    const numericBalance = parseThousandDigits(balance, true);

    setPendingSave({
      name: name.trim(),
      type,
      balance: numericBalance,
      color,
      icon,
      accountNumber: accountNumber.trim() || undefined,
    });
  };

  const handleConfirmSave = () => {
    if (!pendingSave) return;
    if (editingWallet) {
      onUpdateWallet(editingWallet.id, pendingSave);
    } else {
      onAddWallet(pendingSave);
    }
    setPendingSave(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#38BDF8] text-black border-2 border-black nb-shadow-xs flex items-center justify-center shrink-0">
            <WalletIcon className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl font-display font-extrabold text-black">Dompet &amp; Rekening</h1>
            <p className="text-xs font-semibold text-neutral-600 mt-0.5">
              {wallets.length} {wallets.length === 1 ? 'rekening aktif' : 'rekening aktif'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTransfer}
            className="btn-press h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border-2 border-black bg-white text-black hover:bg-[#FDE047] nb-shadow-xs text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Transfer</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="btn-press h-10 inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-xs sm:text-sm font-extrabold whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah Dompet</span>
          </button>
        </div>
      </div>

      {/* Minimalist Summary Card */}
      {wallets.length > 0 && (
        <section
          aria-label="Ringkasan Total Saldo"
          className="bg-white nb-card rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-neutral-500">Total Saldo Keseluruhan</div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-black tracking-tight mt-1">
                {formatRupiah(totalBalance, hideBalances)}
              </div>
            </div>
            {positiveSum > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-neutral-600">
                {wallets.slice(0, 4).map((w) => {
                  const pct = positiveSum > 0 && w.balance > 0 ? Math.round((w.balance / positiveSum) * 100) : 0;
                  return (
                    <span key={w.id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black shrink-0"
                        style={{ backgroundColor: w.color }}
                      />
                      <span className="truncate max-w-[110px]">{w.name}</span>
                      <span className="font-mono font-bold text-black">{pct}%</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {positiveSum > 0 && (
            <div className="h-2.5 w-full rounded-full border-2 border-black bg-neutral-100 overflow-hidden flex">
              {wallets.map((w) => {
                if (w.balance <= 0) return null;
                const pct = (w.balance / positiveSum) * 100;
                return (
                  <div
                    key={w.id}
                    title={`${w.name}: ${Math.round(pct)}%`}
                    className="h-full transition-[width] duration-300 first:rounded-l-full last:rounded-r-full"
                    style={{ width: `${pct}%`, backgroundColor: w.color }}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Minimalist Wallet Grid */}
      {wallets.length === 0 ? (
        <div className="bg-white nb-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-neutral-700">
            Belum ada dompet atau rekening yang ditambahkan.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="btn-press h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah Dompet Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {wallets.map((w) => {
            const share =
              positiveSum > 0 && w.balance > 0 ? Math.round((w.balance / positiveSum) * 100) : 0;
            const shortType =
              WALLET_TYPE_OPTIONS.find((o) => o.value === w.type)?.shortLabel || 'Dompet';

            return (
              <article
                key={w.id}
                className="interactive-card bg-white nb-card rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="h-1.5 w-full border-b-2 border-black" style={{ backgroundColor: w.color }} />

                <div className="p-5 flex-1 flex flex-col justify-between gap-6">
                  {/* Top Row: Icon + Name + Actions */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl border-2 border-black nb-shadow-xs flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: w.color }}
                      >
                        <CategoryIcon icon={w.icon} className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base font-display font-extrabold text-black truncate">
                          {w.name}
                        </h2>
                        <p className="text-xs font-medium text-neutral-500 mt-0.5 truncate">
                          {shortType}
                          {w.accountNumber
                            ? ` · ${hideBalances ? maskAccountNumber(w.accountNumber) : w.accountNumber}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(w)}
                        aria-label={`Ubah dompet ${w.name}`}
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FDE047] hover:text-black flex items-center justify-center text-neutral-500"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(w)}
                        aria-label={`Hapus dompet ${w.name}`}
                        className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Row: Balance Focal Point */}
                  <div className="flex items-baseline justify-between gap-2 pt-1">
                    <span className="text-xl sm:text-2xl font-extrabold text-black tabular-nums font-mono tracking-tight truncate">
                      {formatRupiah(w.balance, hideBalances)}
                    </span>
                    <span className="text-xs font-bold font-mono text-neutral-500 tabular-nums shrink-0">
                      {share}%
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <ModalPortal onClose={() => setModalOpen(false)}>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
            className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-modal-title"
          >
            <div className="animate-modal-panel w-full max-w-lg bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#38BDF8] text-black shrink-0">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    <CategoryIcon icon={icon} className="w-4 h-4" />
                  </span>
                  <h2 id="wallet-modal-title" className="text-lg font-display font-extrabold text-black">
                    {editingWallet ? 'Ubah Dompet' : 'Tambah Dompet Baru'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Tutup modal dompet"
                  className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-black flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                <div>
                  <label htmlFor="wal-name" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nama Dompet / Rekening
                  </label>
                  <input
                    id="wal-name"
                    type="text"
                    maxLength={80}
                    placeholder="Contoh: Bank BCA, Mandiri, GoPay, DANA"
                    value={name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setName(nextName);
                      if (!iconManuallyPicked) {
                        setIcon(suggestIconForWalletName(nextName, type));
                      }
                    }}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="wal-type" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Jenis
                    </label>
                    <select
                      id="wal-type"
                      value={type}
                      onChange={(e) => {
                        const nextType = e.target.value as WalletType;
                        setType(nextType);
                        if (!iconManuallyPicked) {
                          setIcon(suggestIconForWalletName(name, nextType));
                        }
                      }}
                      className="w-full h-11 px-3 text-sm font-semibold text-black border-2 border-black rounded-xl bg-white"
                    >
                      {WALLET_TYPE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="wal-balance" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Saldo (Rp)
                    </label>
                    <CurrencyInput
                      id="wal-balance"
                      allowNegative
                      value={balance}
                      onValueChange={setBalance}
                      className="w-full h-11 px-3.5 text-sm font-bold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="wal-acc" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nomor Rekening / Keterangan (Opsional)
                  </label>
                  <input
                    id="wal-acc"
                    type="text"
                    maxLength={40}
                    placeholder="Contoh: •••• 1234"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                  />
                </div>

                <div>
                  <span className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-2">Warna Kartu</span>
                  <div className="flex items-center gap-2.5">
                    {WALLET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Pilih warna ${c}`}
                        onClick={() => setColor(c)}
                        className={`w-8 h-8 rounded-lg border-2 border-black transition-transform ${
                          color === c ? 'nb-shadow-xs scale-110 ring-2 ring-black ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-neutral-50 border-2 border-black">
                  <IconPicker
                    value={icon}
                    onChange={(nextIcon) => {
                      setIcon(nextIcon);
                      setIconManuallyPicked(true);
                    }}
                    defaultFilter="wallet-logo"
                    title="Logo Bank / Ikon Dompet"
                    helperText="Otomatis cocokkan nama"
                    compact
                  />
                </div>

                {error && (
                  <p className="text-xs font-bold text-black bg-[#FB7185] border-2 border-black rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      <ConfirmDialog
        isOpen={pendingSave !== null}
        variant="primary"
        title={editingWallet ? 'Simpan Perubahan Dompet?' : 'Tambah Dompet Baru?'}
        description={
          pendingSave
            ? `${editingWallet ? 'Perbarui' : 'Tambahkan'} dompet "${pendingSave.name}" dengan saldo ${formatRupiah(
                pendingSave.balance,
                hideBalances
              )}?`
            : ''
        }
        confirmLabel="Ya, Simpan"
        onCancel={() => setPendingSave(null)}
        onConfirm={handleConfirmSave}
      />

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Hapus Dompet?"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus dompet "${deleteTarget.name}" dengan saldo ${formatRupiah(
                deleteTarget.balance,
                hideBalances
              )}? Tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteWallet(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
