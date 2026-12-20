import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Tags, Trash2, X } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../data/seed';
import { Category, IconKey } from '../types/finance';
import { CategoryIcon, suggestIconForCategoryName } from './CategoryIcon';
import { ConfirmDialog } from './ConfirmDialog';
import { IconPicker } from './IconPicker';
import { ModalPortal } from './ModalPortal';

export const CATEGORY_COLOR_OPTIONS = [
  '#059669',
  '#0D9488',
  '#0284C7',
  '#2563EB',
  '#7C3AED',
  '#C026D3',
  '#DB2777',
  '#E11D48',
  '#D97706',
  '#16A34A',
  '#64748B',
];

interface CategoryModalProps {
  isOpen: boolean;
  categories: Category[];
  initialType?: 'income' | 'expense';
  onClose: () => void;
  onAddCategory: (input: Omit<Category, 'id'>) => Category;
  onUpdateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void;
  onDeleteCategory: (id: string) => void;
}

export function CategoryModal({
  isOpen,
  categories,
  initialType = 'expense',
  onClose,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}: CategoryModalProps) {
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>(initialType);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [typeInput, setTypeInput] = useState<'expense' | 'income'>(initialType);
  const [iconInput, setIconInput] = useState<IconKey>('shopping-bag');
  const [iconManuallyPicked, setIconManuallyPicked] = useState(false);
  const [colorInput, setColorInput] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [error, setError] = useState('');
  const [pendingSave, setPendingSave] = useState<Omit<Category, 'id'> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialType);
    setEditingId(null);
    setNameInput('');
    setTypeInput(initialType);
    setIconInput(initialType === 'income' ? 'briefcase' : 'shopping-bag');
    setIconManuallyPicked(false);
    setColorInput(initialType === 'income' ? '#059669' : '#E11D48');
    setError('');
    setPendingSave(null);
    setDeleteTarget(null);
  }, [isOpen, initialType]);

  const missingSuggestionsForTab = useMemo(() => {
    const existingNames = new Set(
      categories
        .filter((c) => c.type === activeTab)
        .map((c) => c.name.trim().toLowerCase())
    );
    const existingIds = new Set(categories.map((c) => c.id));
    return DEFAULT_CATEGORIES.filter(
      (d) =>
        d.type === activeTab &&
        !existingIds.has(d.id) &&
        !existingNames.has(d.name.trim().toLowerCase())
    );
  }, [categories, activeTab]);

  if (!isOpen) return null;

  const listForTab = categories.filter((c) => c.type === activeTab);

  const resetForm = (nextType: 'expense' | 'income' = activeTab) => {
    setEditingId(null);
    setNameInput('');
    setTypeInput(nextType);
    setIconInput(nextType === 'income' ? 'briefcase' : 'shopping-bag');
    setIconManuallyPicked(false);
    setColorInput(nextType === 'income' ? '#059669' : '#E11D48');
    setError('');
  };

  const handleStartEdit = (cat: Category) => {
    setEditingId(cat.id);
    setNameInput(cat.name);
    setTypeInput(cat.type);
    setIconInput(cat.icon);
    setIconManuallyPicked(true);
    setColorInput(cat.color);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (cleanName.length < 2) {
      setError('Nama kategori minimal 2 karakter.');
      return;
    }
    const duplicate = categories.find(
      (c) =>
        c.id !== editingId &&
        c.type === typeInput &&
        c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setError(`Kategori "${duplicate.name}" sudah ada pada tipe ini.`);
      return;
    }
    setError('');
    setPendingSave({
      name: cleanName.slice(0, 50),
      type: typeInput,
      icon: iconInput,
      color: colorInput,
    });
  };

  const executeSave = () => {
    if (!pendingSave) return;
    if (editingId) {
      onUpdateCategory(editingId, pendingSave);
    } else {
      onAddCategory(pendingSave);
    }
    setActiveTab(pendingSave.type);
    resetForm(pendingSave.type);
    setPendingSave(null);
  };

  const handleQuickAddSuggestion = (preset: Category) => {
    onAddCategory({
      name: preset.name,
      type: preset.type,
      icon: preset.icon,
      color: preset.color,
    });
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
        aria-labelledby="category-modal-title"
      >
        <div className="animate-modal-panel w-full max-w-xl bg-white rounded-2xl nb-card max-h-[90dvh] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#FDE047] text-black shrink-0">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg border-2 border-black bg-white text-black flex items-center justify-center shrink-0">
                <Tags className="w-4.5 h-4.5" />
              </span>
              <div>
                <h2 id="category-modal-title" className="text-lg font-display font-extrabold text-black">
                  Kelola Kategori Kustom
                </h2>
                <p className="text-xs font-bold text-black/80 mt-0.5">
                  Pilih ikon atau logo layanan yang pas untuk setiap kategori
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup kelola kategori"
              className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-neutral-100 text-black flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1">
            {/* Add / Edit Form */}
            <form onSubmit={handleSubmit} className="bg-neutral-50 border-2 border-black rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: colorInput }}
                  >
                    <CategoryIcon icon={iconInput} className="w-4 h-4" />
                  </span>
                  <h3 className="text-sm font-display font-extrabold text-black">
                    {editingId ? 'Ubah Kategori' : 'Tambah Kategori Baru'}
                  </h3>
                </div>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => resetForm(activeTab)}
                    className="btn-press px-2.5 py-1 rounded-lg border-2 border-black bg-white text-xs font-bold text-black hover:bg-[#FDE047]"
                  >
                    Batal Ubah
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="cat-name-input" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Nama Kategori
                  </label>
                  <input
                    id="cat-name-input"
                    type="text"
                    maxLength={50}
                    value={nameInput}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setNameInput(nextVal);
                      if (!iconManuallyPicked) {
                        setIconInput(suggestIconForCategoryName(nextVal, typeInput));
                      }
                      setError('');
                    }}
                    placeholder="Mis. Kopi, PLN, Shopee, GoPay, Bonus"
                    className="w-full h-11 px-3.5 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl focus:outline-none focus:bg-[#FFFBEB]"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="cat-type-input" className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-1.5">
                    Tipe
                  </label>
                  <select
                    id="cat-type-input"
                    value={typeInput}
                    onChange={(e) => {
                      const nextType = e.target.value as 'expense' | 'income';
                      setTypeInput(nextType);
                      if (!iconManuallyPicked) {
                        setIconInput(suggestIconForCategoryName(nameInput, nextType));
                      }
                    }}
                    className="w-full h-11 px-3 text-sm font-semibold text-black bg-white border-2 border-black rounded-xl"
                  >
                    <option value="expense">Pengeluaran</option>
                    <option value="income">Pemasukan</option>
                  </select>
                </div>
              </div>

              {/* Color Swatches */}
              <div>
                <span className="block text-xs font-extrabold uppercase tracking-wider text-neutral-700 mb-2">Warna Label</span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLOR_OPTIONS.map((hex) => {
                    const selected = colorInput === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setColorInput(hex)}
                        aria-label={`Pilih warna ${hex}`}
                        className={`w-7 h-7 rounded-lg border-2 border-black transition-transform ${
                          selected ? 'nb-shadow-xs scale-110 ring-2 ring-black ring-offset-2' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Icon & Logo Picker */}
              <IconPicker
                value={iconInput}
                onChange={(nextIcon) => {
                  setIconInput(nextIcon);
                  setIconManuallyPicked(true);
                }}
                title="Ikon & Logo"
                helperText="Otomatis menyesuaikan nama"
              />

              {error && (
                <p role="alert" className="text-xs font-bold text-black bg-[#FB7185] border-2 border-black rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-press h-10 inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#34D399] hover:bg-[#10B981] border-2 border-black nb-shadow-xs text-black text-xs font-extrabold"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{editingId ? 'Simpan Perubahan Kategori' : 'Tambah Kategori'}</span>
                </button>
              </div>
            </form>

            {/* Existing Categories List */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 border-2 border-black rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('expense')}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-colors ${
                    activeTab === 'expense'
                      ? 'bg-[#FB7185] text-black border-2 border-black'
                      : 'text-neutral-700 border-2 border-transparent'
                  }`}
                >
                  Pengeluaran ({categories.filter((c) => c.type === 'expense').length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('income')}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-colors ${
                    activeTab === 'income'
                      ? 'bg-[#34D399] text-black border-2 border-black'
                      : 'text-neutral-700 border-2 border-transparent'
                  }`}
                >
                  Pemasukan ({categories.filter((c) => c.type === 'income').length})
                </button>
              </div>

              {missingSuggestionsForTab.length > 0 && (
                <div className="bg-[#FEF9C3] text-black border-2 border-black nb-shadow-xs rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-black">
                      Tambah Cepat Opsi {activeTab === 'income' ? 'Pemasukan' : 'Pengeluaran'} Lainnya
                    </span>
                    <button
                      type="button"
                      onClick={() => missingSuggestionsForTab.forEach(handleQuickAddSuggestion)}
                      className="text-[11px] font-extrabold text-black underline whitespace-nowrap"
                    >
                      + Tambahkan Semua ({missingSuggestionsForTab.length})
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {missingSuggestionsForTab.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleQuickAddSuggestion(preset)}
                        className="btn-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border-2 border-black hover:bg-[#34D399] text-xs font-bold text-black"
                      >
                        <span
                          className="w-4 h-4 rounded border border-black flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: preset.color }}
                        >
                          <CategoryIcon icon={preset.icon} className="w-2.5 h-2.5" />
                        </span>
                        <span>+ {preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="divide-y-2 divide-neutral-200 border-2 border-black rounded-2xl overflow-hidden">
                {listForTab.map((cat) => {
                  const canDelete = listForTab.length > 1;
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white hover:bg-[#FEF9C3]/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                        </span>
                        <span className="text-sm font-bold text-black truncate">{cat.name}</span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cat)}
                          aria-label={`Ubah kategori ${cat.name}`}
                          className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FDE047] hover:text-black flex items-center justify-center text-neutral-600 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Hapus kategori ${cat.name}`}
                          title={canDelete ? 'Hapus kategori' : 'Minimal 1 kategori harus dipertahankan'}
                          className="btn-press w-8 h-8 rounded-lg border-2 border-transparent hover:border-black hover:bg-[#FB7185] hover:text-black flex items-center justify-center text-neutral-600 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <ConfirmDialog
          isOpen={pendingSave !== null}
          variant="primary"
          title={editingId ? 'Simpan Perubahan Kategori?' : 'Tambah Kategori Baru?'}
          description={
            pendingSave
              ? `${editingId ? 'Perbarui' : 'Tambahkan'} kategori ${
                  pendingSave.type === 'income' ? 'pemasukan' : 'pengeluaran'
                } "${pendingSave.name}"?`
              : ''
          }
          confirmLabel={editingId ? 'Ya, Simpan' : 'Ya, Tambahkan'}
          onCancel={() => setPendingSave(null)}
          onConfirm={executeSave}
        />

        <ConfirmDialog
          isOpen={deleteTarget !== null}
          variant="danger"
          title="Hapus Kategori?"
          description={
            deleteTarget
              ? `Kategori "${deleteTarget.name}" akan dihapus dari daftar pilihan. Transaksi lama tetap tersimpan.`
              : ''
          }
          confirmLabel="Ya, Hapus"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) {
              if (editingId === deleteTarget.id) {
                resetForm(activeTab);
              }
              onDeleteCategory(deleteTarget.id);
              setDeleteTarget(null);
            }
          }}
        />
      </div>
    </ModalPortal>
  );
}
