// ============================================================================
// TypeScript models matching g6_stablecoin.sql (21 entities)
// Shared across Customer, Sales, and Technician portals
// ============================================================================

export type UserRole = 'Customer' | 'Sales' | 'Technician';
export type OAuthProvider = 'Local' | 'Google' | 'Facebook';

export interface User {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  oauth_provider: OAuthProvider;
  oauth_id: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  preferred_currency?: string;
}

export interface Category {
  category_id: number;
  category_code: string;
  category_name: string;
  status: 'Active' | 'Inactive';
  course_count?: number;
}

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseVisibility = 'Published' | 'Hidden' | 'Draft';

export interface LessonItem {
  lesson_id: string; // e.g., 'L1', 'L2'
  code: string; // e.g., '1.1', '1.4'
  title: string;
  duration: string;
  video_preview?: boolean;
  summary: string;
  code_snippet?: string;
  code_filename?: string;
  code_language?: string;
  starter_file?: {
    name: string;
    description: string;
    size: string;
  };
}

export interface CourseModule {
  module_id: string;
  title: string;
  duration: string;
  lessons: LessonItem[];
}

export interface CourseReview {
  id: string;
  author: string;
  role: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Course {
  course_id: number;
  category_id: number;
  course_code: string;
  title: string;
  description: string;
  syllabus: string[]; // parsed from JSON string in DB
  instructor_name: string;
  instructor_title?: string;
  instructor_bio?: string;
  difficulty_level: DifficultyLevel;
  price_usd: number;
  price_stablecoin: number;
  thumbnail_url: string | null;
  rating: number;
  ratings_count: number;
  total_hours: number;
  total_lectures: number;
  visibility_status: CourseVisibility;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  badge?: 'Bestseller' | 'New' | null;
  what_you_learn: string[];
  modules: CourseModule[];
  reviews: CourseReview[];
}

export interface PromoCode {
  promo_code_id: number;
  code: string;
  discount_type: 'Percentage' | 'Fixed';
  discount_value: number;
  valid_from: string;
  valid_to: string;
  status: 'Active' | 'Expired' | 'Inactive';
}

export interface PaymentMethod {
  payment_method_id: number;
  method_code: string;
  method_name: string;
  is_enabled: boolean;
  config_details: Record<string, unknown>;
}

export type OrderStatus =
  | 'Pending Payment'
  | 'Confirming'
  | 'Paid'
  | 'Expired'
  | 'Cancelled'
  | 'Payment Exception';

export type WalletStatus = 'Active' | 'Paid' | 'Swept' | 'Expired';
export type TxStatus = 'Detected' | 'Confirming' | 'Confirmed' | 'Exception';
export type ExceptionReason =
  | 'UNDERPAYMENT'
  | 'OVERPAYMENT'
  | 'WRONG_TOKEN'
  | 'LATE_PAYMENT'
  | 'DUPLICATE_PAYMENT'
  | 'CHAIN_REORG'
  | null;

export interface HDWallet {
  wallet_id: number;
  order_id: number;
  derivation_index: number;
  wallet_address: string;
  network: string;
  token_symbol: 'USDC' | 'USDT';
  expected_amount: number;
  wallet_status: WalletStatus;
  created_at: string;
}

export interface OnchainTransaction {
  tx_id: number;
  wallet_id: number;
  tx_hash: string;
  from_address: string;
  to_address: string;
  token_contract: string;
  amount_received: number;
  block_number: number;
  confirmations: number;
  tx_status: TxStatus;
  exception_reason: ExceptionReason;
  detected_at: string;
}

export interface OrderItem {
  order_item_id: number;
  order_id: number;
  course_id: number;
  unit_price: number;
}

export interface Order {
  order_id: number;
  order_code: string;
  user_id: number;
  payment_method_id: number;
  promo_code_id: number | null;
  promo_code_label?: string | null;
  regenerated_from_order_id: number | null;
  total_amount_usd: number;
  discount_amount: number;
  final_amount: number;
  order_status: OrderStatus;
  paid_at: string | null;
  created_at: string;
  expires_at: string;
  items: OrderItem[];
  hd_wallet?: HDWallet | null;
  transactions?: OnchainTransaction[];
}

export type EnrollmentAccessStatus = 'Provisional' | 'Active' | 'Revoked';

export interface Enrollment {
  enrollment_id: number;
  user_id: number;
  course_id: number;
  order_id: number;
  access_status: EnrollmentAccessStatus;
  enrolled_at: string;
  completed_lectures: string[]; // e.g. ['L1', 'L2', 'L3']
  progress_percent: number;
  last_accessed_at: string | null;
  confirmations?: number;
}

export type NotificationType = 'Payment' | 'Order' | 'System_Alert' | 'Promo';

export interface AppNotification {
  notification_id: number;
  user_id: number;
  title: string;
  content: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
  action_label?: string;
  action_link?: string;
}

export interface ChatMessage {
  message_id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: UserRole;
  content: string;
  image_url: string | null;
  sent_at: string;
}

export interface Conversation {
  conversation_id: number;
  conversation_type: 'Customer_Support' | 'Internal';
  customer_id: number | null;
  sales_id: number | null;
  technician_id: number | null;
  status: 'Open' | 'Escalated' | 'Closed';
  context_order_code?: string;
  context_label?: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
}

export type RefundStatus = 'Pending' | 'Under_Review' | 'Approved' | 'Rejected' | 'Refunded';

export interface RefundRequest {
  refund_id: number;
  order_id: number;
  user_id: number;
  reason: string;
  refund_amount: number;
  destination_address: string | null;
  refund_status: RefundStatus;
  refund_tx_hash: string | null;
  reviewed_by: number | null;
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
