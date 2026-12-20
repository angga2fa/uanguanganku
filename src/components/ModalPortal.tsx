import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface StackEntry {
  id: symbol;
  onClose?: () => void;
}

const modalStack: StackEntry[] = [];
let keydownBound = false;

function handleGlobalKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  if (modalStack.length === 0) return;

  const topEntry = modalStack[modalStack.length - 1];
  if (topEntry?.onClose) {
    event.preventDefault();
    event.stopPropagation();
    topEntry.onClose();
  }
}

function ensureKeydownListener() {
  if (typeof document === 'undefined' || keydownBound) return;
  document.addEventListener('keydown', handleGlobalKeydown, true);
  keydownBound = true;
}

function cleanupKeydownListenerIfEmpty() {
  if (typeof document === 'undefined' || !keydownBound || modalStack.length > 0) return;
  document.removeEventListener('keydown', handleGlobalKeydown, true);
  keydownBound = false;
}

interface ModalPortalProps {
  children: ReactNode;
  onClose?: () => void;
}

export function ModalPortal({ children, onClose }: ModalPortalProps) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const id = Symbol('modal');
    const entry: StackEntry = {
      id,
      onClose: () => onCloseRef.current?.(),
    };

    modalStack.push(entry);
    ensureKeydownListener();
    if (modalStack.length === 1) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      const idx = modalStack.findIndex((item) => item.id === id);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }
      if (modalStack.length === 0) {
        document.body.style.overflow = '';
      }
      cleanupKeydownListenerIfEmpty();
    };
  }, []);

  if (typeof document === 'undefined') {
    return <>{children}</>;
  }

  return createPortal(children, document.body);
}
