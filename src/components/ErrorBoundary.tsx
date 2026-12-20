import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Terjadi gangguan sinkronisasi data.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Quota exceeded')) {
          readable =
            'Kuota harian database Firestore telah tercapai. Silakan coba lagi besok.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          if (parsed.path && parsed.path.includes('debtPayments')) {
            readable =
              'Aturan Firestore (Rules) untuk fitur cicilan utang belum diperbarui di Firebase Console Anda. Silakan tempel Rules terbaru di menu Firestore Database → Rules, klik Publish, lalu muat ulang aplikasi.';
          } else {
            readable =
              'Akses ke data cloud ditolak oleh aturan Firestore. Pastikan Rules terbaru sudah di-Publish di Firebase Console (project catatan-angga → Firestore Database → Rules) dan Anda masuk dengan akun Google yang terverifikasi.';
          }
        } else if (
          parsed.error.toLowerCase().includes('client is offline') ||
          parsed.error.toLowerCase().includes('unavailable')
        ) {
          readable =
            'Koneksi ke server Cloud Firestore terputus atau jaringan sedang tidak stabil. Periksa koneksi internet Anda lalu muat ulang aplikasi.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // Keep plain message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white nb-card rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg border-2 border-black bg-[#FB7185] text-black flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-black">
                  Gagal Memuat Data Akun
                </h2>
                <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
                  {this.state.message}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#34D399] hover:bg-[#10B981] text-black border-2 border-black nb-shadow-xs text-sm font-extrabold"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Muat Ulang Aplikasi</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
