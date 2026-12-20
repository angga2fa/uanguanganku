import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { ModalPortal } from './ModalPortal';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Batal',
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const isPrimary = variant === 'primary';
  const resolvedConfirmLabel = confirmLabel ?? (isPrimary ? 'Ya, Lanjutkan' : 'Ya, Hapus');

  return (
    <ModalPortal onClose={onCancel}>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onCancel();
        }}
        className="animate-modal-overlay fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
      >
        <div className="animate-modal-panel w-full max-w-sm bg-white rounded-xl nb-card p-5 sm:p-6 space-y-4 max-h-[88dvh] overflow-y-auto">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`w-10 h-10 rounded-lg border-2 border-black flex items-center justify-center shrink-0 text-black ${
                  isPrimary ? 'bg-[#34D399]' : 'bg-[#FB7185]'
                }`}
              >
                {isPrimary ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </span>
              <h2 id="confirm-dialog-title" className="text-base font-extrabold text-black">
                {title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Tutup konfirmasi"
              className="btn-press w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center text-black hover:bg-neutral-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p id="confirm-dialog-desc" className="text-sm text-neutral-700 leading-relaxed">
            {description}
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="btn-press px-4 py-2 rounded-lg text-sm font-bold text-black bg-white border-2 border-black nb-shadow-xs hover:bg-neutral-100"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`btn-press px-4 py-2 rounded-lg text-sm font-extrabold text-black border-2 border-black nb-shadow-xs ${
                isPrimary
                  ? 'bg-[#34D399] hover:bg-[#10B981]'
                  : 'bg-[#FB7185] hover:bg-rose-400'
              }`}
            >
              {resolvedConfirmLabel}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
