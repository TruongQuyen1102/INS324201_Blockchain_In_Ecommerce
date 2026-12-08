import { useEffect, type ReactNode } from 'react';
import { MaterialIcon } from './Icon';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-md',
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-heading"
        className={`w-full ${maxWidthClass} bg-surface rounded-md border border-border-gray shadow-xl overflow-hidden flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-lg py-md border-b border-border-gray flex items-start justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 id="modal-heading" className="font-title text-title-lg text-navy">
              {title}
            </h2>
            {description ? (
              <p className="font-body text-body-md text-slate">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-border-gray text-slate hover:bg-ice-blue hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </header>

        {children ? <div className="px-lg py-md">{children}</div> : null}

        {footer ? (
          <footer className="px-lg py-md border-t border-border-gray bg-surface-secondary flex items-center justify-end gap-sm">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
