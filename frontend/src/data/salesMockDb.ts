import type {
  CourseVisibility,
  DifficultyLevel,
  ExceptionReason,
  OrderStatus,
  RefundStatus,
} from '../types';

export interface SalesStaffUser {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string;
  role: 'Sales' | 'Technician';
  avatar_url: string | null;
  department: string;
  created_at: string;
}

export interface SalesLecture {
  id: string;
  title: string;
  duration: string;
}

export interface SalesCourse {
  course_id: number;
  course_code: string;
  title: string;
  category_id: number;
  category_name: string;
  instructor_name: string;
  difficulty_level: DifficultyLevel;
  description: string;
  highlights: string[];
  what_learners_master: string[];
  price_usd: number;
  price_stablecoin: number;
  thumbnail_url?: string | null;
  rating: number;
  visibility_status: CourseVisibility;
  published_at: string | null;
  updated_at: string;
  enrollments_count: number;
  avg_completion: number;
  lectures: SalesLecture[];
}

export interface SalesOrder {
  order_id: number;
  order_code: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_active: boolean;
  customer_total_orders: number;
  customer_active_enrollments: number;
  course_id: number;
  course_code: string;
  course_title: string;
  course_category: string;
  instructor_name: string;
  enrollment_status: 'Active' | 'Provisional' | 'Revoked' | 'Not Granted';
  original_amount: number;
  promo_code: string | null;
  discount_amount: number;
  final_amount: number;
  payment_method: 'Stablecoin (ERC-20)' | 'VietQR Bank Transfer';
  network: string | null;
  token_symbol: 'USDC' | 'USDT' | null;
  order_status: OrderStatus;
  confirmations?: number;
  exception_reason?: ExceptionReason;
  received_amount?: number;
  sender_address?: string | null;
  regenerated_from_order_code?: string | null;
  regenerated_into_order_code?: string | null;
  created_at: string;
  expires_at: string;
  paid_at: string | null;
  refund_request?: {
    refund_id: number;
    amount: number;
    destination_address?: string | null;
    reason: string;
    status: RefundStatus;
    refund_tx_hash?: string | null;
    staff_note: string;
  } | null;
}

export interface SalesChatMessage {
  id: number;
  sender_name: string;
  sender_role: 'Customer' | 'Sales' | 'Technician';
  content: string;
  attachment?: string | null;
  sent_at: string;
}

export interface SalesTechnicianOption {
  user_id: number;
  full_name: string;
  label: string;
  email: string;
  specialty: string;
  availability: 'Online' | 'Busy';
}

export const AVAILABLE_TECHNICIANS: SalesTechnicianOption[] = [
  {
    user_id: 9,
    full_name: 'Truong Quyen',
    label: 'Truong Quyen (Tech)',
    email: 'quyen.tech@g6.edu',
    specialty: 'ERC-20 Settlement & On-Chain Reconciliation',
    availability: 'Online',
  },
  {
    user_id: 10,
    full_name: 'Doan Tuan Kiet',
    label: 'Doan Tuan Kiet (Tech)',
    email: 'kiet.tech@g6.edu',
    specialty: 'Smart Contract & Wrong-Token Recovery',
    availability: 'Online',
  },
];

export interface SalesConversation {
  conversation_id: number;
  conversation_type: 'Customer' | 'Internal';
  participant_name: string;
  participant_email: string;
  participant_role: 'Customer' | 'Technician';
  status: 'Open' | 'Escalated' | 'Closed';
  unread: boolean;
  technician_assigned: string | null;
  assigned_technicians?: string[];
  linked_order_code?: string | null;
  linked_order_summary?: string | null;
  updated_label: string;
  messages: SalesChatMessage[];
}

export interface SalesNotification {
  notification_id: number;
  title: string;
  content: string;
  kind: 'exception' | 'revenue' | 'refund' | 'order';
  is_read: boolean;
  created_label: string;
  action_label: string;
  action_link: string;
}

