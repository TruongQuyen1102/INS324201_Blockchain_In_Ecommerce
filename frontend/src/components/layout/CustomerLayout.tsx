import React from 'react';
import { Outlet } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { LiveChatWidget } from '../chat/LiveChatWidget';
import { useApp } from '../../context/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const styles = {
          success: 'bg-[#E6F6EF] border-[#B2E3CE] text-[#1B8057]',
          error: 'bg-[#FDECEC] border-[#F8C2C2] text-[#D32F2F]',
          warning: 'bg-[#FFF4E5] border-[#FFD699] text-[#C26500]',
          info: 'bg-[#E3EEFF] border-[#BDD7FF] text-[#0056D2]',
        }[t.type];
        const Icon = {
          success: CheckCircle2,
          error: AlertCircle,
          warning: AlertTriangle,
          info: Info,
        }[t.type];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${styles}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const CustomerLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <LiveChatWidget />
      <ToastStack />
    </div>
  );
};
