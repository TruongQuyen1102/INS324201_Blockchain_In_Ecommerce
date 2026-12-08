import { useEffect, type ReactNode } from 'react';
import { MaterialIcon } from './Icon';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Drawer({ isOpen, onClose, title, children, footer }: DrawerProps) {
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
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md h-full bg-surface border-l border-border-gray shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-lg py-md border-b border-border-gray flex items-center justify-between gap-md">
          <h2 className="font-title text-title-lg text-navy">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-border-gray text-slate hover:bg-ice-blue hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-lg">{children}</div>
        {footer ? (
          <footer className="px-lg py-md border-t border-border-gray bg-surface-secondary flex items-center justify-end gap-sm">
            {footer}
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