export const STAFF_ACCOUNTS: Record<string, { password: string; user: SalesStaffUser }> = {
  'maianh.sales@g6.edu': {
    password: 'maianh123',
    user: {
      user_id: 8,
      full_name: 'Nguyen Mai Anh',
      email: 'maianh.sales@g6.edu',
      phone_number: '+84 356 789 124',
      role: 'Sales',
      avatar_url: null,
      department: 'Sales & Revenue Operations',
      created_at: '2026-10-01T09:00:00Z',
    },
  },
  'trang.sales@g6.edu': {
    password: 'trang123',
    user: {
      user_id: 7,
      full_name: 'Lo Thi Huyen Trang',
      email: 'trang.sales@g6.edu',
      phone_number: '+84 964 218 753',
      role: 'Sales',
      avatar_url: null,
      department: 'Sales & Customer Success',
      created_at: '2026-10-01T09:00:00Z',
    },
  },
  'quyen.tech@g6.edu': {
    password: 'quyen123',
    user: {
      user_id: 9,
      full_name: 'Truong Quyen',
      email: 'quyen.tech@g6.edu',
      phone_number: '+84 931 245 689',
      role: 'Technician',
      avatar_url: null,
      department: 'Blockchain Infrastructure & Security',
      created_at: '2026-10-01T09:00:00Z',
    },
  },
};

export const SALES_CATEGORIES = [
  { id: 1, name: 'Blockchain & Web3' },
  { id: 2, name: 'Full-Stack Web Dev' },
  { id: 3, name: 'Data Science & AI' },
  { id: 4, name: 'Cloud & DevOps' },
  { id: 5, name: 'Cybersecurity' },
  { id: 6, name: 'UI/UX Product Design' },
  { id: 7, name: 'Mobile App Development' },
  { id: 8, name: 'FinTech & Payments' },
  { id: 9, name: 'Data Engineering' },
];

