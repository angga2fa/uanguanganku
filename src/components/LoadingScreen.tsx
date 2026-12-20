import React from 'react';

interface LoadingScreenProps {
  title?: string;
  subtitle?: string;
  accent?: 'emerald' | 'yellow' | 'sky';
}

export function LoadingScreen({
  title = 'Menyiapkan Catatan...',
  subtitle = 'Memuat dompet, transaksi, dan ringkasan keuangan Anda',
  accent = 'emerald',
}: LoadingScreenProps) {
  const badgeBg =
    accent === 'yellow'
      ? 'bg-[#FDE047]'
      : accent === 'sky'
      ? 'bg-[#38BDF8]'
      : 'bg-[#34D399]';

  return (
    <div
      className="min-h-screen bg-white flex items-center justify-center p-5 transition-colors"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="animate-view-enter w-full max-w-sm bg-white nb-card rounded-2xl p-7 sm:p-8 flex flex-col items-center text-center gap-5">
        {/* Animated Neo-Brutalist Emblem + Ledger Bars */}
        <div className="relative flex items-center justify-center pt-1">
          <div className="relative">
            {/* Back offset card */}
            <div
              className="absolute inset-0 translate-x-2 translate-y-2 rounded-2xl bg-[#FDE047] border-2 border-black"
              aria-hidden="true"
            />
            {/* Main floating brand tile */}
            <div
              className={`animate-loader-float relative w-16 h-16 rounded-2xl ${badgeBg} text-black border-2 border-black flex items-center justify-center font-display font-extrabold text-3xl select-none`}
            >
              C
            </div>
            {/* Bouncing mini coin badge */}
            <span
              className="animate-loader-coin absolute -top-2.5 -right-2.5 w-7 h-7 rounded-lg bg-[#38BDF8] text-black border-2 border-black nb-shadow-xs flex items-center justify-center text-xs font-extrabold"
              aria-hidden="true"
            >
              Rp
            </span>
          </div>
        </div>

        {/* 3 Rhythmic Ledger Bars */}
        <div className="flex items-end justify-center gap-2 h-8" aria-hidden="true">
          <span
            className="animate-loader-bar w-2.5 h-7 rounded-md bg-[#34D399] border-2 border-black origin-bottom"
            style={{ animationDelay: '0ms' }}
          />
          <span
            className="animate-loader-bar w-2.5 h-8 rounded-md bg-[#FDE047] border-2 border-black origin-bottom"
            style={{ animationDelay: '160ms' }}
          />
          <span
            className="animate-loader-bar w-2.5 h-6 rounded-md bg-[#38BDF8] border-2 border-black origin-bottom"
            style={{ animationDelay: '320ms' }}
          />
          <span
            className="animate-loader-bar w-2.5 h-7 rounded-md bg-[#C4B5FD] border-2 border-black origin-bottom"
            style={{ animationDelay: '480ms' }}
          />
        </div>

        {/* Progress Bar */}
        <div className="w-full max-w-[220px] h-3.5 rounded-full border-2 border-black bg-neutral-100 overflow-hidden relative nb-shadow-xs">
          <div className="animate-loader-track absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-[#34D399] via-[#FDE047] to-[#38BDF8] border-r-2 border-black" />
        </div>

        {/* Copy */}
        <div className="space-y-1">
          <h2 className="text-base font-display font-extrabold text-black">
            {title}
          </h2>
          <p className="text-xs font-semibold text-neutral-600 leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
