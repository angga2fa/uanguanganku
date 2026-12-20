import { useState } from 'react';
import { Check, Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ModalPortal } from './ModalPortal';

interface PWAInstallButtonProps {
  variant?: 'header' | 'settings' | 'compact';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { canNativeInstall, isIOS, isInstalled, installing, triggerInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
          <Check className="w-4 h-4 shrink-0" />
          <span>Aplikasi sudah terpasang di perangkat ini</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (canNativeInstall) {
      await triggerInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else if (variant === 'settings') {
      setShowIOSGuide(true);
    }
  };

  if (variant !== 'settings' && !canNativeInstall && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'settings' ? (
        <button
          type="button"
          onClick={handleClick}
          disabled={installing}
          className="btn-press inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-extrabold border-2 border-black nb-shadow-xs bg-[#34D399] hover:bg-[#10B981] text-black disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{canNativeInstall ? 'Pasang Aplikasi (PWA)' : 'Cara Pasang ke Layar Utama'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={installing}
          title="Pasang Catatan sebagai aplikasi"
          className={`btn-press inline-flex items-center gap-1.5 px-2.5 text-xs font-extrabold border-2 border-black nb-shadow-xs bg-[#FDE047] hover:bg-yellow-300 text-black disabled:opacity-60 ${
            variant === 'compact' ? 'h-9 rounded-xl' : 'h-10 rounded-lg'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span className={variant === 'compact' ? 'hidden sm:inline' : ''}>Pasang</span>
        </button>
      )}

      {showIOSGuide && (
        <ModalPortal onClose={() => setShowIOSGuide(false)}>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
            className="animate-modal-overlay fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <div className="animate-modal-panel w-full max-w-sm bg-white rounded-xl nb-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-lg border-2 border-black bg-[#34D399] text-black flex items-center justify-center">
                    <Smartphone className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 id="pwa-guide-title" className="text-sm font-extrabold text-black">
                      Pasang ke Layar Utama
                    </h2>
                    <p className="text-xs text-neutral-600">Akses Catatan layaknya aplikasi native</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan pasang"
                  className="btn-press w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-black hover:bg-neutral-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2.5 text-xs text-neutral-700 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md border-2 border-black bg-[#FDE047] text-black font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>
                      Ketuk tombol <strong className="inline-flex items-center gap-1 text-black"><Share className="w-3.5 h-3.5" /> Bagikan (Share)</strong> di bilah Safari bawah.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md border-2 border-black bg-[#FDE047] text-black font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Gulir dan pilih <strong className="inline-flex items-center gap-1 text-black"><PlusSquare className="w-3.5 h-3.5" /> Tambah ke Layar Utama</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-md border-2 border-black bg-[#FDE047] text-black font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>Ketuk <strong className="text-black">Tambah</strong> di pojok kanan atas.</span>
                  </li>
                </ol>
              ) : (
                <p className="text-xs text-neutral-700 leading-relaxed">
                  Buka menu browser Anda (ikon tiga titik di Chrome / Edge) lalu pilih{' '}
                  <strong className="text-black">Pasang aplikasi</strong> atau{' '}
                  <strong className="text-black">Install Catatan</strong>.
                </p>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="btn-press px-4 py-2 rounded-lg text-xs font-extrabold border-2 border-black nb-shadow-xs bg-[#34D399] hover:bg-[#10B981] text-black"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="animate-reveal fixed bottom-20 lg:bottom-5 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg nb-card-sm bg-[#FDE047] text-black text-xs font-extrabold"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode Offline · Perubahan tersimpan saat tersambung kembali</span>
    </div>
  );
}