export const INITIAL_SALES_COURSES: SalesCourse[] = [
  {
    course_id: 1,
    course_code: 'CRS-001',
    title: 'Solidity & ERC-20 Smart Contracts',
    category_id: 1,
    category_name: 'Blockchain & Web3',
    instructor_name: 'Dr. Vitalik N.',
    difficulty_level: 'Intermediate',
    description:
      'Build and deploy secure ERC-20 tokens on Ethereum. Master Solidity patterns, OpenZeppelin standards, Hardhat testing, and gas optimization.',
    highlights: ['Solidity', 'ERC-20', 'Hardhat', 'Security'],
    what_learners_master: [
      'ERC-20 Token Standard & OpenZeppelin',
      'Hardhat Local & Sepolia Deployment',
      'Reentrancy & Access-Control Security',
      'Automated Gas Optimization',
    ],
    price_usd: 49.0,
    price_stablecoin: 49.0,
    rating: 4.85,
    visibility_status: 'Published',
    published_at: 'Oct 1, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 3,
    avg_completion: 75.0,
    lectures: [
      { id: 'lec-1', title: 'EVM Architecture & Solidity Types', duration: '18 min' },
      { id: 'lec-2', title: 'ERC-20 Token Standard & OpenZeppelin', duration: '24 min' },
      { id: 'lec-3', title: 'Hardhat Unit Testing & Gas Profiling', duration: '22 min' },
      { id: 'lec-4', title: 'Sepolia Verification & Security Audit', duration: '26 min' },
    ],
  },
  {
    course_id: 2,
    course_code: 'CRS-002',
    title: 'HD Wallets (BIP44) & Auto-Sweeping',
    category_id: 1,
    category_name: 'Blockchain & Web3',
    instructor_name: 'Truong Quyen',
    difficulty_level: 'Advanced',
    description:
      'Design non-custodial payment gateways with Node.js, deterministic BIP44 address derivation, 40-block finality verification, and automated Treasury sweeping.',
    highlights: ['BIP39', 'BIP44', 'Watcher', 'Auto-Sweep'],
    what_learners_master: [
      'xPub Non-Custodial BIP44 Derivation',
      'Real-Time ERC-20 Event Watching',
      '2-Block Provisional & 40-Block Finality',
      'Gas Station ETH Funding & Auto-Sweep',
    ],
    price_usd: 79.0,
    price_stablecoin: 79.0,
    rating: 4.92,
    visibility_status: 'Published',
    published_at: 'Oct 5, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 2,
    avg_completion: 37.5,
    lectures: [
      { id: 'lec-1', title: 'BIP39 Mnemonics & Master Keys', duration: '20 min' },
      { id: 'lec-2', title: 'BIP44 Address Isolation per Order', duration: '25 min' },
      { id: 'lec-3', title: 'ERC-20 Transfer Event Watcher', duration: '22 min' },
      { id: 'lec-4', title: 'Gas Station & Treasury Sweeping', duration: '28 min' },
    ],
  },
  {
    course_id: 3,
    course_code: 'CRS-003',
    title: 'Next.js & TypeScript Mastery',
    category_id: 2,
    category_name: 'Full-Stack Web Dev',
    instructor_name: 'Nguyen Van Nam',
    difficulty_level: 'Beginner',
    description: 'Production-ready e-commerce storefronts with Next.js, TypeScript, and Web3 checkout.',
    highlights: ['App Router', 'TypeScript', 'Auth', 'Deploy'],
    what_learners_master: [
      'App Router & Nested Layouts',
      'Type-Safe API & Server Actions',
      'JWT & RBAC Middleware',
      'Production Deployment Pipelines',
    ],
    price_usd: 39.0,
    price_stablecoin: 39.0,
    rating: 4.7,
    visibility_status: 'Published',
    published_at: 'Oct 10, 2026',
    updated_at: 'Dec 5, 2026',
    enrollments_count: 1,
    avg_completion: 25.0,
    lectures: [
      { id: 'lec-1', title: 'App Router Architecture', duration: '15 min' },
      { id: 'lec-2', title: 'REST & API Integration', duration: '20 min' },
      { id: 'lec-3', title: 'Role-Based Auth Guards', duration: '18 min' },
      { id: 'lec-4', title: 'Deployment & Monitoring', duration: '16 min' },
    ],
  },
  {
    course_id: 4,
    course_code: 'CRS-004',
    title: 'Applied Machine Learning in Python',
    category_id: 3,
    category_name: 'Data Science & AI',
    instructor_name: 'Dr. Lan Pham',
    difficulty_level: 'Intermediate',
    description: 'Train, evaluate, and serve ML models in production using Pandas, Scikit-Learn, XGBoost, and FastAPI.',
    highlights: ['Pandas', 'Scikit-Learn', 'XGBoost', 'FastAPI'],
    what_learners_master: [
      'Feature Engineering with Pandas',
      'Model Pipelines & Cross-Validation',
      'XGBoost Fraud Scoring',
      'Serving Predictions via FastAPI',
    ],
    price_usd: 59.0,
    price_stablecoin: 59.0,
    rating: 4.8,
    visibility_status: 'Published',
    published_at: 'Oct 12, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 1,
    avg_completion: 0.0,
    lectures: [
      { id: 'lec-1', title: 'Data Cleaning with Pandas', duration: '19 min' },
      { id: 'lec-2', title: 'Scikit-Learn Pipelines', duration: '22 min' },
      { id: 'lec-3', title: 'Gradient Boosting with XGBoost', duration: '24 min' },
      { id: 'lec-4', title: 'FastAPI Production Serving', duration: '20 min' },
    ],
  },
  {
    course_id: 5,
    course_code: 'CRS-005',
    title: 'Docker & Kubernetes for Developers',
    category_id: 4,
    category_name: 'Cloud & DevOps',
    instructor_name: 'Tran Minh Duc',
    difficulty_level: 'Intermediate',
    description: 'Containerize microservices and orchestrate resilient clusters with Docker Compose, Kubernetes, and Helm.',
    highlights: ['Docker', 'Compose', 'Kubernetes', 'Helm'],
    what_learners_master: [
      'Multi-Stage Docker Containers',
      'Docker Compose Local Stacks',
      'Kubernetes Deployments & Services',
      'Helm Release Management',
    ],
    price_usd: 55.0,
    price_stablecoin: 55.0,
    rating: 4.65,
    visibility_status: 'Published',
    published_at: 'Oct 15, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 0,
    avg_completion: 0.0,
    lectures: [
      { id: 'lec-1', title: 'Docker Images & Layers', duration: '17 min' },
      { id: 'lec-2', title: 'Compose Networking', duration: '21 min' },
      { id: 'lec-3', title: 'Kubernetes Pods & Ingress', duration: '26 min' },
      { id: 'lec-4', title: 'Helm Charts in CI/CD', duration: '20 min' },
    ],
  },
  {
    course_id: 6,
    course_code: 'CRS-006',
    title: 'Web3 & Smart Contract Auditing',
    category_id: 5,
    category_name: 'Cybersecurity',
    instructor_name: 'Le Hoang Hai',
    difficulty_level: 'Advanced',
    description: 'Identify reentrancy, overflow, and access-control bugs using SWC, Slither, and Foundry fuzzing.',
    highlights: ['SWC', 'Slither', 'Foundry', 'Audit'],
    what_learners_master: [
      'SWC Exploit Classification',
      'Slither Static Vulnerability Scans',
      'Foundry Invariant Fuzz Testing',
      'Professional Audit Reporting',
    ],
    price_usd: 89.0,
    price_stablecoin: 89.0,
    rating: 4.95,
    visibility_status: 'Published',
    published_at: 'Oct 20, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 1,
    avg_completion: 25.0,
    lectures: [
      { id: 'lec-1', title: 'SWC Registry Deep Dive', duration: '22 min' },
      { id: 'lec-2', title: 'Automated Analysis with Slither', duration: '24 min' },
      { id: 'lec-3', title: 'Foundry Stateful Fuzzing', duration: '28 min' },
      { id: 'lec-4', title: 'Writing Remediation Reports', duration: '18 min' },
    ],
  },
  {
    course_id: 7,
    course_code: 'CRS-007',
    title: 'Figma Design Systems from Scratch',
    category_id: 6,
    category_name: 'UI/UX Product Design',
    instructor_name: 'Nguyen Mai Anh',
    difficulty_level: 'Beginner',
    description: 'Build scalable UI kits, tokens, and interactive component flows for SaaS and Web3 apps.',
    highlights: ['Tokens', 'Components', 'AutoLayout'],
    what_learners_master: [
      'Semantic Color & Type Tokens',
      'Accessible Component Libraries',
      'Responsive AutoLayout Grids',
      'Developer Handoff Specs',
    ],
    price_usd: 29.0,
    price_stablecoin: 29.0,
    rating: 4.6,
    visibility_status: 'Published',
    published_at: 'Oct 25, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 0,
    avg_completion: 0.0,
    lectures: [
      { id: 'lec-1', title: 'Design System Foundations', duration: '15 min' },
      { id: 'lec-2', title: 'Variants & AutoLayout', duration: '20 min' },
      { id: 'lec-3', title: 'Checkout UX Patterns', duration: '18 min' },
    ],
  },
  {
    course_id: 8,
    course_code: 'CRS-008',
    title: 'Flutter Cross-Platform Apps',
    category_id: 7,
    category_name: 'Mobile App Development',
    instructor_name: 'Pham Tuan Anh',
    difficulty_level: 'Beginner',
    description: 'Ship iOS and Android apps from a single codebase with Bloc, REST APIs, and WalletConnect.',
    highlights: ['Widgets', 'Bloc', 'REST', 'WalletConnect'],
    what_learners_master: [
      'Custom Flutter Widget Architecture',
      'Bloc State Management',
      'REST API Integration',
      'WalletConnect QR Payments',
    ],
    price_usd: 45.0,
    price_stablecoin: 45.0,
    rating: 4.55,
    visibility_status: 'Published',
    published_at: 'Nov 1, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 1,
    avg_completion: 0.0,
    lectures: [
      { id: 'lec-1', title: 'Widget Tree & Layouts', duration: '16 min' },
      { id: 'lec-2', title: 'Bloc Pattern Essentials', duration: '21 min' },
      { id: 'lec-3', title: 'WalletConnect Integration', duration: '23 min' },
    ],
  },
  {
    course_id: 9,
    course_code: 'CRS-009',
    title: 'Digital Payments & Stablecoin Rails',
    category_id: 8,
    category_name: 'FinTech & Payments',
    instructor_name: 'Dr. Hoang Minh',
    difficulty_level: 'Intermediate',
    description: 'Understand card networks, ISO8583, VietQR, and ERC-20 stablecoin settlement architectures.',
    highlights: ['ISO8583', 'VietQR', 'Stablecoin'],
    what_learners_master: [
      'Card Rails vs Stablecoin Settlement',
      'VietQR / Napas 247 Messaging',
      'Cross-Border FX Elimination',
    ],
    price_usd: 65.0,
    price_stablecoin: 65.0,
    rating: 4.88,
    visibility_status: 'Hidden',
    published_at: 'Nov 5, 2026',
    updated_at: 'Dec 4, 2026',
    enrollments_count: 0,
    avg_completion: 0.0,
    lectures: [
      { id: 'lec-1', title: 'Payment Rail Architecture', duration: '18 min' },
      { id: 'lec-2', title: 'VietQR & Real-Time Clearing', duration: '20 min' },
    ],
  },
  {
    course_id: 10,
    course_code: 'CRS-010',
    title: 'Real-Time Event Streaming with Kafka',
    category_id: 9,
    category_name: 'Data Engineering',
    instructor_name: 'Doan Tuan Kiet',
    difficulty_level: 'Advanced',
    description: 'Process high-throughput blockchain and order events with Apache Kafka producers and consumers.',
    highlights: ['Kafka', 'Producers', 'Consumers'],
    what_learners_master: [
      'Partitioned Event Topics',
      'Idempotent Order Event Producers',
      'Exactly-Once Consumer Groups',
    ],
    price_usd: 69.0,
    price_stablecoin: 69.0,
    rating: 4.75,
    visibility_status: 'Draft',
    published_at: null,
    updated_at: 'Dec 5, 2026',
    enrollments_count: 0,
    avg_completion: 0.0,
    lectures: [
      { id: 'lec-1', title: 'Kafka Brokers & Partitions', duration: '19 min' },
      { id: 'lec-2', title: 'Streaming Order Telemetry', duration: '22 min' },
    ],
  },
];

