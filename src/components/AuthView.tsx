import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { BookOpen, Check, Loader2, ShieldCheck, UserRound } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { ensureCloudUserProfile } from '../services/firestoreFinance';
import { AuthUser } from '../utils/auth';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthViewProps {
  onAuthenticated: (user: AuthUser) => void;
  onEnterGuest: () => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/configuration-not-found') {
    return 'Login Google belum aktif di Firebase project ini. Aktifkan metode login Google di Firebase Console terlebih dahulu.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Jendela login Google ditutup sebelum selesai.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Permintaan login sebelumnya dibatalkan. Silakan coba lagi.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up login diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain ini belum diizinkan pada pengaturan Firebase Auth.';
  }
  return err instanceof Error ? err.message : 'Gagal masuk dengan Google. Silakan coba lagi.';
}

export function AuthView({
  onAuthenticated,
  onEnterGuest,
}: AuthViewProps) {
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');

  const handleGoogleSignIn = async () => {
    setGoogleError('');
    setGoogleBusy(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const user = await ensureCloudUserProfile(credential.user);
      onAuthenticated(user);
    } catch (err) {
      setGoogleError(mapFirebaseAuthError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-3.5 sm:p-6 gap-5 sm:gap-6">
      <div className="w-full max-w-4xl flex items-center justify-end gap-2.5 empty:hidden">
        <PWAInstallButton variant="compact" />
      </div>

      <div className="animate-view-enter w-full max-w-4xl bg-white nb-card rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Showcase */}
        <div className="lg:col-span-5 bg-[#34D399] text-black p-6 sm:p-8 flex flex-col justify-between gap-6 sm:gap-8 border-b-2 lg:border-b-0 lg:border-r-2 border-black">
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#FDE047] text-black border-2 border-black nb-shadow-xs flex items-center justify-center font-display font-extrabold text-xl shrink-0">
                C
              </span>
              <span className="text-xl font-display font-extrabold tracking-tight text-black">
                Catatan
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold leading-tight text-balance text-black">
                Catat pemasukan dan pengeluaran harian lebih rapi.
              </h1>
              <p className="text-sm font-medium text-black/85 leading-relaxed">
                Pantau saldo dompet, anggaran bulanan, tagihan, dan catatan utang di satu tempat tanpa ribet.
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 sm:space-y-3 text-sm font-semibold text-black">
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-white border-2 border-black flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-black stroke-[3]" />
              </span>
              <span>Foto struk belanja untuk isi transaksi otomatis</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-white border-2 border-black flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-black stroke-[3]" />
              </span>
              <span>Atur dompet, rekening, anggaran, dan catatan utang</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-white border-2 border-black flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-black stroke-[3]" />
              </span>
              <span>Simpan ke akun Google atau pakai langsung tanpa login</span>
            </li>
          </ul>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white">
          <div className="w-full max-w-md mx-auto space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-black">
                <span className="w-6 h-6 rounded-md bg-[#38BDF8] text-black border-2 border-black flex items-center justify-center shrink-0">
                  <BookOpen className="w-3.5 h-3.5" />
                </span>
                <span>Mulai Mencatat</span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-display font-extrabold text-black">
                  Masuk ke Catatan
                </h2>
                <p className="text-sm font-medium text-neutral-700 mt-1.5 leading-relaxed">
                  Masuk dengan Google agar catatanmu aman dan tetap bisa dibuka dari HP atau perangkat lain.
                </p>
              </div>

              {googleError && (
                <p
                  role="alert"
                  className="text-sm font-bold text-black bg-[#FB7185] border-2 border-black nb-shadow-xs rounded-xl px-3.5 py-2.5"
                >
                  {googleError}
                </p>
              )}

              <button
                type="button"
                disabled={googleBusy}
                onClick={handleGoogleSignIn}
                className="btn-press w-full py-3.5 px-4 rounded-xl bg-[#FDE047] hover:bg-yellow-300 border-2 border-black nb-shadow-sm disabled:opacity-60 text-black text-sm font-extrabold flex items-center justify-center gap-3"
              >
                <span className="w-6 h-6 rounded-md bg-white border-2 border-black flex items-center justify-center shrink-0">
                  {googleBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}
                </span>
                <span>{googleBusy ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
              </button>

              <div className="flex items-center gap-3 py-0.5">
                <div className="h-0.5 flex-1 bg-neutral-200" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                  atau
                </span>
                <div className="h-0.5 flex-1 bg-neutral-200" />
              </div>

              <button
                type="button"
                disabled={googleBusy}
                onClick={onEnterGuest}
                className="btn-press w-full py-3 px-4 rounded-xl bg-white hover:bg-[#38BDF8] border-2 border-black nb-shadow-xs disabled:opacity-60 text-black text-sm font-extrabold flex items-center justify-center gap-2.5 transition-colors"
              >
                <UserRound className="w-4 h-4 shrink-0" />
                <span>Coba Tanpa Login (Mode Tamu)</span>
              </button>
            </div>

            <div className="bg-neutral-50 nb-card-sm rounded-xl p-4 flex items-start gap-3">
              <span className="w-7 h-7 rounded-lg bg-[#34D399] text-black border-2 border-black flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <p className="text-xs font-medium text-neutral-700 leading-relaxed">
                Kalau pakai <strong>Mode Tamu</strong>, catatan tersimpan di browser perangkat ini saja dan tetap bisa disambungkan ke akun Google kapan pun kamu mau.
              </p>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center">
        <a
          href="https://www.instagram.com/angga.alfarizi_/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="By: Angga Alfarizi di Instagram @angga.alfarizi_"
          className="btn-press inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-black bg-white nb-shadow-xs text-xs font-bold text-black hover:bg-[#FDE047] transition-colors"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
          <span>By: Angga Alfarizi</span>
        </a>
      </footer>
    </div>
  );
}
