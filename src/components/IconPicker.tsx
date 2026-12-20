import { useMemo, useRef, useState } from 'react';
import { ImageUp, Loader2, Search, Type, X } from 'lucide-react';
import { IconKey } from '../types/finance';
import {
  compressCustomLogoFile,
  formatBadgeIconKey,
  getBadgeIconText,
  isBadgeIconKey,
  isCustomLogoDataUrl,
  MAX_BADGE_TEXT_LENGTH,
} from '../utils/customLogo';
import { CategoryIcon, getIconLabel, ICON_LIBRARY, IconLibraryGroup } from './CategoryIcon';

type FilterTab = 'all' | IconLibraryGroup | 'custom';

interface IconPickerProps {
  value: IconKey;
  onChange: (icon: IconKey) => void;
  defaultFilter?: FilterTab;
  title?: string;
  helperText?: string;
  compact?: boolean;
}

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'icon', label: 'Ikon' },
  { id: 'wallet-logo', label: 'Bank & E-Wallet' },
  { id: 'brand-logo', label: 'Layanan & Toko' },
  { id: 'custom', label: 'Custom Logo' },
];

export function IconPicker({
  value,
  onChange,
  defaultFilter = 'all',
  title = 'Pilih Ikon atau Logo',
  helperText,
  compact = false,
}: IconPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTab>(
    isCustomLogoDataUrl(value) || isBadgeIconKey(value) ? 'custom' : defaultFilter
  );
  const [query, setQuery] = useState('');
  const [badgeText, setBadgeText] = useState(() =>
    isBadgeIconKey(value) ? getBadgeIconText(value) : ''
  );
  const [uploading, setUploading] = useState(false);
  const [customError, setCustomError] = useState('');

  const filteredItems = useMemo(() => {
    if (activeFilter === 'custom') return [];
    const q = query.trim().toLowerCase();
    return ICON_LIBRARY.filter((entry) => {
      if (activeFilter !== 'all' && entry.group !== activeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.key.toLowerCase().includes(q) ||
        entry.keywords.some((kw) => kw.includes(q))
      );
    });
  }, [activeFilter, query]);

  const handleUploadCustomLogo = async (file: File | undefined) => {
    if (!file) return;
    setCustomError('');
    setUploading(true);
    try {
      const dataUrl = await compressCustomLogoFile(file);
      onChange(dataUrl);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Gagal memuat gambar logo.');
    } finally {
      setUploading(false);
    }
  };

  const handleApplyBadge = () => {
    setCustomError('');
    const next = formatBadgeIconKey(badgeText);
    if (!next) {
      setCustomError(`Masukkan teks logo 1–${MAX_BADGE_TEXT_LENGTH} karakter (contoh: BJB, KOPI, JNE).`);
      return;
    }
    onChange(next);
  };

  const isCustomActive = isCustomLogoDataUrl(value) || isBadgeIconKey(value);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-700">
          {title}: <span className="text-black">{getIconLabel(value)}</span>
        </span>
        {helperText && (
          <span className="text-[11px] font-semibold text-neutral-500">{helperText}</span>
        )}
      </div>

      {/* Filter tabs + compact search */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex flex-wrap gap-1">
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveFilter(tab.id);
                  setCustomError('');
                }}
                className={`btn-press px-2.5 py-1 rounded-lg border-2 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-black bg-[#FDE047] text-black nb-shadow-xs'
                    : 'border-black bg-white text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        {activeFilter !== 'custom' && (
          <div className="relative flex-1 min-w-[140px]">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari ikon / logo (mis. BCA, Telkomsel, Kopi)..."
              aria-label="Cari ikon atau logo"
              className="w-full h-8 pl-8 pr-2.5 text-xs font-semibold text-black bg-white border-2 border-black rounded-lg focus:outline-none focus:bg-[#FFFBEB]"
            />
          </div>
        )}
      </div>

      {/* Custom Logo Panel */}
      {activeFilter === 'custom' ? (
        <div className="rounded-xl border-2 border-black bg-white p-3.5 space-y-3.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            onChange={(e) => {
              void handleUploadCustomLogo(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />

          {isCustomActive && (
            <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl border-2 border-black bg-[#ECFDF5]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-lg border-2 border-black bg-black text-white flex items-center justify-center shrink-0 overflow-hidden">
                  <CategoryIcon icon={value} className="w-6 h-6" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-black truncate">
                    {isCustomLogoDataUrl(value) ? 'Logo Gambar Aktif' : `Monogram "${getBadgeIconText(value)}" Aktif`}
                  </div>
                  <div className="text-[11px] font-medium text-neutral-600">
                    Siap digunakan di kartu &amp; riwayat
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBadgeText('');
                  onChange('wallet');
                }}
                aria-label="Hapus custom logo"
                className="btn-press w-8 h-8 rounded-lg border-2 border-black bg-white hover:bg-[#FB7185] text-black flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Option A: Upload Image Logo */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-700">
              Unggah Gambar Logo
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="btn-press w-full h-10 inline-flex items-center justify-center gap-2 px-3 rounded-xl border-2 border-black bg-[#38BDF8] hover:bg-sky-300 disabled:opacity-60 nb-shadow-xs text-xs font-extrabold text-black"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageUp className="w-4 h-4" />
              )}
              <span>{uploading ? 'Memproses Logo...' : 'Pilih Gambar (PNG, JPG, WEBP)'}</span>
            </button>
            <p className="text-[11px] font-medium text-neutral-500 leading-snug">
              Otomatis diperkecil ke ukuran persegi ringan agar cepat dimuat.
            </p>
          </div>

          {/* Option B: Custom Text / Monogram Badge */}
          <div className="space-y-1.5 pt-2 border-t border-neutral-200">
            <label
              htmlFor="custom-logo-badge-input"
              className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-700"
            >
              Atau Buat Logo Teks / Inisial
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Type className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  id="custom-logo-badge-input"
                  type="text"
                  maxLength={MAX_BADGE_TEXT_LENGTH}
                  value={badgeText}
                  onChange={(e) => {
                    setBadgeText(e.target.value);
                    setCustomError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyBadge();
                    }
                  }}
                  placeholder="Mis. BJB, WRC, KOPI"
                  className="w-full h-9 pl-8 pr-2.5 text-xs font-bold text-black bg-white border-2 border-black rounded-lg focus:outline-none focus:bg-[#FFFBEB]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyBadge}
                className="btn-press h-9 px-3.5 rounded-lg border-2 border-black bg-[#34D399] hover:bg-[#10B981] nb-shadow-xs text-xs font-extrabold text-black whitespace-nowrap"
              >
                Pakai
              </button>
            </div>
          </div>

          {customError && (
            <p role="alert" className="text-[11px] font-bold text-black bg-[#FB7185] border-2 border-black rounded-lg px-2.5 py-1.5">
              {customError}
            </p>
          )}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-5 px-3 text-center rounded-xl border-2 border-dashed border-neutral-300 text-xs font-semibold text-neutral-600 bg-white">
          Tidak ada ikon atau logo yang cocok dengan pencarian &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div
          className={`grid gap-1.5 overflow-y-auto pr-1 ${
            compact
              ? 'grid-cols-6 sm:grid-cols-8 max-h-36'
              : 'grid-cols-6 sm:grid-cols-9 max-h-48'
          }`}
        >
          {filteredItems.map((opt) => {
            const selected = value === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                title={opt.label}
                aria-label={`Pilih ${opt.label}`}
                aria-pressed={selected}
                onClick={() => onChange(opt.key)}
                className={`h-9 rounded-lg border-2 flex items-center justify-center transition-colors ${
                  selected
                    ? 'border-black bg-[#34D399] text-black nb-shadow-xs'
                    : 'border-black bg-white text-black hover:bg-[#FEF9C3]'
                }`}
              >
                <CategoryIcon icon={opt.key} className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