// Exact 10 orders from g6_stablecoin.sql (matching UI-Sales mockups & strict Sales DTO boundary — NO Treasury/Gas/HD index!)
export const INITIAL_SALES_ORDERS: SalesOrder[] = [
  {
    order_id: 1,
    order_code: 'ORD-20261204-001',
    customer_id: 1,
    customer_name: 'Nguyen Minh Anh',
    customer_email: 'anh.nguyen@gmail.com',
    customer_phone: '+84912345678',
    customer_active: true,
    customer_total_orders: 2,
    customer_active_enrollments: 1,
    course_id: 1,
    course_code: 'CRS-001',
    course_title: 'Solidity & ERC-20 Smart Contracts',
    course_category: 'Blockchain & Web3',
    instructor_name: 'Dr. Vitalik N.',
    enrollment_status: 'Active',
    original_amount: 49.0,
    promo_code: 'WELCOME10',
    discount_amount: 4.9,
    final_amount: 44.1,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Paid',
    confirmations: 45,
    created_at: 'Dec 4, 2026 at 10:00 AM',
    expires_at: 'Dec 4, 2026 • 10:15 AM',
    paid_at: 'Dec 4, 2026 • 10:12 AM',
    refund_request: {
      refund_id: 1,
      amount: 44.1,
      reason: 'Duplicate purchase on another account',
      status: 'Refunded',
      staff_note: 'Verified on-chain & refunded on Dec 5, 2026',
    },
  },
  {
    order_id: 2,
    order_code: 'ORD-20261204-002',
    customer_id: 2,
    customer_name: 'Tran Quoc Bao',
    customer_email: 'bao.tran@gmail.com',
    customer_phone: '+84987654321',
    customer_active: true,
    customer_total_orders: 2,
    customer_active_enrollments: 1,
    course_id: 2,
    course_code: 'CRS-002',
    course_title: 'HD Wallets (BIP44) & Auto-Sweeping',
    course_category: 'Blockchain & Web3',
    instructor_name: 'Truong Quyen',
    enrollment_status: 'Active',
    original_amount: 79.0,
    promo_code: 'WEB3SAVE5',
    discount_amount: 5.0,
    final_amount: 74.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Paid',
    confirmations: 42,
    created_at: 'Dec 4, 2026 at 11:00 AM',
    expires_at: 'Dec 4, 2026 • 11:15 AM',
    paid_at: 'Dec 4, 2026 • 11:10 AM',
    refund_request: {
      refund_id: 2,
      amount: 74.0,
      reason: 'Course difficulty too advanced',
      status: 'Approved',
      staff_note: 'Approved within 24h policy',
    },
  },
  {
    order_id: 3,
    order_code: 'ORD-20261204-003',
    customer_id: 3,
    customer_name: 'Le Thi Thu Thuy',
    customer_email: 'thuy.le@gmail.com',
    customer_phone: '+84394687675',
    customer_active: true,
    customer_total_orders: 3,
    customer_active_enrollments: 2,
    course_id: 6,
    course_code: 'CRS-006',
    course_title: 'Web3 & Smart Contract Auditing',
    course_category: 'Cybersecurity',
    instructor_name: 'Le Hoang Hai',
    enrollment_status: 'Active',
    original_amount: 89.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 89.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Paid',
    confirmations: 40,
    created_at: 'Dec 4, 2026 at 12:00 PM',
    expires_at: 'Dec 4, 2026 • 12:15 PM',
    paid_at: 'Dec 4, 2026 • 12:14 PM',
    refund_request: {
      refund_id: 3,
      amount: 89.0,
      reason: 'Accidental checkout without promo code',
      status: 'Under_Review',
      staff_note: 'Checking enrollment usage',
    },
  },
  {
    order_id: 4,
    order_code: 'ORD-20261204-004',
    customer_id: 4,
    customer_name: 'Pham Gia Huy',
    customer_email: 'huy.pham@gmail.com',
    customer_phone: '+84905123456',
    customer_active: true,
    customer_total_orders: 2,
    customer_active_enrollments: 2,
    course_id: 3,
    course_code: 'CRS-003',
    course_title: 'Next.js & TypeScript Mastery',
    course_category: 'Full-Stack Web Dev',
    instructor_name: 'Nguyen Van Nam',
    enrollment_status: 'Provisional',
    original_amount: 39.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 39.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Confirming',
    confirmations: 3,
    created_at: 'Dec 5, 2026 at 11:45 AM',
    expires_at: 'Dec 5, 2026 • 12:00 PM',
    paid_at: null,
  },
  {
    order_id: 5,
    order_code: 'ORD-20261204-005',
    customer_id: 5,
    customer_name: 'Pham Thi Ngoc Linh',
    customer_email: 'linh.pham@gmail.com',
    customer_phone: '+84382910456',
    customer_active: true,
    customer_total_orders: 1,
    customer_active_enrollments: 2,
    course_id: 4,
    course_code: 'CRS-004',
    course_title: 'Applied Machine Learning in Python',
    course_category: 'Data Science & AI',
    instructor_name: 'Dr. Lan Pham',
    enrollment_status: 'Not Granted',
    original_amount: 59.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 59.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Pending Payment',
    confirmations: 0,
    created_at: 'Dec 5, 2026 at 11:55 AM',
    expires_at: 'Dec 5, 2026 • 12:10 PM',
    paid_at: null,
  },
  {
    order_id: 6,
    order_code: 'ORD-20261204-006',
    customer_id: 1,
    customer_name: 'Nguyen Minh Anh',
    customer_email: 'anh.nguyen@gmail.com',
    customer_phone: '+84912345678',
    customer_active: true,
    customer_total_orders: 2,
    customer_active_enrollments: 1,
    course_id: 5,
    course_code: 'CRS-005',
    course_title: 'Docker & Kubernetes for Developers',
    course_category: 'Cloud & DevOps',
    instructor_name: 'Tran Minh Duc',
    enrollment_status: 'Revoked',
    original_amount: 55.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 55.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Payment Exception',
    exception_reason: 'UNDERPAYMENT',
    received_amount: 40.0,
    created_at: 'Dec 4, 2026 at 2:00 PM',
    expires_at: 'Dec 4, 2026 • 2:15 PM',
    paid_at: null,
  },
  {
    order_id: 7,
    order_code: 'ORD-20261204-007',
    customer_id: 2,
    customer_name: 'Tran Quoc Bao',
    customer_email: 'bao.tran@gmail.com',
    customer_phone: '+84987654321',
    customer_active: true,
    customer_total_orders: 2,
    customer_active_enrollments: 1,
    course_id: 7,
    course_code: 'CRS-007',
    course_title: 'Figma Design Systems from Scratch',
    course_category: 'UI/UX Product Design',
    instructor_name: 'Nguyen Mai Anh',
    enrollment_status: 'Revoked',
    original_amount: 29.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 29.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Payment Exception',
    exception_reason: 'WRONG_TOKEN',
    received_amount: 29.0,
    created_at: 'Dec 4, 2026 at 3:00 PM',
    expires_at: 'Dec 4, 2026 • 3:15 PM',
    paid_at: null,
  },
  {
    order_id: 8,
    order_code: 'ORD-20261204-008',
    customer_id: 3,
    customer_name: 'Le Thi Thu Thuy',
    customer_email: 'thuy.le@gmail.com',
    customer_phone: '+84394687675',
    customer_active: true,
    customer_total_orders: 3,
    customer_active_enrollments: 2,
    course_id: 8,
    course_code: 'CRS-008',
    course_title: 'Flutter Cross-Platform Apps',
    course_category: 'Mobile App Development',
    instructor_name: 'Pham Tuan Anh',
    enrollment_status: 'Not Granted',
    original_amount: 45.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 45.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Expired',
    regenerated_into_order_code: 'ORD-20261204-009',
    created_at: 'Dec 4, 2026 at 4:00 PM',
    expires_at: 'Dec 4, 2026 • 4:15 PM',
    paid_at: null,
  },
  {
    order_id: 9,
    order_code: 'ORD-20261204-009',
    customer_id: 3,
    customer_name: 'Le Thi Thu Thuy',
    customer_email: 'thuy.le@gmail.com',
    customer_phone: '+84394687675',
    customer_active: true,
    customer_total_orders: 3,
    customer_active_enrollments: 2,
    course_id: 8,
    course_code: 'CRS-008',
    course_title: 'Flutter Cross-Platform Apps',
    course_category: 'Mobile App Development',
    instructor_name: 'Pham Tuan Anh',
    enrollment_status: 'Active',
    original_amount: 45.0,
    promo_code: 'CRYPTO10',
    discount_amount: 10.0,
    final_amount: 35.0,
    payment_method: 'Stablecoin (ERC-20)',
    network: 'Ethereum Sepolia',
    token_symbol: 'USDC',
    order_status: 'Paid',
    confirmations: 41,
    regenerated_from_order_code: 'ORD-20261204-008',
    created_at: 'Dec 4, 2026 at 4:20 PM',
    expires_at: 'Dec 4, 2026 • 4:35 PM',
    paid_at: 'Dec 4, 2026 • 4:28 PM',
    refund_request: {
      refund_id: 4,
      amount: 35.0,
      reason: 'Audio quality issue in Module 1',
      status: 'Pending',
      staff_note: 'Awaiting initial review by Sales',
    },
  },
  {
    order_id: 10,
    order_code: 'ORD-20261204-010',
    customer_id: 4,
    customer_name: 'Pham Gia Huy',
    customer_email: 'huy.pham@gmail.com',
    customer_phone: '+84905123456',
    customer_active: true,
    customer_total_orders: 2,
    customer_active_enrollments: 2,
    course_id: 1,
    course_code: 'CRS-001',
    course_title: 'Solidity & ERC-20 Smart Contracts',
    course_category: 'Blockchain & Web3',
    instructor_name: 'Dr. Vitalik N.',
    enrollment_status: 'Active',
    original_amount: 49.0,
    promo_code: null,
    discount_amount: 0,
    final_amount: 49.0,
    payment_method: 'VietQR Bank Transfer',
    network: null,
    token_symbol: null,
    order_status: 'Paid',
    created_at: 'Dec 4, 2026 at 5:00 PM',
    expires_at: 'Dec 4, 2026 • 5:15 PM',
    paid_at: 'Dec 4, 2026 • 5:05 PM',
  },
];

