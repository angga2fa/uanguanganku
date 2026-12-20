import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Plus, ScanLine, Trash2, X } from 'lucide-react';
import { Category, IconKey, Transaction, TransactionType, Wallet } from '../types/finance';
import {
  formatRupiah,
  getCurrentTimeHHMM,
  getTodayIsoDate,
  resolveDisplayTime,
} from '../utils/finance';
import { CategoryIcon, suggestIconForCategoryName } from './CategoryIcon';
import { CATEGORY_COLOR_OPTIONS } from './CategoryModal';
import { ConfirmDialog } from './ConfirmDialog';
import { CurrencyInput } from './CurrencyInput';
import { IconPicker } from './IconPicker';
import { ModalPortal } from './ModalPortal';

export interface TransactionPrefillData {
  type?: TransactionType;
  amount?: number;
  categoryId?: string;
  walletId?: string;
  date?: string;
  time?: string;
  note?: string;
  scanNonce?: number;
}

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallets: Wallet[];
  categories: Category[];
  initialTransaction?: Transaction | null;
  defaultType?: TransactionType;
  prefillData?: TransactionPrefillData | null;
  onOpenReceiptScanner?: () => void;
  onSave: (data: Omit<Transaction, 'id' | 'createdAt'>, editId?: string) => void;
  onDelete?: (id: string) => void;
  onQuickCreateWallet?: (name: string) => Wallet;
  onAddCategory?: (input: Omit<Category, 'id'>) => Category;
}

const QUICK_AMOUNTS = [25000, 50000, 100000, 250000, 500000];

