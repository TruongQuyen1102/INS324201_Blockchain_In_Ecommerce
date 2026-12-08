import type {
  OrderCustomerSummary,
  OrderExceptionSummary,
  OrderItemSummary,
  OrderRecord,
  OrderStatus,
  PaymentChannel,
} from '../domain/order.types';

const ALLOWED_STATUSES: readonly OrderStatus[] = [
  'Pending Payment',
  'Confirming',
  'Paid',
  'Expired',
  'Payment Exception',
  'Cancelled',
];

const ALLOWED_CHANNELS: readonly PaymentChannel[] = ['STABLECOIN_ERC20', 'VIETQR'];

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Defense-in-depth DTO allowlist projection for Sales Order records.
 * Explicitly picks only business-level Sales fields and drops any forbidden
 * blockchain infrastructure or credential fields (mnemonics, keys, xPub,
 * Treasury/Gas Station configs, HD derivation paths, sweep logs, etc.).
 */
export function projectAuthorizedOrderDto(raw: unknown): OrderRecord {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const rawCustomer = (
    src.customer && typeof src.customer === 'object' ? src.customer : {}
  ) as Record<string, unknown>;
  const customer: OrderCustomerSummary = {
    userId: asNumber(rawCustomer.userId),
    fullName: asString(rawCustomer.fullName),
    email: asString(rawCustomer.email),
  };

  const rawItems = Array.isArray(src.items) ? src.items : [];
  const items: OrderItemSummary[] = rawItems.map((entry) => {
    const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    return {
      courseId: asNumber(item.courseId),
      title: asString(item.title),
      unitPriceUsd: asString(item.unitPriceUsd, '0.00'),
    };
  });

  const rawChannel = asString(src.paymentChannel, 'STABLECOIN_ERC20');
  const paymentChannel: PaymentChannel = (ALLOWED_CHANNELS as readonly string[]).includes(
    rawChannel,
  )
    ? (rawChannel as PaymentChannel)
    : 'STABLECOIN_ERC20';

  const rawStatus = asString(src.orderStatus, 'Pending Payment');
  const orderStatus: OrderStatus = (ALLOWED_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as OrderStatus)
    : 'Pending Payment';

  let exceptionSummary: OrderExceptionSummary | null = null;
  if (src.exceptionSummary && typeof src.exceptionSummary === 'object') {
    const rawEx = src.exceptionSummary as Record<string, unknown>;
    exceptionSummary = {
      code: asString(rawEx.code),
      message: asString(rawEx.message),
      expectedAmount: typeof rawEx.expectedAmount === 'string' ? rawEx.expectedAmount : undefined,
      receivedAmount: typeof rawEx.receivedAmount === 'string' ? rawEx.receivedAmount : undefined,
    };
  }

  return {
    orderId: asNumber(src.orderId),
    orderCode: asString(src.orderCode),
    customer,
    items,
    paymentChannel,
    totalAmountUsd: asString(src.totalAmountUsd, '0.00'),
    discountAmount: asString(src.discountAmount, '0.00'),
    finalAmount: asString(src.finalAmount, '0.00'),
    orderStatus,
    createdAt: asString(src.createdAt),
    expiresAt: asNullableString(src.expiresAt),
    paidAt: asNullableString(src.paidAt),
    regeneratedFromOrderId: asNullableNumber(src.regeneratedFromOrderId),
    exceptionSummary,
    txHash: paymentChannel === 'STABLECOIN_ERC20' ? asNullableString(src.txHash) : null,
    confirmations:
      paymentChannel === 'STABLECOIN_ERC20' ? asNullableNumber(src.confirmations) : null,
    requiredConfirmations:
      paymentChannel === 'STABLECOIN_ERC20' ? asNullableNumber(src.requiredConfirmations) : null,
  };
}