export const INITIAL_SALES_CONVERSATIONS: SalesConversation[] = [
  {
    conversation_id: 1,
    conversation_type: 'Customer',
    participant_name: 'Nguyen Minh Anh',
    participant_email: 'anh.nguyen@gmail.com',
    participant_role: 'Customer',
    status: 'Open',
    unread: true,
    technician_assigned: null,
    linked_order_code: 'ORD-20261204-006',
    linked_order_summary: 'CRS-005 • UNDERPAYMENT: 40.00 / 55.00 USDC',
    updated_label: '2:05 PM',
    messages: [
      {
        id: 1,
        sender_name: 'Nguyen Minh Anh',
        sender_role: 'Customer',
        content: 'Hi, I paid 40 USDC instead of 55 USDC by mistake.',
        attachment: 'tx1_receipt.png',
        sent_at: '2:05 PM',
      },
      {
        id: 2,
        sender_name: 'Lo Thi Huyen Trang (Sales)',
        sender_role: 'Sales',
        content: 'Let me check order ORD-20261204-006 and escalate to Tech.',
        sent_at: '2:06 PM',
      },
    ],
  },
  {
    conversation_id: 2,
    conversation_type: 'Customer',
    participant_name: 'Tran Quoc Bao',
    participant_email: 'bao.tran@gmail.com',
    participant_role: 'Customer',
    status: 'Escalated',
    unread: true,
    technician_assigned: 'Truong Quyen (Tech)',
    linked_order_code: 'ORD-20261204-007',
    linked_order_summary: 'CRS-007 • WRONG_TOKEN detected on Sepolia',
    updated_label: '3:12 PM',
    messages: [
      {
        id: 3,
        sender_name: 'Tran Quoc Bao',
        sender_role: 'Customer',
        content: 'I accidentally sent the wrong token on Sepolia.',
        attachment: 'tx2_sepolia.png',
        sent_at: '3:05 PM',
      },
      {
        id: 4,
        sender_name: 'Nguyen Mai Anh (Sales)',
        sender_role: 'Sales',
        content: 'Forwarding this thread to Technician Truong Quyen to verify the token contract.',
        sent_at: '3:08 PM',
      },
      {
        id: 5,
        sender_name: 'Truong Quyen (Tech)',
        sender_role: 'Technician',
        content: 'Checked Etherscan: token contract does not match USDC. Ready to coordinate manual refund.',
        sent_at: '3:12 PM',
      },
    ],
  },
  {
    conversation_id: 4,
    conversation_type: 'Customer',
    participant_name: 'Pham Gia Huy',
    participant_email: 'huy.pham@gmail.com',
    participant_role: 'Customer',
    status: 'Open',
    unread: false,
    technician_assigned: null,
    linked_order_code: 'ORD-20261204-004',
    linked_order_summary: 'CRS-003 • Confirming (3/40 Blocks)',
    updated_label: '11:50 AM',
    messages: [
      {
        id: 6,
        sender_name: 'Pham Gia Huy',
        sender_role: 'Customer',
        content: 'I got 2 confirmations and can already watch Lesson 1!',
        sent_at: '11:50 AM',
      },
    ],
  },
  {
    conversation_id: 6,
    conversation_type: 'Internal',
    participant_name: 'Truong Quyen (Tech)',
    participant_email: 'quyen.tech@g6.edu',
    participant_role: 'Technician',
    status: 'Open',
    unread: false,
    technician_assigned: 'Truong Quyen (Tech)',
    linked_order_code: null,
    linked_order_summary: null,
    updated_label: '10:30 AM',
    messages: [
      {
        id: 7,
        sender_name: 'Nguyen Mai Anh (Sales)',
        sender_role: 'Sales',
        content: 'Hi Quyen, are there any delays on Sepolia settlement before tonight?',
        sent_at: '10:25 AM',
      },
      {
        id: 8,
        sender_name: 'Truong Quyen (Tech)',
        sender_role: 'Technician',
        content: 'All watchers are Online and settlement is running smoothly.',
        sent_at: '10:30 AM',
      },
    ],
  },
  {
    conversation_id: 3,
    conversation_type: 'Customer',
    participant_name: 'Le Thi Thu Thuy',
    participant_email: 'thuy.le@gmail.com',
    participant_role: 'Customer',
    status: 'Closed',
    unread: false,
    technician_assigned: null,
    linked_order_code: 'ORD-20261204-008',
    linked_order_summary: 'CRS-008 • Expired -> Regenerated into ORD-20261204-009',
    updated_label: 'Dec 4',
    messages: [
      {
        id: 9,
        sender_name: 'Le Thi Thu Thuy',
        sender_role: 'Customer',
        content: 'My previous order expired, how do I retry?',
        sent_at: 'Dec 4, 4:17 PM',
      },
      {
        id: 10,
        sender_name: 'Nguyen Mai Anh (Sales)',
        sender_role: 'Sales',
        content: 'You can click Regenerate Order in Order History — I also assisted on our side!',
        sent_at: 'Dec 4, 4:19 PM',
      },
    ],
  },
];

