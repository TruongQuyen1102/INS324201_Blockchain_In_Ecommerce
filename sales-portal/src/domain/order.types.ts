export type OrderStatus =
  'Pending Payment' | 'Confirming' | 'Paid' | 'Expired' | 'Payment Exception' | 'Cancelled';

export type PaymentChannel = 'STABLECOIN_ERC20' | 'VIETQR';

export type PaymentExceptionCode =
  | 'UNDERPAYMENT'
  | 'OVERPAYMENT'
  | 'WRONG_TOKEN'
  | 'LATE_PAYMENT'
  | 'DUPLICATE_PAYMENT'
  | 'CHAIN_REORG';

export interface OrderCustomerSummary {
  userId: number;
  fullName: string;
  email: string;
}

export interface OrderItemSummary {
  courseId: number;
  title: string;
  unitPriceUsd: string;
}

export interface OrderExceptionSummary {
  code: PaymentExceptionCode | string;
  message: string;
  expectedAmount?: string;
  receivedAmount?: string;
}

export interface OrderRecord {
  orderId: number;
  orderCode: string;
  customer: OrderCustomerSummary;
  items: OrderItemSummary[];
  paymentChannel: PaymentChannel;
  totalAmountUsd: string;
  discountAmount: string;
  finalAmount: string;
  orderStatus: OrderStatus;
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
  regeneratedFromOrderId: number | null;
  exceptionSummary: OrderExceptionSummary | null;
  txHash?: string | null;
  confirmations?: number | null;
  requiredConfirmations?: number | null;
}