export function TransactionModal({
  isOpen,
  onClose,
  wallets,
  categories,
  initialTransaction,
  defaultType = 'expense',
  prefillData,
  onOpenReceiptScanner,
  onSave,
  onDelete,
  onQuickCreateWallet,
  onAddCategory,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('');
  const [newWalletName, setNewWalletName] = useState('Dompet Tunai');
  const [toWalletId, setToWalletId] = useState('');
  const [date, setDate] = useState(getTodayIsoDate);
  const [time, setTime] = useState(getCurrentTimeHHMM);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingSave, setPendingSave] = useState<{
    data: Omit<Transaction, 'id' | 'createdAt'>;
    createWalletName?: string;
  } | null>(null);

  const [showAddCat, setShowAddCat] = useState(false);
  const [customCatName, setCustomCatName] = useState('');
  const [customCatIcon, setCustomCatIcon] = useState<IconKey>('shopping-bag');
  const [customIconManual, setCustomIconManual] = useState(false);
  const [customCatColor, setCustomCatColor] = useState<string>('#059669');
  const [customCatError, setCustomCatError] = useState('');
  const [pendingNewCat, setPendingNewCat] = useState<Omit<Category, 'id'> | null>(null);

  const wasOpenRef = useRef(false);
  const lastEditIdRef = useRef<string | undefined>(undefined);
  const lastScanNonceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      lastEditIdRef.current = undefined;
      lastScanNonceRef.current = undefined;
      return;
    }
    const editId = initialTransaction?.id;
    const scanNonce = prefillData?.scanNonce;
    const shouldInit =
      !wasOpenRef.current ||
      lastEditIdRef.current !== editId ||
      (scanNonce !== undefined && lastScanNonceRef.current !== scanNonce);
    if (!shouldInit) return;

    wasOpenRef.current = true;
    lastEditIdRef.current = editId;
    lastScanNonceRef.current = scanNonce;

    setError('');
    setConfirmDelete(false);
    setPendingSave(null);
    setNewWalletName('Dompet Tunai');
    setShowAddCat(false);
    setCustomCatName('');
    setCustomIconManual(false);
    setCustomCatError('');
    setPendingNewCat(null);

    if (initialTransaction) {
      setType(initialTransaction.type);
      setAmountInput(String(initialTransaction.amount));
      setCategoryId(initialTransaction.categoryId);
      setWalletId(initialTransaction.walletId);
      setToWalletId(
        initialTransaction.toWalletId ||
          wallets.find((w) => w.id !== initialTransaction.walletId)?.id ||
          ''
      );
      setDate(initialTransaction.date);
      setTime(
        resolveDisplayTime(initialTransaction.time, initialTransaction.createdAt) ||
          getCurrentTimeHHMM()
      );
      setNote(initialTransaction.note);
    } else if (prefillData) {
      const nextType = prefillData.type || defaultType;
      const targetCatType = nextType === 'income' ? 'income' : 'expense';
      const validMatchedCat = prefillData.categoryId
        ? categories.find((c) => c.id === prefillData.categoryId && c.type === targetCatType)
        : undefined;
      const fallbackCat = categories.find((c) => c.type === targetCatType);

      setType(nextType);
      setAmountInput(prefillData.amount && prefillData.amount > 0 ? String(prefillData.amount) : '');
      setCategoryId(validMatchedCat?.id || fallbackCat?.id || '');
      setWalletId(prefillData.walletId || wallets[0]?.id || '');
      setToWalletId(wallets[1]?.id || wallets[0]?.id || '');
      setDate(prefillData.date || getTodayIsoDate());
      setTime(prefillData.time || getCurrentTimeHHMM());
      setNote(prefillData.note || '');
    } else {
      const nextType = defaultType;
      setType(nextType);
      setAmountInput('');
      const firstCat = categories.find((c) => c.type === (nextType === 'income' ? 'income' : 'expense'));
      setCategoryId(firstCat?.id || '');
      setWalletId(wallets[0]?.id || '');
      setToWalletId(wallets[1]?.id || wallets[0]?.id || '');
      setDate(getTodayIsoDate());
      setTime(getCurrentTimeHHMM());
      setNote('');
    }
  }, [isOpen, initialTransaction, defaultType, prefillData, categories, wallets]);

  if (!isOpen) return null;

  const filteredCategories = categories.filter(
    (c) => c.type === (type === 'income' ? 'income' : 'expense')
  );

  const numericAmount = Number(amountInput.replace(/[^\d]/g, '')) || 0;
  const selectedWallet = wallets.find((w) => w.id === walletId);
  const effectiveAvailableBalance = (() => {
    if (!selectedWallet) return 0;
    let available = selectedWallet.balance;
    if (initialTransaction) {
      if (initialTransaction.walletId === selectedWallet.id) {
        if (initialTransaction.type === 'expense' || initialTransaction.type === 'transfer') {
          available += initialTransaction.amount;
        } else if (initialTransaction.type === 'income') {
          available -= initialTransaction.amount;
        }
      }
      if (initialTransaction.type === 'transfer' && initialTransaction.toWalletId === selectedWallet.id) {
        available -= initialTransaction.amount;
      }
    }
    return available;
  })();

  const showInsufficientWarning =
    (type === 'expense' || type === 'transfer') &&
    selectedWallet !== undefined &&
    numericAmount > 0 &&
    numericAmount > effectiveAvailableBalance;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setError('');
    setShowAddCat(false);
    setCustomCatError('');
    if (nextType !== 'transfer') {
      const matchingCat = categories.find((c) => c.type === nextType);
      if (matchingCat) setCategoryId(matchingCat.id);
    }
  };

  const handleRequestCreateCustomCategory = () => {
    if (!onAddCategory || type === 'transfer') return;
    const clean = customCatName.trim();
    if (clean.length < 2) {
      setCustomCatError('Nama kategori minimal 2 karakter.');
      return;
    }
    const catType: 'income' | 'expense' = type === 'income' ? 'income' : 'expense';
    const duplicate = categories.find(
      (c) => c.type === catType && c.name.trim().toLowerCase() === clean.toLowerCase()
    );
    if (duplicate) {
      setCustomCatError(`Kategori "${duplicate.name}" sudah tersedia.`);
      return;
    }
    setCustomCatError('');
    setPendingNewCat({
      name: clean.slice(0, 50),
      type: catType,
      icon: customCatIcon,
      color: customCatColor,
    });
  };

  const executeCreateCustomCategory = () => {
    if (!pendingNewCat || !onAddCategory) return;
    const created = onAddCategory(pendingNewCat);
    setCategoryId(created.id);
    setPendingNewCat(null);
    setCustomCatName('');
    setShowAddCat(false);
    setCustomCatError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!numericAmount || numericAmount <= 0) {
      setError('Masukkan nominal transaksi lebih dari Rp 0.');
      return;
    }

    let createWalletName: string | undefined;
    if (wallets.length === 0) {
      if (type === 'transfer') {
        setError('Tambahkan minimal 2 dompet terlebih dahulu untuk melakukan transfer.');
        return;
      }
      if (!newWalletName.trim() || !onQuickCreateWallet) {
        setError('Masukkan nama dompet awal untuk menyimpan transaksi.');
        return;
      }
      createWalletName = newWalletName.trim();
    } else if (!walletId) {
      setError('Pilih dompet sumber terlebih dahulu.');
      return;
    }

    if (type === 'transfer') {
      if (wallets.length < 2 || !toWalletId || toWalletId === walletId) {
        setError('Dompet tujuan transfer harus berbeda dengan dompet asal (minimal 2 dompet).');
        return;
      }
    } else if (!categoryId) {
      setError('Pilih kategori transaksi.');
      return;
    }
    if (!date) {
      setError('Pilih tanggal transaksi.');
      return;
    }

    setPendingSave({
      createWalletName,
      data: {
        type,
        amount: numericAmount,
        categoryId: type === 'transfer' ? 'transfer' : categoryId,
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : undefined,
        date,
        time: time || getCurrentTimeHHMM(),
        note: note.trim() || (type === 'transfer' ? 'Transfer antar dompet' : ''),
      },
    });
  };

  const handleConfirmSave = () => {
    if (!pendingSave) return;
    let resolvedWalletId = pendingSave.data.walletId;
    if (pendingSave.createWalletName && onQuickCreateWallet) {
      const created = onQuickCreateWallet(pendingSave.createWalletName);
      resolvedWalletId = created.id;
    }
    onSave(
      {
        ...pendingSave.data,
        walletId: resolvedWalletId,
      },
      initialTransaction?.id
    );
    setPendingSave(null);
    onClose();
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
      >
        <div className="animate-modal-panel w-full max-w-lg bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 sm:px-6 py-4 border-b-2 border-black bg-[#34D399] text-black shrink-0">
            <h2 id="tx-modal-title" className="text-lg font-display font-extrabold text-black truncate">
              {initialTransaction ? 'Ubah Transaksi' : 'Catat Transaksi Baru'}
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              {!initialTransaction && onOpenReceiptScanner && (
                <button
                  type="button"
                  onClick={onOpenReceiptScanner}
                  className="btn-press h-9 inline-flex items-center gap-1.5 px-3 rounded-lg border-2 border-black bg-[#FDE047] hover:bg-yellow-300 text-black text-xs font-extrabold nb-shadow-xs"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Scan Struk</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form transaksi"
                className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-black flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
            {/* Segmented Type Selector */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 border-2 border-black rounded-xl" role="tablist" aria-label="Tipe transaksi">
              {(
                [
                  { id: 'expense', label: 'Pengeluaran' },
                  { id: 'income', label: 'Pemasukan' },
                  { id: 'transfer', label: 'Transfer' },
                ] as const
              ).map((tab) => {
                const active = type === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTypeChange(tab.id)}
                    className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap ${
                      active
                        ? tab.id === 'expense'
                          ? 'bg-[#FB7185] text-black border-2 border-black'
                          : tab.id === 'income'
                          ? 'bg-[#34D399] text-black border-2 border-black'
                          : 'bg-[#38BDF8] text-black border-2 border-black'
                        : 'text-neutral-700 hover:text-black border-2 border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Nominal Input */}
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                Nominal (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-extrabold text-neutral-700">
                  Rp
                </span>
                <CurrencyInput
                  id="tx-amount"
                  placeholder="0"
                  value={amountInput}
                  onValueChange={(digits) => {
                    setAmountInput(digits);
                    setError('');
                  }}
                  className="w-full h-13 pl-12 pr-4 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB] transition-colors"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmountInput(String(preset));
                      setError('');
                    }}
                    className="btn-press px-2.5 py-1 text-xs font-bold rounded-lg border-2 border-black bg-white text-black hover:bg-[#FDE047] tabular-nums"
                  >
                    +{(preset / 1000).toLocaleString('id-ID')}rb
                  </button>
                ))}
              </div>
            </div>

            {/* Category Grid (hidden for transfer) */}
            {type !== 'transfer' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700">
                    Kategori
                  </span>
                  {onAddCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddCat((prev) => !prev);
                        setCustomCatError('');
                        setCustomIconManual(false);
                        setCustomCatColor(type === 'income' ? '#059669' : '#E11D48');
                        setCustomCatIcon(type === 'income' ? 'briefcase' : 'shopping-bag');
                      }}
                      className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-black bg-[#FDE047] hover:bg-yellow-300 text-black text-xs font-extrabold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddCat ? 'Tutup Form' : 'Kategori Baru'}</span>
                    </button>
                  )}
                </div>

                {showAddCat && onAddCategory && (
                  <div className="animate-reveal mb-3 p-3.5 rounded-xl bg-neutral-50 border-2 border-black space-y-3">
                    <div>
                      <label htmlFor="tx-custom-cat-name" className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-700 mb-1">
                        Nama Kategori {type === 'income' ? 'Pemasukan' : 'Pengeluaran'} Baru
                      </label>
                      <input
                        id="tx-custom-cat-name"
                        type="text"
                        maxLength={50}
                        value={customCatName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomCatName(val);
                          if (!customIconManual) {
                            setCustomCatIcon(
                              suggestIconForCategoryName(val, type === 'income' ? 'income' : 'expense')
                            );
                          }
                          setCustomCatError('');
                        }}
                        placeholder="Mis. Kopi, Cicilan Motor, Shopee, Penjualan Toko"
                        className="w-full px-3 py-2 text-xs font-semibold text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {CATEGORY_COLOR_OPTIONS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setCustomCatColor(hex)}
                          aria-label={`Warna ${hex}`}
                          className={`w-6 h-6 rounded-md border-2 border-black transition-transform ${
                            customCatColor === hex ? 'scale-110 ring-2 ring-black ring-offset-1' : ''
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    <IconPicker
                      compact
                      title="Ikon & Logo"
                      value={customCatIcon}
                      onChange={(nextIcon) => {
                        setCustomCatIcon(nextIcon);
                        setCustomIconManual(true);
                      }}
                    />

                    {customCatError && (
                      <p role="alert" className="text-xs font-bold text-black bg-[#FB7185] border-2 border-black rounded-lg px-2.5 py-1.5">
                        {customCatError}
                      </p>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddCat(false);
                          setCustomCatError('');
                        }}
                        className="px-3 py-1.5 rounded-lg border-2 border-black bg-white text-xs font-bold text-black hover:bg-neutral-100"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleRequestCreateCustomCategory}
                        className="px-3.5 py-1.5 rounded-lg border-2 border-black nb-shadow-xs text-xs font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                      >
                        Simpan Kategori
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-0.5">
                  {filteredCategories.map((cat) => {
                    const selected = categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(cat.id)}
                        className={`btn-press flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border-2 text-center ${
                          selected
                            ? 'border-black bg-[#FDE047] text-black nb-shadow-xs font-extrabold'
                            : 'border-black bg-white text-black hover:bg-[#FEF9C3]/60 font-semibold'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-white"
                          style={{ backgroundColor: cat.color }}
                        >
                          <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                        </span>
                        <span className="text-xs leading-tight line-clamp-1">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Wallets & Date */}
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 items-start">
              <div>
                {wallets.length === 0 && type !== 'transfer' ? (
                  <>
                    <label htmlFor="tx-new-wallet" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Buat Dompet Pertama
                    </label>
                    <input
                      id="tx-new-wallet"
                      type="text"
                      maxLength={80}
                      placeholder="Contoh: Dompet Tunai"
                      value={newWalletName}
                      onChange={(e) => setNewWalletName(e.target.value)}
                      className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </>
                ) : (
                  <>
                    <label htmlFor="tx-wallet" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      {type === 'transfer' ? 'Dari Dompet' : 'Dompet / Rekening'}
                    </label>
                    <select
                      id="tx-wallet"
                      value={walletId}
                      onChange={(e) => setWalletId(e.target.value)}
                      className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                    >
                      {wallets.length === 0 ? (
                        <option value="">Belum ada dompet</option>
                      ) : (
                        wallets.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} ({formatRupiah(w.balance)})
                          </option>
                        ))
                      )}
                    </select>
                  </>
                )}
              </div>

              {type === 'transfer' ? (
                <div>
                  <label htmlFor="tx-to-wallet" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Ke Dompet Tujuan
                  </label>
                  <select
                    id="tx-to-wallet"
                    value={toWalletId}
                    onChange={(e) => setToWalletId(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <label htmlFor="tx-date" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700">
                        Tanggal
                      </label>
                      {date !== getTodayIsoDate() && (
                        <button
                          type="button"
                          onClick={() => setDate(getTodayIsoDate())}
                          className="text-[10px] font-extrabold text-emerald-700 hover:underline whitespace-nowrap"
                        >
                          Hari ini
                        </button>
                      )}
                    </div>
                    <input
                      id="tx-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-11 px-3 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="tx-time" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Jam
                    </label>
                    <input
                      id="tx-time"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full h-11 px-3 text-sm font-bold font-mono text-black bg-white border-2 border-black rounded-xl"
                      required
                    />
                  </div>
                </div>
              )}
            </div>

            {showInsufficientWarning && selectedWallet && (
              <div
                role="status"
                className="animate-reveal flex items-start gap-2.5 rounded-xl border-2 border-black bg-[#FDE047] px-3.5 py-2.5 text-xs font-semibold text-black nb-shadow-xs"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-black" />
                <div className="leading-relaxed">
                  Saldo <strong>{selectedWallet.name}</strong> saat ini{' '}
                  <span className="font-mono font-extrabold">{formatRupiah(effectiveAvailableBalance)}</span>.{' '}
                  Mencatat nominal ini akan membuat saldo menjadi minus{' '}
                  <span className="font-mono font-extrabold">
                    {formatRupiah(effectiveAvailableBalance - numericAmount)}
                  </span>
                  .
                </div>
              </div>
            )}

            {type === 'transfer' && (
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tx-date-transfer" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Tanggal Transfer
                  </label>
                  <input
                    id="tx-date-transfer"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="tx-time-transfer" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Jam Transfer
                  </label>
                  <input
                    id="tx-time-transfer"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm font-bold font-mono text-black bg-white border-2 border-black rounded-xl"
                    required
                  />
                </div>
              </div>
            )}

            {/* Note */}
            <div>
              <label htmlFor="tx-note" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                Catatan
              </label>
              <textarea
                id="tx-note"
                rows={2}
                maxLength={200}
                placeholder="Contoh: Makan siang bersama tim"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB] resize-none leading-snug"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm font-bold text-black bg-[#FB7185] border-2 border-black rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {initialTransaction && onDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="btn-press h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border-2 border-black bg-[#FB7185] hover:bg-rose-400 nb-shadow-xs text-sm font-extrabold text-black"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-press h-10 px-4 rounded-xl border-2 border-black bg-white text-sm font-bold text-black hover:bg-neutral-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-press h-10 px-5 rounded-xl border-2 border-black nb-shadow-xs text-sm font-extrabold text-black bg-[#34D399] hover:bg-[#10B981]"
                >
                  {initialTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                </button>
              </div>
            </div>
          </form>
        </div>

        <ConfirmDialog
          isOpen={pendingSave !== null}
          variant="primary"
          title={initialTransaction ? 'Simpan Perubahan Transaksi?' : 'Simpan Transaksi Baru?'}
          description={
            pendingSave
              ? `${
                  pendingSave.data.type === 'income'
                    ? 'Pemasukan'
                    : pendingSave.data.type === 'transfer'
                    ? 'Transfer'
                    : 'Pengeluaran'
                } sebesar ${formatRupiah(pendingSave.data.amount)} akan ${
                  initialTransaction ? 'diperbarui' : 'dicatat'
                } pada dompet ${
                  pendingSave.createWalletName ||
                  wallets.find((w) => w.id === pendingSave.data.walletId)?.name ||
                  '-'
                }.`
              : ''
          }
          confirmLabel={initialTransaction ? 'Ya, Simpan Perubahan' : 'Ya, Simpan'}
          onCancel={() => setPendingSave(null)}
          onConfirm={handleConfirmSave}
        />

        {initialTransaction && onDelete && (
          <ConfirmDialog
            isOpen={confirmDelete}
            title="Hapus Transaksi Ini?"
            description={`Transaksi "${
              initialTransaction.note || 'Tanpa catatan'
            }" sebesar ${formatRupiah(
              initialTransaction.amount
            )} akan dihapus dan saldo dompet akan disesuaikan otomatis.`}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={() => {
              onDelete(initialTransaction.id);
              setConfirmDelete(false);
              onClose();
            }}
          />
        )}

        <ConfirmDialog
          isOpen={pendingNewCat !== null}
          variant="primary"
          title="Tambah Kategori Baru?"
          description={
            pendingNewCat
              ? `Tambahkan kategori ${
                  pendingNewCat.type === 'income' ? 'pemasukan' : 'pengeluaran'
                } "${pendingNewCat.name}" dan langsung gunakan pada transaksi ini?`
              : ''
          }
          confirmLabel="Ya, Tambahkan"
          onCancel={() => setPendingNewCat(null)}
          onConfirm={executeCreateCustomCategory}
        />
      </div>
    </ModalPortal>
  );
}
