import React from 'react';
import { CheckCircle2, Clock, AlertCircle, XCircle, Loader2, ShieldCheck } from 'lucide-react';
import type { EnrollmentAccessStatus, ExceptionReason, OrderStatus, RefundStatus } from '../../types';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  confirmations?: number;
  exceptionReason?: ExceptionReason;
  remainingLabel?: string;
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({
  status,
  confirmations,
  exceptionReason,
  remainingLabel,
}) => {
  switch (status) {
    case 'Pending Payment':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF4E5] text-[#C26500] border border-[#FFD699]">
          <span className="w-2 h-2 rounded-full bg-[#F28100] animate-pulse" />
          Pending Payment{remainingLabel ? ` (${remainingLabel})` : ''}
        </span>
      );
    case 'Confirming':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E3EEFF] text-[#0056D2] border border-[#BDD7FF]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Confirming ({confirmations ?? 2}/40 Blocks)
        </span>
      );
    case 'Paid':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F6EF] text-[#1B8057] border border-[#B2E3CE]">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Paid (40/40 Confirmations)
        </span>
      );
    case 'Payment Exception':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDECEC] text-[#D32F2F] border border-[#F8C2C2]">
          <AlertCircle className="w-3.5 h-3.5" />
          Payment Exception{exceptionReason ? ` (${exceptionReason})` : ''}
        </span>
      );
    case 'Expired':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3F5F8] text-[#48546E] border border-[#DAE1ED]">
          <Clock className="w-3.5 h-3.5" />
          Expired (15m Timeout)
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F5F5] text-[#757575] border border-[#DAE1ED]">
          <XCircle className="w-3.5 h-3.5" />
          Cancelled
        </span>
      );
  }
};

export const EnrollmentStatusBadge: React.FC<{
  status: EnrollmentAccessStatus;
  confirmations?: number;
}> = ({ status, confirmations }) => {
  if (status === 'Active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E6F6EF] text-[#1B8057] border border-[#B2E3CE]">
        <ShieldCheck className="w-3.5 h-3.5" />
        Active (40/40 Finalized)
      </span>
    );
  }
  if (status === 'Provisional') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E3EEFF] text-[#0056D2] border border-[#BDD7FF]">
        <span className="w-2 h-2 rounded-full bg-[#0056D2]" />
        Provisional ({confirmations ?? 2}/40 Blocks)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FDECEC] text-[#D32F2F] border border-[#F8C2C2]">
      <XCircle className="w-3.5 h-3.5" />
      Revoked
    </span>
  );
};

export const RefundStatusBadge: React.FC<{ status: RefundStatus }> = ({ status }) => {
  const map: Record<RefundStatus, string> = {
    Pending: 'bg-[#FFF4E5] text-[#C26500] border-[#FFD699]',
    Under_Review: 'bg-[#E3EEFF] text-[#0056D2] border-[#BDD7FF]',
    Approved: 'bg-[#E6F6EF] text-[#1B8057] border-[#B2E3CE]',
    Refunded: 'bg-[#E6F6EF] text-[#1B8057] border-[#B2E3CE]',
    Rejected: 'bg-[#FDECEC] text-[#D32F2F] border-[#F8C2C2]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[status]}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
};