export const INITIAL_SALES_NOTIFICATIONS: SalesNotification[] = [
  {
    notification_id: 1,
    title: 'Order Exception Alert — Underpayment on #ORD-20261204-006',
    content:
      'Customer Nguyen Minh Anh sent 40.00 USDC instead of the required 55.00 USDC. Review exception details or escalate to Technician.',
    kind: 'exception',
    is_read: false,
    created_label: '2 mins ago',
    action_label: 'View Order Details',
    action_link: '/sales/orders/ORD-20261204-006',
  },
  {
    notification_id: 2,
    title: 'Daily Revenue Summary Ready — Dec 4, 2026',
    content:
      'New Stablecoin (ERC-20) and VietQR orders finalized. Total confirmed revenue reached $291.10 across 5 Paid orders.',
    kind: 'revenue',
    is_read: true,
    created_label: '1 day ago',
    action_label: 'Open Sales Dashboard',
    action_link: '/sales/dashboard',
  },
  {
    notification_id: 3,
    title: 'New Refund Request Submitted — Order #ORD-20261204-009',
    content: 'Customer Le Thi Thu Thuy requested a $35.00 refund for Flutter Cross-Platform Apps (CRS-008).',
    kind: 'refund',
    is_read: true,
    created_label: '1 day ago',
    action_label: 'Inspect Order Details',
    action_link: '/sales/orders/ORD-20261204-009',
  },
  {
    notification_id: 4,
    title: 'Regenerated Order Paid — #ORD-20261204-009',
    content:
      'Regenerated order linked to expired #ORD-20261204-008 has reached 40-block finality on Ethereum Sepolia.',
    kind: 'order',
    is_read: true,
    created_label: '1 day ago',
    action_label: 'View Order Details',
    action_link: '/sales/orders/ORD-20261204-009',
  },
];
