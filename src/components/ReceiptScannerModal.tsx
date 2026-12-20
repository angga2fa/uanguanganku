import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ImageUp,
  Loader2,
  RefreshCw,
  ScanLine,
  Sparkles,
  X,
} from 'lucide-react';
import { Category, TransactionType } from '../types/finance';
import {
  formatDateId,
  formatMonthLabel,
  formatRupiah,
  getCurrentTimeHHMM,
  getTodayIsoDate,
} from '../utils/finance';
import { buildReceiptHistoryNote } from '../../shared/receiptScanner';
import { CategoryIcon } from './CategoryIcon';
import { ModalPortal } from './ModalPortal';

export interface ReceiptScanApplyPayload {
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string;
  time: string;
  note: string;
}

interface ScanReceiptApiResponse {
  isReceipt: boolean;
  merchantName: string;
  transactionType: 'expense' | 'income';
  totalAmount: number;
  date: string;
  time: string;
  suggestedCategoryId: string;
  items: string[];
  note: string;
  confidence: 'high' | 'medium' | 'low';
}

interface ReceiptScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  selectedMonth?: string;
  onApplyResult: (payload: ReceiptScanApplyPayload) => void;
}

async function compressReceiptImage(file: File): Promise<{
  previewUrl: string;
  imageBase64: string;
  mimeType: 'image/jpeg';
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar struk (JPG, PNG, atau WEBP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran file gambar terlalu besar (maksimal 15 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membuka file gambar. Coba pilih foto lain.'));
      el.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      throw new Error('Dimensi gambar tidak valid.');
    }

    const maxSide = 1080;
    const scale = Math.min(1, maxSide / Math.max(naturalW, naturalH));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const previewUrl = canvas.toDataURL('image/jpeg', 0.78);
    const imageBase64 = previewUrl.replace(/^data:image\/jpeg;base64,/, '');
    if (!imageBase64 || imageBase64.length < 32) {
      throw new Error('Gagal mengonversi foto struk.');
    }

    return {
      previewUrl,
      imageBase64,
      mimeType: 'image/jpeg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ReceiptScannerModal({
  isOpen,
  onClose,
  categories,
  selectedMonth,
  onApplyResult,
}: ReceiptScannerModalProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{
    imageBase64: string;
    mimeType: 'image/jpeg';
  } | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ScanReceiptApiResponse | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setPreviewUrl(null);
      setImagePayload(null);
      setCompressing(false);
      setScanning(false);
      setError('');
      setResult(null);
      setIsDragging(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const runScan = async (payload: { imageBase64: string; mimeType: 'image/jpeg' }) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    setScanning(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type })),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as Partial<ScanReceiptApiResponse> & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Gagal membaca struk pembelian.');
      }

      if (!data.isReceipt || typeof data.totalAmount !== 'number' || data.totalAmount <= 0) {
        throw new Error(data.error || 'Nominal total pada struk belum terbaca jelas.');
      }

      const items = Array.isArray(data.items) ? data.items : [];
      const merchantName = data.merchantName || 'Pembelian';

      setResult({
        isReceipt: true,
        merchantName,
        transactionType: data.transactionType === 'income' ? 'income' : 'expense',
        totalAmount: data.totalAmount,
        date: data.date || '',
        time: data.time || '',
        suggestedCategoryId: data.suggestedCategoryId || '',
        items,
        note: buildReceiptHistoryNote(merchantName, items, data.note || '', 200),
        confidence:
          data.confidence === 'high' || data.confidence === 'low' ? data.confidence : 'medium',
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Proses pemindaian terlalu lama. Pastikan koneksi lancar lalu coba lagi.');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan saat memindai struk. Coba lagi beberapa saat.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setScanning(false);
    }
  };

  const handleFilePicked = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setResult(null);
    setCompressing(true);
    try {
      const prepared = await compressReceiptImage(file);
      setPreviewUrl(prepared.previewUrl);
      const nextPayload = {
        imageBase64: prepared.imageBase64,
        mimeType: prepared.mimeType,
      };
      setImagePayload(nextPayload);
      setCompressing(false);
      await runScan(nextPayload);
    } catch (err) {
      setCompressing(false);
      setError(err instanceof Error ? err.message : 'Gagal memproses foto struk.');
    }
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setImagePayload(null);
    setError('');
    setResult(null);
    setScanning(false);
  };

  const matchedCategory = result?.suggestedCategoryId
    ? categories.find((c) => c.id === result.suggestedCategoryId)
    : categories.find((c) => c.type === (result?.transactionType || 'expense'));

  const handleUseResult = () => {
    if (!result) return;
    const fallbackCategory =
      categories.find((c) => c.id === result.suggestedCategoryId) ||
      categories.find((c) => c.type === result.transactionType) ||
      categories[0];

    onApplyResult({
      type: result.transactionType,
      amount: result.totalAmount,
      categoryId: fallbackCategory?.id || '',
      date: result.date || getTodayIsoDate(),
      time: result.time || getCurrentTimeHHMM(),
      note: buildReceiptHistoryNote(result.merchantName, result.items, result.note, 200),
    });
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !scanning) onClose();
        }}
        className="animate-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-receipt-title"
      >
        <div className="animate-modal-panel w-full max-w-lg bg-white rounded-2xl nb-card max-h-[90dvh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-black bg-[#FDE047] text-black shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg border-2 border-black bg-white flex items-center justify-center shrink-0">
                <ScanLine className="w-4 h-4 text-black" />
              </span>
              <div className="min-w-0">
                <h2 id="scan-receipt-title" className="text-lg font-display font-extrabold text-black truncate">
                  Scan Struk Pembelian
                </h2>
                <p className="text-[11px] font-bold text-black/75 truncate">
                  Foto atau unggah struk untuk isi transaksi otomatis
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={scanning}
              onClick={onClose}
              aria-label="Tutup scan struk"
              className="btn-press w-9 h-9 rounded-lg border-2 border-black bg-white hover:bg-neutral-100 disabled:opacity-50 text-black flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                void handleFilePicked(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => {
                void handleFilePicked(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />

            {!previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFilePicked(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-2xl border-2 border-dashed border-black p-6 text-center space-y-4 transition-colors ${
                  isDragging ? 'bg-[#FEF9C3]' : 'bg-neutral-50'
                }`}
              >
                <div className="w-14 h-14 mx-auto rounded-2xl border-2 border-black bg-[#34D399] nb-shadow-xs flex items-center justify-center text-black">
                  <ScanLine className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-display font-extrabold text-black">
                    Ambil atau Pilih Foto Struk
                  </h3>
                  <p className="text-xs font-medium text-neutral-600 leading-relaxed max-w-sm mx-auto">
                    Bisa untuk struk kasir minimarket, nota warung, faktur, maupun bukti transfer QRIS. Pastikan tulisan total pembayaran terlihat jelas.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="btn-press h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border-2 border-black bg-[#34D399] hover:bg-[#10B981] disabled:opacity-60 nb-shadow-xs text-black text-xs sm:text-sm font-extrabold"
                  >
                    {compressing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                    <span>{compressing ? 'Menyiapkan Foto...' : 'Buka Kamera'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => galleryInputRef.current?.click()}
                    className="btn-press h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border-2 border-black bg-white hover:bg-[#FDE047] disabled:opacity-60 nb-shadow-xs text-black text-xs sm:text-sm font-extrabold"
                  >
                    {compressing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageUp className="w-4 h-4" />}
                    <span>{compressing ? 'Memproses...' : 'Pilih dari Galeri'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Preview & Scanning Overlay */}
                <div className="relative rounded-2xl border-2 border-black bg-neutral-100 overflow-hidden">
                  <img
                    src={previewUrl}
                    alt="Pratinjau foto struk"
                    className="w-full max-h-60 object-contain mx-auto bg-neutral-900/5"
                  />
                  {scanning && (
                    <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-3 p-4 text-center">
                      <div className="w-12 h-12 rounded-xl border-2 border-black bg-[#FDE047] nb-shadow-xs flex items-center justify-center text-black">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                      <div className="bg-white border-2 border-black nb-shadow-xs rounded-xl px-4 py-2">
                        <div className="text-xs font-extrabold text-black">
                          Membaca isi struk...
                        </div>
                        <div className="text-[11px] font-semibold text-neutral-600 mt-0.5">
                          Mendeteksi toko, nominal total, tanggal, &amp; kategori
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Error State */}
                {error && !scanning && (
                  <div
                    role="alert"
                    className="animate-reveal rounded-xl border-2 border-black bg-[#FB7185] p-3.5 flex items-start gap-2.5 text-black nb-shadow-xs"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-2 flex-1 min-w-0">
                      <p className="text-xs font-extrabold leading-relaxed">{error}</p>
                      <div className="flex flex-wrap gap-2">
                        {imagePayload && (
                          <button
                            type="button"
                            onClick={() => void runScan(imagePayload)}
                            className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-black bg-white hover:bg-[#FDE047] text-[11px] font-extrabold text-black"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Coba Pindai Ulang</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleReset}
                          className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border-2 border-black bg-white hover:bg-neutral-100 text-[11px] font-extrabold text-black"
                        >
                          <span>Ganti Foto</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Result Card */}
                {result && !scanning && (
                  <div className="animate-reveal rounded-2xl border-2 border-black bg-[#ECFDF5] p-4 space-y-3.5 nb-shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                          Struk Berhasil Dibaca
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-neutral-700">
                        {result.confidence === 'high'
                          ? 'Akurasi Tinggi'
                          : result.confidence === 'medium'
                          ? 'Periksa Kembali'
                          : 'Hasil Perkiraan'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white border-2 border-black rounded-xl p-3.5">
                      <div>
                        <div className="text-[11px] font-bold text-neutral-600">Toko / Merchant</div>
                        <div className="text-sm font-extrabold text-black mt-0.5 truncate">
                          {result.merchantName}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-neutral-600">Total Pembayaran</div>
                        <div className="text-base font-extrabold font-mono text-rose-600 tabular-nums mt-0.5">
                          {formatRupiah(result.totalAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-neutral-600">Tanggal &amp; Jam</div>
                        <div className="text-xs font-bold text-black mt-0.5 tabular-nums">
                          {result.date ? formatDateId(result.date) : 'Hari ini'}
                          {result.time ? ` · ${result.time}` : ''}
                        </div>
                        {result.date && selectedMonth && result.date.slice(0, 7) !== selectedMonth && (
                          <div className="text-[10px] font-bold text-amber-800 mt-0.5">
                            Masuk ke {formatMonthLabel(result.date.slice(0, 7))}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-neutral-600">Saran Kategori</div>
                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                          {matchedCategory ? (
                            <>
                              <span
                                className="w-5 h-5 rounded-md border border-black flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: matchedCategory.color }}
                              >
                                <CategoryIcon icon={matchedCategory.icon} className="w-3 h-3" />
                              </span>
                              <span className="text-xs font-extrabold text-black truncate">
                                {matchedCategory.name}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-bold text-neutral-700">Sesuaikan di form</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {result.items.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-700">
                          Item Terdeteksi
                        </div>
                        <div className="bg-white border-2 border-black rounded-xl px-3 py-2 text-xs font-semibold text-neutral-800 space-y-0.5">
                          {result.items.map((item, idx) => (
                            <div key={`${item}-${idx}`} className="truncate">
                              • {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="text-xs font-semibold text-neutral-700 bg-white border-2 border-black rounded-xl px-3 py-2.5 leading-relaxed">
                      <span className="text-neutral-500 font-bold">Catatan riwayat: </span>
                      <span className="text-black break-words">{result.note}</span>
                    </div>
                  </div>
                )}

                {/* Bottom Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={handleReset}
                    className="btn-press h-10 px-3.5 rounded-xl border-2 border-black bg-white hover:bg-neutral-100 disabled:opacity-50 text-xs font-bold text-black"
                  >
                    Foto Lain
                  </button>

                  {result && !scanning && (
                    <button
                      type="button"
                      onClick={handleUseResult}
                      className="btn-press h-10 inline-flex items-center gap-1.5 px-4 rounded-xl border-2 border-black bg-[#34D399] hover:bg-[#10B981] nb-shadow-xs text-xs sm:text-sm font-extrabold text-black"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Gunakan ke Transaksi</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
