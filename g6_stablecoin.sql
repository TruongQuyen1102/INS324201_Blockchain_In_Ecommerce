-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Máy chủ: 127.0.0.1
-- Thời gian đã tạo: Th12 08, 2026 lúc 06:49 AM
-- Phiên bản máy phục vụ: 10.4.32-MariaDB
-- Phiên bản PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Cơ sở dữ liệu: `g6_stablecoin`
--

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `carts`
--

CREATE TABLE `carts` (
  `cart_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `promo_code_id` int(11) DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `carts`
--

INSERT INTO `carts` (`cart_id`, `user_id`, `promo_code_id`, `updated_at`) VALUES
(1, 1, 1, '2026-12-08 12:49:07'),
(2, 2, 2, '2026-12-08 12:49:07'),
(3, 3, NULL, '2026-12-08 12:49:07'),
(4, 4, 3, '2026-12-08 12:49:07'),
(5, 5, NULL, '2026-12-08 12:49:07'),
(6, 6, NULL, '2026-12-08 12:49:07'),
(7, 7, NULL, '2026-12-08 12:49:07'),
(8, 8, NULL, '2026-12-08 12:49:07'),
(9, 9, NULL, '2026-12-08 12:49:07'),
(10, 10, NULL, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `cart_items`
--

CREATE TABLE `cart_items` (
  `cart_item_id` int(11) NOT NULL,
  `cart_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `added_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `cart_items`
--

INSERT INTO `cart_items` (`cart_item_id`, `cart_id`, `course_id`, `added_at`) VALUES
(1, 1, 3, '2026-12-08 12:49:07'),
(2, 1, 7, '2026-12-08 12:49:07'),
(3, 2, 4, '2026-12-08 12:49:07'),
(4, 2, 5, '2026-12-08 12:49:07'),
(5, 3, 6, '2026-12-08 12:49:07'),
(6, 3, 8, '2026-12-08 12:49:07'),
(7, 4, 1, '2026-12-08 12:49:07'),
(8, 4, 2, '2026-12-08 12:49:07'),
(9, 5, 3, '2026-12-08 12:49:07'),
(10, 5, 5, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `categories`
--

CREATE TABLE `categories` (
  `category_id` int(11) NOT NULL,
  `category_code` varchar(50) NOT NULL,
  `category_name` varchar(150) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `categories`
--

INSERT INTO `categories` (`category_id`, `category_code`, `category_name`, `status`) VALUES
(1, 'BLOCKCHAIN', 'Blockchain & Web3', 'Active'),
(2, 'WEB-DEV', 'Full-Stack Web Dev', 'Active'),
(3, 'DATA-SCI', 'Data Science & AI', 'Active'),
(4, 'CLOUD', 'Cloud & DevOps', 'Active'),
(5, 'SECURITY', 'Cybersecurity', 'Active'),
(6, 'UI-UX', 'UI/UX Product Design', 'Active'),
(7, 'MOBILE', 'Mobile App Development', 'Active'),
(8, 'FINTECH', 'FinTech & Payments', 'Active'),
(9, 'DATA-ENG', 'Data Engineering', 'Active'),
(10, 'LEGACY-IT', 'Legacy Systems Archive', 'Inactive');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `conversations`
--

CREATE TABLE `conversations` (
  `conversation_id` int(11) NOT NULL,
  `conversation_type` varchar(30) NOT NULL DEFAULT 'Customer_Support',
  `customer_id` int(11) DEFAULT NULL,
  `sales_id` int(11) DEFAULT NULL,
  `technician_id` int(11) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Open',
  `is_deleted` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `conversations`
--

INSERT INTO `conversations` (`conversation_id`, `conversation_type`, `customer_id`, `sales_id`, `technician_id`, `status`, `is_deleted`, `created_at`, `updated_at`) VALUES
(1, 'Customer_Support', 1, 7, NULL, 'Open', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(2, 'Customer_Support', 2, 7, 9, 'Escalated', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(3, 'Customer_Support', 3, 8, NULL, 'Closed', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(4, 'Customer_Support', 4, 7, NULL, 'Open', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(5, 'Customer_Support', 5, 8, 10, 'Escalated', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(6, 'Internal', NULL, 7, 9, 'Open', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(7, 'Internal', NULL, 8, 10, 'Open', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(8, 'Customer_Support', 1, 8, 9, 'Closed', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(9, 'Customer_Support', 2, 7, NULL, 'Closed', 1, '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(10, 'Internal', NULL, 7, 10, 'Closed', 0, '2026-12-08 12:49:07', '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `courses`
--

CREATE TABLE `courses` (
  `course_id` int(11) NOT NULL,
  `category_id` int(11) NOT NULL,
  `course_code` varchar(50) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `syllabus` text NOT NULL,
  `instructor_name` varchar(150) NOT NULL,
  `difficulty_level` varchar(30) NOT NULL DEFAULT 'Beginner',
  `price_usd` decimal(12,2) NOT NULL,
  `price_stablecoin` decimal(18,6) NOT NULL,
  `thumbnail_url` varchar(500) DEFAULT NULL,
  `rating` decimal(3,2) NOT NULL DEFAULT 0.00,
  `visibility_status` varchar(20) NOT NULL DEFAULT 'Published',
  `published_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `courses`
--

INSERT INTO `courses` (`course_id`, `category_id`, `course_code`, `title`, `description`, `syllabus`, `instructor_name`, `difficulty_level`, `price_usd`, `price_stablecoin`, `thumbnail_url`, `rating`, `visibility_status`, `published_at`, `created_at`, `updated_at`) VALUES
(1, 1, 'CRS-001', 'Solidity & ERC-20 Smart Contracts', 'Build and deploy secure ERC-20 tokens on Ethereum.', '[\"Intro\",\"ERC-20\",\"Hardhat\",\"Security\"]', 'Dr. Vitalik N.', 'Intermediate', 49.00, 49.000000, 'https://cdn.g6.edu/c/1.jpg', 4.85, 'Published', '2026-10-01 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(2, 1, 'CRS-002', 'HD Wallets (BIP44) & Auto-Sweeping', 'Design non-custodial payment gateways with Node.js.', '[\"BIP39\",\"BIP44\",\"Watcher\",\"Sweep\"]', 'Truong Quyen', 'Advanced', 79.00, 79.000000, 'https://cdn.g6.edu/c/2.jpg', 4.92, 'Published', '2026-10-05 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(3, 2, 'CRS-003', 'Next.js & TypeScript Mastery', 'Production-ready e-commerce storefronts with Next.js.', '[\"App Router\",\"API\",\"Auth\",\"Deploy\"]', 'Nguyen Van Nam', 'Beginner', 39.00, 39.000000, 'https://cdn.g6.edu/c/3.jpg', 4.70, 'Published', '2026-10-10 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(4, 3, 'CRS-004', 'Applied Machine Learning in Python', 'Train, evaluate, and serve ML models in production.', '[\"Pandas\",\"Scikit\",\"XGBoost\",\"FastAPI\"]', 'Dr. Lan Pham', 'Intermediate', 59.00, 59.000000, 'https://cdn.g6.edu/c/4.jpg', 4.80, 'Published', '2026-10-12 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(5, 4, 'CRS-005', 'Docker & Kubernetes for Developers', 'Containerize microservices and orchestrate clusters.', '[\"Docker\",\"Compose\",\"K8s\",\"Helm\"]', 'Tran Minh Duc', 'Intermediate', 55.00, 55.000000, 'https://cdn.g6.edu/c/5.jpg', 4.65, 'Published', '2026-10-15 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(6, 5, 'CRS-006', 'Web3 & Smart Contract Auditing', 'Identify reentrancy, overflow, and access-control bugs.', '[\"SWC\",\"Slither\",\"Foundry\",\"Audit\"]', 'Le Hoang Hai', 'Advanced', 89.00, 89.000000, 'https://cdn.g6.edu/c/6.jpg', 4.95, 'Published', '2026-10-20 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(7, 6, 'CRS-007', 'Figma Design Systems from Scratch', 'Build scalable UI kits, tokens, and interactive flows.', '[\"Tokens\",\"Components\",\"AutoLayout\"]', 'Nguyen Mai Anh', 'Beginner', 29.00, 29.000000, 'https://cdn.g6.edu/c/7.jpg', 4.60, 'Published', '2026-10-25 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(8, 7, 'CRS-008', 'Flutter Cross-Platform Apps', 'Ship iOS and Android apps from a single codebase.', '[\"Widgets\",\"Bloc\",\"REST\",\"WalletConnect\"]', 'Pham Tuan Anh', 'Beginner', 45.00, 45.000000, 'https://cdn.g6.edu/c/8.jpg', 4.55, 'Published', '2026-11-01 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(9, 8, 'CRS-009', 'Digital Payments & Stablecoin Rails', 'Understand card networks, VietQR, and ERC-20 settlement.', '[\"ISO8583\",\"VietQR\",\"Stablecoin\"]', 'Dr. Hoang Minh', 'Intermediate', 65.00, 65.000000, 'https://cdn.g6.edu/c/9.jpg', 4.88, 'Hidden', '2026-11-05 09:00:00', '2026-12-08 12:49:07', '2026-12-08 12:49:07'),
(10, 9, 'CRS-010', 'Real-Time Event Streaming with Kafka', 'Process high-throughput blockchain and order events.', '[\"Kafka\",\"Producers\",\"Consumers\"]', 'Doan Tuan Kiet', 'Advanced', 69.00, 69.000000, 'https://cdn.g6.edu/c/10.jpg', 4.75, 'Draft', NULL, '2026-12-08 12:49:07', '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `enrollments`
--

CREATE TABLE `enrollments` (
  `enrollment_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `access_status` varchar(20) NOT NULL DEFAULT 'Provisional',
  `enrolled_at` datetime NOT NULL DEFAULT current_timestamp(),
  `completed_lectures` text DEFAULT NULL,
  `progress_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `last_accessed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `enrollments`
--

INSERT INTO `enrollments` (`enrollment_id`, `user_id`, `course_id`, `order_id`, `access_status`, `enrolled_at`, `completed_lectures`, `progress_percent`, `last_accessed_at`) VALUES
(1, 1, 1, 1, 'Active', '2026-12-08 12:49:07', '[\"L1\",\"L2\",\"L3\"]', 75.00, '2026-12-05 09:00:00'),
(2, 2, 2, 2, 'Active', '2026-12-08 12:49:07', '[\"L1\",\"L2\"]', 50.00, '2026-12-05 10:00:00'),
(3, 3, 6, 3, 'Active', '2026-12-08 12:49:07', '[\"L1\"]', 25.00, '2026-12-05 08:30:00'),
(4, 4, 3, 4, 'Provisional', '2026-12-08 12:49:07', '[\"L1\"]', 25.00, '2026-12-05 11:50:00'),
(5, 3, 8, 9, 'Active', '2026-12-08 12:49:07', '[]', 0.00, '2026-12-04 18:00:00'),
(6, 4, 1, 10, 'Active', '2026-12-08 12:49:07', '[\"L1\",\"L2\"]', 50.00, '2026-12-05 07:15:00'),
(7, 5, 1, 1, 'Active', '2026-12-08 12:49:07', '[\"L1\",\"L2\",\"L3\",\"L4\"]', 100.00, '2026-12-04 20:00:00'),
(8, 1, 5, 6, 'Revoked', '2026-12-08 12:49:07', '[]', 0.00, NULL),
(9, 2, 7, 7, 'Revoked', '2026-12-08 12:49:07', '[]', 0.00, NULL),
(10, 5, 2, 2, 'Active', '2026-12-08 12:49:07', '[\"L1\"]', 25.00, '2026-12-05 09:45:00');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `hd_wallets`
--

CREATE TABLE `hd_wallets` (
  `wallet_id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `derivation_index` int(11) NOT NULL,
  `wallet_address` varchar(42) NOT NULL,
  `network` varchar(60) NOT NULL,
  `token_symbol` varchar(20) NOT NULL,
  `expected_amount` decimal(18,6) NOT NULL,
  `wallet_status` varchar(20) NOT NULL DEFAULT 'Active',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `hd_wallets`
--

INSERT INTO `hd_wallets` (`wallet_id`, `order_id`, `derivation_index`, `wallet_address`, `network`, `token_symbol`, `expected_amount`, `wallet_status`, `created_at`) VALUES
(1, 1, 0, '0x1111111111111111111111111111111111111001', 'Ethereum Sepolia', 'USDC', 44.100000, 'Swept', '2026-12-08 12:49:07'),
(2, 2, 1, '0x1111111111111111111111111111111111111002', 'Ethereum Sepolia', 'USDC', 74.000000, 'Swept', '2026-12-08 12:49:07'),
(3, 3, 2, '0x1111111111111111111111111111111111111003', 'Ethereum Sepolia', 'USDC', 89.000000, 'Paid', '2026-12-08 12:49:07'),
(4, 4, 3, '0x1111111111111111111111111111111111111004', 'Ethereum Sepolia', 'USDC', 39.000000, 'Active', '2026-12-08 12:49:07'),
(5, 5, 4, '0x1111111111111111111111111111111111111005', 'Ethereum Sepolia', 'USDC', 59.000000, 'Active', '2026-12-08 12:49:07'),
(6, 6, 5, '0x1111111111111111111111111111111111111006', 'Ethereum Sepolia', 'USDC', 55.000000, 'Active', '2026-12-08 12:49:07'),
(7, 7, 6, '0x1111111111111111111111111111111111111007', 'Ethereum Sepolia', 'USDC', 29.000000, 'Active', '2026-12-08 12:49:07'),
(8, 8, 7, '0x1111111111111111111111111111111111111008', 'Ethereum Sepolia', 'USDC', 45.000000, 'Expired', '2026-12-08 12:49:07'),
(9, 9, 8, '0x1111111111111111111111111111111111111009', 'Ethereum Sepolia', 'USDC', 35.000000, 'Swept', '2026-12-08 12:49:07'),
(10, 10, 9, '0x1111111111111111111111111111111111111010', 'Ethereum Sepolia', 'USDT', 49.000000, 'Paid', '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `messages`
--

CREATE TABLE `messages` (
  `message_id` int(11) NOT NULL,
  `conversation_id` int(11) NOT NULL,
  `sender_id` int(11) NOT NULL,
  `content` text NOT NULL,
  `image_url` varchar(500) DEFAULT NULL,
  `sent_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `messages`
--

INSERT INTO `messages` (`message_id`, `conversation_id`, `sender_id`, `content`, `image_url`, `sent_at`) VALUES
(1, 1, 1, 'Hi, I paid 40 USDC instead of 55 USDC by mistake.', 'https://cdn.g6.edu/chat/tx1.png', '2026-12-08 12:49:07'),
(2, 1, 7, 'Let me check order ORD-20261204-006 and escalate to Tech.', NULL, '2026-12-08 12:49:07'),
(3, 2, 2, 'I accidentally sent the wrong token on Sepolia.', 'https://cdn.g6.edu/chat/tx2.png', '2026-12-08 12:49:07'),
(4, 2, 7, 'Forwarding this thread to Technician Quyên.', NULL, '2026-12-08 12:49:07'),
(5, 2, 9, 'Checked Etherscan: token contract does not match USDC.', NULL, '2026-12-08 12:49:07'),
(6, 3, 3, 'My previous order expired, how do I retry?', NULL, '2026-12-08 12:49:07'),
(7, 3, 8, 'You can click Regenerate Order in Order History.', NULL, '2026-12-08 12:49:07'),
(8, 6, 7, 'Can we verify Gas Station balance before tonight?', NULL, '2026-12-08 12:49:07'),
(9, 6, 9, 'Yes, topping up 0.2 Sepolia ETH now.', NULL, '2026-12-08 12:49:07'),
(10, 4, 4, 'I got 2 confirmations and can already watch Lesson 1!', NULL, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `notifications`
--

CREATE TABLE `notifications` (
  `notification_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `content` text NOT NULL,
  `type` varchar(30) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `notifications`
--

INSERT INTO `notifications` (`notification_id`, `user_id`, `title`, `content`, `type`, `is_read`, `created_at`) VALUES
(1, 1, 'Payment Confirmed', 'Order ORD-20261204-001 has reached 40 confirmations.', 'Payment', 1, '2026-12-08 12:49:07'),
(2, 2, 'Payment Confirmed', 'Order ORD-20261204-002 has been finalized.', 'Payment', 1, '2026-12-08 12:49:07'),
(3, 3, 'Course Unlocked', 'Web3 Auditing course is now active in My Courses.', 'Order', 0, '2026-12-08 12:49:07'),
(4, 4, 'Provisional Access', '2 confirmations detected. Course content unlocked!', 'Payment', 0, '2026-12-08 12:49:07'),
(5, 1, 'Underpayment Detected', 'Order ORD-20261204-006 received 40/55 USDC.', 'Payment', 0, '2026-12-08 12:49:07'),
(6, 7, 'Order Exception Alert', 'Customer 1 encountered UNDERPAYMENT on ORD-006.', 'Order', 0, '2026-12-08 12:49:07'),
(7, 8, 'Daily Revenue Ready', 'New Stablecoin orders recorded for 2026-12-04.', 'Order', 1, '2026-12-08 12:49:07'),
(8, 9, 'Low Gas Station ETH', 'Gas Station balance fell below 0.05 ETH.', 'System_Alert', 0, '2026-12-08 12:49:07'),
(9, 10, 'RPC Timeout Warning', 'Primary Sepolia RPC node experienced a 5s timeout.', 'System_Alert', 1, '2026-12-08 12:49:07'),
(10, 9, 'Auto-Sweep Completed', 'Swept 74.00 USDC from wallet #2 to Treasury.', 'System_Alert', 1, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `onchain_transactions`
--

CREATE TABLE `onchain_transactions` (
  `tx_id` int(11) NOT NULL,
  `wallet_id` int(11) NOT NULL,
  `tx_hash` varchar(66) NOT NULL,
  `from_address` varchar(42) NOT NULL,
  `to_address` varchar(42) NOT NULL,
  `token_contract` varchar(42) NOT NULL,
  `amount_received` decimal(18,6) NOT NULL,
  `block_number` bigint(20) NOT NULL,
  `confirmations` int(11) NOT NULL DEFAULT 0,
  `tx_status` varchar(20) NOT NULL DEFAULT 'Detected',
  `exception_reason` varchar(50) DEFAULT NULL,
  `detected_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `onchain_transactions`
--

INSERT INTO `onchain_transactions` (`tx_id`, `wallet_id`, `tx_hash`, `from_address`, `to_address`, `token_contract`, `amount_received`, `block_number`, `confirmations`, `tx_status`, `exception_reason`, `detected_at`) VALUES
(1, 1, '0xaaaa111111111111111111111111111111111111111111111111111111111001', '0x9999000000000000000000000000000000000001', '0x1111111111111111111111111111111111111001', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 44.100000, 7100100, 45, 'Confirmed', NULL, '2026-12-08 12:49:07'),
(2, 2, '0xaaaa111111111111111111111111111111111111111111111111111111111002', '0x9999000000000000000000000000000000000002', '0x1111111111111111111111111111111111111002', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 74.000000, 7100250, 42, 'Confirmed', NULL, '2026-12-08 12:49:07'),
(3, 3, '0xaaaa111111111111111111111111111111111111111111111111111111111003', '0x9999000000000000000000000000000000000003', '0x1111111111111111111111111111111111111003', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 89.000000, 7100400, 40, 'Confirmed', NULL, '2026-12-08 12:49:07'),
(4, 4, '0xaaaa111111111111111111111111111111111111111111111111111111111004', '0x9999000000000000000000000000000000000004', '0x1111111111111111111111111111111111111004', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 39.000000, 7105000, 3, 'Confirming', NULL, '2026-12-08 12:49:07'),
(5, 6, '0xaaaa111111111111111111111111111111111111111111111111111111111005', '0x9999000000000000000000000000000000000001', '0x1111111111111111111111111111111111111006', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 40.000000, 7100600, 40, 'Exception', 'UNDERPAYMENT', '2026-12-08 12:49:07'),
(6, 7, '0xaaaa111111111111111111111111111111111111111111111111111111111006', '0x9999000000000000000000000000000000000002', '0x1111111111111111111111111111111111111007', '0xBAD0000000000000000000000000000000000000', 29.000000, 7100700, 40, 'Exception', 'WRONG_TOKEN', '2026-12-08 12:49:07'),
(7, 8, '0xaaaa111111111111111111111111111111111111111111111111111111111007', '0x9999000000000000000000000000000000000003', '0x1111111111111111111111111111111111111008', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 45.000000, 7100850, 40, 'Exception', 'LATE_PAYMENT', '2026-12-08 12:49:07'),
(8, 9, '0xaaaa111111111111111111111111111111111111111111111111111111111008', '0x9999000000000000000000000000000000000003', '0x1111111111111111111111111111111111111009', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 35.000000, 7100900, 41, 'Confirmed', NULL, '2026-12-08 12:49:07'),
(9, 10, '0xaaaa111111111111111111111111111111111111111111111111111111111009', '0x9999000000000000000000000000000000000004', '0x1111111111111111111111111111111111111010', '0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0', 49.000000, 7101000, 40, 'Confirmed', NULL, '2026-12-08 12:49:07'),
(10, 1, '0xaaaa111111111111111111111111111111111111111111111111111111111010', '0x9999000000000000000000000000000000000001', '0x1111111111111111111111111111111111111001', '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', 44.100000, 7100150, 40, 'Exception', 'DUPLICATE_PAYMENT', '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `orders`
--

CREATE TABLE `orders` (
  `order_id` int(11) NOT NULL,
  `order_code` varchar(50) NOT NULL,
  `user_id` int(11) NOT NULL,
  `payment_method_id` int(11) NOT NULL,
  `promo_code_id` int(11) DEFAULT NULL,
  `regenerated_from_order_id` int(11) DEFAULT NULL,
  `total_amount_usd` decimal(12,2) NOT NULL,
  `discount_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `final_amount` decimal(12,2) NOT NULL,
  `order_status` varchar(30) NOT NULL DEFAULT 'Pending Payment',
  `paid_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `orders`
--

INSERT INTO `orders` (`order_id`, `order_code`, `user_id`, `payment_method_id`, `promo_code_id`, `regenerated_from_order_id`, `total_amount_usd`, `discount_amount`, `final_amount`, `order_status`, `paid_at`, `created_at`, `expires_at`) VALUES
(1, 'ORD-20261204-001', 1, 1, 1, NULL, 49.00, 4.90, 44.10, 'Paid', '2026-12-04 10:12:00', '2026-12-04 10:00:00', '2026-12-04 10:15:00'),
(2, 'ORD-20261204-002', 2, 1, 2, NULL, 79.00, 5.00, 74.00, 'Paid', '2026-12-04 11:10:00', '2026-12-04 11:00:00', '2026-12-04 11:15:00'),
(3, 'ORD-20261204-003', 3, 1, NULL, NULL, 89.00, 0.00, 89.00, 'Paid', '2026-12-04 12:14:00', '2026-12-04 12:00:00', '2026-12-04 12:15:00'),
(4, 'ORD-20261204-004', 4, 1, NULL, NULL, 39.00, 0.00, 39.00, 'Confirming', NULL, '2026-12-05 11:45:00', '2026-12-05 12:00:00'),
(5, 'ORD-20261204-005', 5, 1, NULL, NULL, 59.00, 0.00, 59.00, 'Pending Payment', NULL, '2026-12-05 11:55:00', '2026-12-05 12:10:00'),
(6, 'ORD-20261204-006', 1, 1, NULL, NULL, 55.00, 0.00, 55.00, 'Payment Exception', NULL, '2026-12-04 14:00:00', '2026-12-04 14:15:00'),
(7, 'ORD-20261204-007', 2, 1, NULL, NULL, 29.00, 0.00, 29.00, 'Payment Exception', NULL, '2026-12-04 15:00:00', '2026-12-04 15:15:00'),
(8, 'ORD-20261204-008', 3, 1, NULL, NULL, 45.00, 0.00, 45.00, 'Expired', NULL, '2026-12-04 16:00:00', '2026-12-04 16:15:00'),
(9, 'ORD-20261204-009', 3, 1, 5, 8, 45.00, 10.00, 35.00, 'Paid', '2026-12-04 16:28:00', '2026-12-04 16:20:00', '2026-12-04 16:35:00'),
(10, 'ORD-20261204-010', 4, 2, NULL, NULL, 49.00, 0.00, 49.00, 'Paid', '2026-12-04 17:05:00', '2026-12-04 17:00:00', '2026-12-04 17:15:00');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `order_items`
--

CREATE TABLE `order_items` (
  `order_item_id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `course_id` int(11) NOT NULL,
  `unit_price` decimal(12,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `order_items`
--

INSERT INTO `order_items` (`order_item_id`, `order_id`, `course_id`, `unit_price`) VALUES
(1, 1, 1, 49.00),
(2, 2, 2, 79.00),
(3, 3, 6, 89.00),
(4, 4, 3, 39.00),
(5, 5, 4, 59.00),
(6, 6, 5, 55.00),
(7, 7, 7, 29.00),
(8, 8, 8, 45.00),
(9, 9, 8, 45.00),
(10, 10, 1, 49.00);

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `token_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `password_reset_tokens`
--

INSERT INTO `password_reset_tokens` (`token_id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at`) VALUES
(1, 1, 'sha256_tok_01', '2026-12-05 13:00:00', '2026-12-05 12:10:00', '2026-12-08 12:49:07'),
(2, 2, 'sha256_tok_02', '2026-12-05 14:00:00', NULL, '2026-12-08 12:49:07'),
(3, 3, 'sha256_tok_03', '2026-12-04 10:00:00', '2026-12-04 09:30:00', '2026-12-08 12:49:07'),
(4, 4, 'sha256_tok_04', '2026-12-04 11:00:00', NULL, '2026-12-08 12:49:07'),
(5, 5, 'sha256_tok_05', '2026-12-05 15:00:00', NULL, '2026-12-08 12:49:07'),
(6, 6, 'sha256_tok_06', '2026-12-03 10:00:00', NULL, '2026-12-08 12:49:07'),
(7, 7, 'sha256_tok_07', '2026-12-05 16:00:00', '2026-12-05 15:05:00', '2026-12-08 12:49:07'),
(8, 8, 'sha256_tok_08', '2026-12-05 17:00:00', NULL, '2026-12-08 12:49:07'),
(9, 9, 'sha256_tok_09', '2026-12-05 18:00:00', NULL, '2026-12-08 12:49:07'),
(10, 10, 'sha256_tok_10', '2026-12-05 19:00:00', NULL, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `payment_methods`
--

CREATE TABLE `payment_methods` (
  `payment_method_id` int(11) NOT NULL,
  `method_code` varchar(50) NOT NULL,
  `method_name` varchar(100) NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `config_details` text DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `payment_methods`
--

INSERT INTO `payment_methods` (`payment_method_id`, `method_code`, `method_name`, `is_enabled`, `config_details`, `updated_by`, `updated_at`) VALUES
(1, 'STABLECOIN_ERC20', 'Stablecoin (USDC/USDT ERC-20)', 1, '{\"network\":\"Ethereum Sepolia\",\"confirmations\":40}', 9, '2026-12-08 12:49:07'),
(2, 'VIETQR', 'VietQR Bank Transfer', 1, '{\"bank\":\"Vietcombank\",\"account\":\"1029384756\"}', 9, '2026-12-08 12:49:07'),
(3, 'CREDIT_CARD', 'Visa / Mastercard Credit', 1, '{\"provider\":\"Stripe\"}', 9, '2026-12-08 12:49:07'),
(4, 'DEBIT_CARD', 'Domestic & Intl Debit Card', 1, '{\"provider\":\"Stripe\"}', 10, '2026-12-08 12:49:07'),
(5, 'PREPAID_CARD', 'Prepaid Card', 0, '{\"provider\":\"Stripe\"}', 10, '2026-12-08 12:49:07'),
(6, 'PAYPAL', 'PayPal Express', 1, '{\"mode\":\"sandbox\"}', 9, '2026-12-08 12:49:07'),
(7, 'MOMO', 'MoMo E-Wallet', 1, '{\"partnerCode\":\"G6EDU\"}', 9, '2026-12-08 12:49:07'),
(8, 'ZALOPAY', 'ZaloPay E-Wallet', 1, '{\"appId\":\"2554\"}', 10, '2026-12-08 12:49:07'),
(9, 'APPLE_PAY', 'Apple Pay', 0, '{\"merchantId\":\"merchant.g6.edu\"}', 10, '2026-12-08 12:49:07'),
(10, 'GOOGLE_PAY', 'Google Pay', 0, '{\"merchantId\":\"g6-edu-gpay\"}', 10, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `promo_codes`
--

CREATE TABLE `promo_codes` (
  `promo_code_id` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `discount_type` varchar(20) NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `valid_from` datetime NOT NULL,
  `valid_to` datetime NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `promo_codes`
--

INSERT INTO `promo_codes` (`promo_code_id`, `code`, `discount_type`, `discount_value`, `valid_from`, `valid_to`, `status`) VALUES
(1, 'WELCOME10', 'Percentage', 10.00, '2026-11-01 00:00:00', '2026-12-31 23:59:59', 'Active'),
(2, 'WEB3SAVE5', 'Fixed', 5.00, '2026-11-01 00:00:00', '2026-12-31 23:59:59', 'Active'),
(3, 'G6VIP20', 'Percentage', 20.00, '2026-11-15 00:00:00', '2026-12-20 23:59:59', 'Active'),
(4, 'STUDENT15', 'Percentage', 15.00, '2026-10-01 00:00:00', '2026-12-31 23:59:59', 'Active'),
(5, 'CRYPTO10', 'Fixed', 10.00, '2026-12-01 00:00:00', '2026-12-31 23:59:59', 'Active'),
(6, 'BLACKFRI25', 'Percentage', 25.00, '2026-11-25 00:00:00', '2026-11-30 23:59:59', 'Expired'),
(7, 'LAUNCH50', 'Percentage', 50.00, '2026-09-01 00:00:00', '2026-09-30 23:59:59', 'Expired'),
(8, 'NEWYEAR12', 'Percentage', 12.00, '2026-12-01 00:00:00', '2027-01-15 23:59:59', 'Active'),
(9, 'FLASH8', 'Fixed', 8.00, '2026-12-01 00:00:00', '2026-12-10 23:59:59', 'Active'),
(10, 'TESTPROMO', 'Fixed', 1.00, '2026-11-01 00:00:00', '2026-12-31 23:59:59', 'Inactive');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `refund_requests`
--

CREATE TABLE `refund_requests` (
  `refund_id` int(11) NOT NULL,
  `order_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `reason` text NOT NULL,
  `refund_amount` decimal(12,2) NOT NULL,
  `destination_address` varchar(150) DEFAULT NULL,
  `refund_status` varchar(20) NOT NULL DEFAULT 'Pending',
  `refund_tx_hash` varchar(66) DEFAULT NULL,
  `reviewed_by` int(11) DEFAULT NULL,
  `admin_note` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `resolved_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `refund_requests`
--

INSERT INTO `refund_requests` (`refund_id`, `order_id`, `user_id`, `reason`, `refund_amount`, `destination_address`, `refund_status`, `refund_tx_hash`, `reviewed_by`, `admin_note`, `created_at`, `resolved_at`) VALUES
(1, 1, 1, 'Duplicate purchase on another account', 44.10, '0x9999000000000000000000000000000000000001', 'Refunded', '0xdddd000000000000000000000000000000000000000000000000000000000001', 9, 'Verified on-chain & refunded', '2026-12-08 12:49:07', '2026-12-05 09:00:00'),
(2, 2, 2, 'Course difficulty too advanced', 74.00, '0x9999000000000000000000000000000000000002', 'Approved', NULL, 7, 'Approved within 24h policy', '2026-12-08 12:49:07', '2026-12-05 10:00:00'),
(3, 3, 3, 'Accidental checkout without promo code', 89.00, '0x9999000000000000000000000000000000000003', 'Under_Review', NULL, 7, 'Checking enrollment usage', '2026-12-08 12:49:07', NULL),
(4, 9, 3, 'Audio quality issue in Module 1', 35.00, '0x9999000000000000000000000000000000000003', 'Pending', NULL, NULL, NULL, '2026-12-08 12:49:07', NULL),
(5, 10, 4, 'Paid twice via VietQR', 49.00, 'VCB - 0123456789 - PHAM GIA HUY', 'Refunded', 'BANK_REF_20261205_001', 8, 'Bank transfer completed', '2026-12-08 12:49:07', '2026-12-05 11:00:00'),
(6, 1, 1, 'Previous refund request test', 44.10, '0x9999000000000000000000000000000000000001', 'Rejected', NULL, 7, 'Already completed 80% course', '2026-12-08 12:49:07', '2026-12-04 18:00:00'),
(7, 2, 2, 'Need invoice under company name', 74.00, '0x9999000000000000000000000000000000000002', 'Rejected', NULL, 8, 'Issued new tax invoice', '2026-12-08 12:49:07', '2026-12-04 19:00:00'),
(8, 3, 3, 'Requesting partial promo adjustment', 10.00, '0x9999000000000000000000000000000000000003', 'Pending', NULL, NULL, NULL, '2026-12-08 12:49:07', NULL),
(9, 9, 3, 'Switching to team license', 35.00, '0x9999000000000000000000000000000000000003', 'Under_Review', NULL, 9, 'Verifying Treasury receipt', '2026-12-08 12:49:07', NULL),
(10, 10, 4, 'Wrong bank account selected initially', 49.00, 'VCB - 0123456789 - PHAM GIA HUY', 'Rejected', NULL, 8, 'Duplicate of ticket #5', '2026-12-08 12:49:07', '2026-12-05 11:15:00');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `sweep_logs`
--

CREATE TABLE `sweep_logs` (
  `sweep_id` int(11) NOT NULL,
  `wallet_id` int(11) NOT NULL,
  `triggered_by` int(11) DEFAULT NULL,
  `sweep_type` varchar(20) NOT NULL DEFAULT 'Auto',
  `gas_tx_hash` varchar(66) DEFAULT NULL,
  `gas_funded_eth` decimal(18,8) DEFAULT NULL,
  `sweep_tx_hash` varchar(66) DEFAULT NULL,
  `amount_swept` decimal(18,6) DEFAULT NULL,
  `destination_address` varchar(42) NOT NULL,
  `sweep_status` varchar(20) NOT NULL DEFAULT 'Pending_Gas',
  `error_message` text DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `completed_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `sweep_logs`
--

INSERT INTO `sweep_logs` (`sweep_id`, `wallet_id`, `triggered_by`, `sweep_type`, `gas_tx_hash`, `gas_funded_eth`, `sweep_tx_hash`, `amount_swept`, `destination_address`, `sweep_status`, `error_message`, `created_at`, `completed_at`) VALUES
(1, 1, NULL, 'Auto', '0xbbbb000000000000000000000000000000000000000000000000000000000001', 0.00120000, '0xcccc000000000000000000000000000000000000000000000000000000000001', 44.100000, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Completed', NULL, '2026-12-08 12:49:07', '2026-12-04 10:22:00'),
(2, 2, NULL, 'Auto', '0xbbbb000000000000000000000000000000000000000000000000000000000002', 0.00125000, '0xcccc000000000000000000000000000000000000000000000000000000000002', 74.000000, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Completed', NULL, '2026-12-08 12:49:07', '2026-12-04 11:20:00'),
(3, 3, 9, 'Manual', '0xbbbb000000000000000000000000000000000000000000000000000000000003', 0.00150000, NULL, NULL, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Sweeping', NULL, '2026-12-08 12:49:07', NULL),
(4, 9, NULL, 'Auto', '0xbbbb000000000000000000000000000000000000000000000000000000000004', 0.00110000, '0xcccc000000000000000000000000000000000000000000000000000000000004', 35.000000, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Completed', NULL, '2026-12-08 12:49:07', '2026-12-04 16:38:00'),
(5, 10, NULL, 'Auto', NULL, NULL, NULL, NULL, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Pending_Gas', NULL, '2026-12-08 12:49:07', NULL),
(6, 3, NULL, 'Auto', NULL, NULL, NULL, NULL, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Failed', 'RPC timeout during gas estimation', '2026-12-08 12:49:07', NULL),
(7, 1, 10, 'Manual', '0xbbbb000000000000000000000000000000000000000000000000000000000007', 0.00100000, '0xcccc000000000000000000000000000000000000000000000000000000000007', 44.100000, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Completed', NULL, '2026-12-08 12:49:07', '2026-12-04 10:25:00'),
(8, 2, 9, 'Manual', NULL, NULL, NULL, NULL, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Failed', 'Gas Station ETH below threshold', '2026-12-08 12:49:07', NULL),
(9, 9, 10, 'Manual', '0xbbbb000000000000000000000000000000000000000000000000000000000009', 0.00130000, '0xcccc000000000000000000000000000000000000000000000000000000000009', 35.000000, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Completed', NULL, '2026-12-08 12:49:07', '2026-12-04 16:40:00'),
(10, 10, 9, 'Manual', '0xbbbb000000000000000000000000000000000000000000000000000000000010', 0.00115000, NULL, NULL, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Sweeping', NULL, '2026-12-08 12:49:07', NULL);

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `treasury_audit_logs`
--

CREATE TABLE `treasury_audit_logs` (
  `audit_id` int(11) NOT NULL,
  `config_id` int(11) NOT NULL,
  `changed_by` int(11) NOT NULL,
  `old_address` varchar(42) NOT NULL,
  `new_address` varchar(42) NOT NULL,
  `reason` text NOT NULL,
  `changed_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `treasury_audit_logs`
--

INSERT INTO `treasury_audit_logs` (`audit_id`, `config_id`, `changed_by`, `old_address`, `new_address`, `reason`, `changed_at`) VALUES
(1, 1, 9, '0x7777777777777777777777777777777777777000', '0x7777777777777777777777777777777777777001', 'Initial Treasury deployment', '2026-12-08 12:49:07'),
(2, 2, 9, '0x7777777777777777777777777777777777777001', '0x7777777777777777777777777777777777777002', 'Quarterly cold wallet rotation', '2026-12-08 12:49:07'),
(3, 3, 10, '0x7777777777777777777777777777777777777002', '0x7777777777777777777777777777777777777003', 'Multi-sig signer update', '2026-12-08 12:49:07'),
(4, 4, 9, '0x7777777777777777777777777777777777777003', '0x7777777777777777777777777777777777777004', 'Emergency key rotation drill', '2026-12-08 12:49:07'),
(5, 5, 10, '0x7777777777777777777777777777777777777004', '0x7777777777777777777777777777777777777005', 'Migrated to Gnosis Safe', '2026-12-08 12:49:07'),
(6, 6, 9, '0x7777777777777777777777777777777777777005', '0x7777777777777777777777777777777777777006', 'Sepolia staging test', '2026-12-08 12:49:07'),
(7, 7, 10, '0x7777777777777777777777777777777777777006', '0x7777777777777777777777777777777777777007', 'Hardware wallet verification', '2026-12-08 12:49:07'),
(8, 8, 9, '0x7777777777777777777777777777777777777007', '0x7777777777777777777777777777777777777008', 'Policy compliance update', '2026-12-08 12:49:07'),
(9, 9, 10, '0x7777777777777777777777777777777777777008', '0x7777777777777777777777777777777777777009', 'Scheduled Treasury backup', '2026-12-08 12:49:07'),
(10, 10, 9, '0x7777777777777777777777777777777777777009', '0x86E0788724Ba9a28787f695cab68d8137DA427DD', 'Active test Treasury Wallet', '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `treasury_configs`
--

CREATE TABLE `treasury_configs` (
  `config_id` int(11) NOT NULL,
  `treasury_address` varchar(42) NOT NULL,
  `gas_station_address` varchar(42) NOT NULL,
  `low_gas_threshold_eth` decimal(18,8) NOT NULL DEFAULT 0.05000000,
  `config_source` varchar(50) NOT NULL DEFAULT 'Database Override',
  `updated_by` int(11) NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `treasury_configs`
--

INSERT INTO `treasury_configs` (`config_id`, `treasury_address`, `gas_station_address`, `low_gas_threshold_eth`, `config_source`, `updated_by`, `updated_at`) VALUES
(1, '0x7777777777777777777777777777777777777001', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.05000000, 'Environment Variable', 9, '2026-12-08 12:49:07'),
(2, '0x7777777777777777777777777777777777777002', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.05000000, 'Database Override', 9, '2026-12-08 12:49:07'),
(3, '0x7777777777777777777777777777777777777003', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.08000000, 'Database Override', 10, '2026-12-08 12:49:07'),
(4, '0x7777777777777777777777777777777777777004', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.10000000, 'Database Override', 9, '2026-12-08 12:49:07'),
(5, '0x7777777777777777777777777777777777777005', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.05000000, 'Database Override', 10, '2026-12-08 12:49:07'),
(6, '0x7777777777777777777777777777777777777006', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.05000000, 'Database Override', 9, '2026-12-08 12:49:07'),
(7, '0x7777777777777777777777777777777777777007', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.06000000, 'Database Override', 10, '2026-12-08 12:49:07'),
(8, '0x7777777777777777777777777777777777777008', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.07000000, 'Database Override', 9, '2026-12-08 12:49:07'),
(9, '0x7777777777777777777777777777777777777009', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.05000000, 'Database Override', 10, '2026-12-08 12:49:07'),
(10, '0x86E0788724Ba9a28787f695cab68d8137DA427DD', '0xD6bc035e668549baE8DB440745Ec8b170B74DE08', 0.05000000, 'Database Override', 9, '2026-12-08 12:49:07');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(150) NOT NULL,
  `email` varchar(191) NOT NULL,
  `phone_number` varchar(20) DEFAULT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `oauth_provider` varchar(30) NOT NULL DEFAULT 'Local',
  `oauth_id` varchar(191) DEFAULT NULL,
  `avatar_url` varchar(500) DEFAULT NULL,
  `role` varchar(30) NOT NULL DEFAULT 'Customer',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `users`
--

INSERT INTO `users` (`user_id`, `full_name`, `email`, `phone_number`, `password_hash`, `oauth_provider`, `oauth_id`, `avatar_url`, `role`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Nguyen Minh Anh', 'anh.nguyen@gmail.com', '+84912345678', '$2b$10$hash01', 'Local', NULL, 'https://cdn.g6.edu/avt/1.png', 'Customer', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(2, 'Tran Quoc Bao', 'bao.tran@gmail.com', '+84987654321', '$2b$10$hash02', 'Google', 'gg_10002', 'https://cdn.g6.edu/avt/2.png', 'Customer', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(3, 'Le Thi Thu Thuy', 'thuy.le@gmail.com', '+84394687675', '$2b$10$hash03', 'Local', NULL, 'https://cdn.g6.edu/avt/3.png', 'Customer', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(4, 'Pham Gia Huy', 'huy.pham@gmail.com', '+84905123456', NULL, 'Facebook', 'fb_20004', 'https://cdn.g6.edu/avt/4.png', 'Customer', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(5, 'Pham Thi Ngoc Linh', 'linh.pham@gmail.com', '+84382910456', '$2b$10$SpYL/ijKtaScXj7mXWbxB.rVeyVFiJiXzQ.8npy8drnDbdcUjeqJG', 'Local', NULL, 'https://cdn.g6.edu/avt/5.png', 'Customer', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(6, 'Vo Duc Thinh', 'thinh.vo@gmail.com', '+84793456128', '$2b$10$hash06', 'Local', NULL, 'https://cdn.g6.edu/avt/6.png', 'Customer', 0, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(7, 'Lo Thi Huyen Trang', 'trang.sales@g6.edu', '+84964218753', '$2b$10$hash07', 'Local', NULL, 'https://cdn.g6.edu/avt/7.png', 'Sales', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(8, 'Nguyen Mai Anh', 'maianh.sales@g6.edu', '+84356789124', '$2b$10$5KeTcpcOFoNmpvvf4CiTRuyIKIYRu7matOaHgV7CI3Ykq4/35gXAu', 'Local', NULL, 'https://cdn.g6.edu/avt/8.png', 'Sales', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(9, 'Truong Quyen', 'quyen.tech@g6.edu', '+84931245689', '$2b$10$hiT5EI4g7HaHft/72Yc4XOI40Z2zBikj1AjfAdyN9c7KH1e6AQIG6', 'Local', NULL, 'https://cdn.g6.edu/avt/9.png', 'Technician', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06'),
(10, 'Doan Tuan Kiet', 'kiet.tech@g6.edu', '+84865432198', '$2b$10$hash10', 'Local', NULL, 'https://cdn.g6.edu/avt/10.png', 'Technician', 1, '2026-12-08 12:49:06', '2026-12-08 12:49:06');

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `worker_monitors`
--

CREATE TABLE `worker_monitors` (
  `monitor_id` int(11) NOT NULL,
  `service_name` varchar(60) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Online',
  `last_heartbeat` datetime NOT NULL DEFAULT current_timestamp(),
  `last_processed_block` bigint(20) DEFAULT NULL,
  `error_message` text DEFAULT NULL,
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Đang đổ dữ liệu cho bảng `worker_monitors`
--

INSERT INTO `worker_monitors` (`monitor_id`, `service_name`, `status`, `last_heartbeat`, `last_processed_block`, `error_message`, `updated_at`) VALUES
(1, 'Event_Watcher', 'Online', '2026-12-05 12:00:00', 7105003, NULL, '2026-12-08 12:49:07'),
(2, 'Auto_Sweep_Worker', 'Online', '2026-12-05 12:00:00', 7105003, NULL, '2026-12-08 12:49:07'),
(3, 'RPC_Node_Primary', 'Online', '2026-12-05 12:00:00', 7105003, NULL, '2026-12-08 12:49:07'),
(4, 'RPC_Node_Backup', 'Online', '2026-12-05 11:59:55', 7105002, NULL, '2026-12-08 12:49:07'),
(5, 'Gas_Station_Monitor', 'Online', '2026-12-05 12:00:00', NULL, NULL, '2026-12-08 12:49:07'),
(6, 'Order_Expiry_Cron', 'Online', '2026-12-05 12:00:00', NULL, NULL, '2026-12-08 12:49:07'),
(7, 'Reorg_Detector', 'Online', '2026-12-05 12:00:00', 7105003, NULL, '2026-12-08 12:49:07'),
(8, 'Email_Notifier', 'Online', '2026-12-05 11:59:50', NULL, NULL, '2026-12-08 12:49:07'),
(9, 'Price_Oracle_Sync', 'Error', '2026-12-05 11:45:00', NULL, 'Rate limit exceeded on CoinGecko API', '2026-12-08 12:49:07'),
(10, 'Webhook_Dispatcher', 'Offline', '2026-12-05 11:30:00', NULL, 'Scheduled maintenance', '2026-12-08 12:49:07');

--
-- Chỉ mục cho các bảng đã đổ
--

--
-- Chỉ mục cho bảng `carts`
--
ALTER TABLE `carts`
  ADD PRIMARY KEY (`cart_id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD KEY `fk_carts_promo` (`promo_code_id`);

--
-- Chỉ mục cho bảng `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`cart_item_id`),
  ADD UNIQUE KEY `uq_cart_course` (`cart_id`,`course_id`),
  ADD KEY `fk_cart_items_course` (`course_id`);

--
-- Chỉ mục cho bảng `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`category_id`),
  ADD UNIQUE KEY `category_code` (`category_code`);

--
-- Chỉ mục cho bảng `conversations`
--
ALTER TABLE `conversations`
  ADD PRIMARY KEY (`conversation_id`),
  ADD KEY `fk_conv_customer` (`customer_id`),
  ADD KEY `fk_conv_sales` (`sales_id`),
  ADD KEY `fk_conv_technician` (`technician_id`);

--
-- Chỉ mục cho bảng `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`course_id`),
  ADD UNIQUE KEY `course_code` (`course_code`),
  ADD KEY `fk_courses_category` (`category_id`);

--
-- Chỉ mục cho bảng `enrollments`
--
ALTER TABLE `enrollments`
  ADD PRIMARY KEY (`enrollment_id`),
  ADD UNIQUE KEY `uq_enrollment_user_course` (`user_id`,`course_id`),
  ADD KEY `fk_enrollments_course` (`course_id`),
  ADD KEY `fk_enrollments_order` (`order_id`);

--
-- Chỉ mục cho bảng `hd_wallets`
--
ALTER TABLE `hd_wallets`
  ADD PRIMARY KEY (`wallet_id`),
  ADD UNIQUE KEY `order_id` (`order_id`),
  ADD UNIQUE KEY `derivation_index` (`derivation_index`),
  ADD UNIQUE KEY `wallet_address` (`wallet_address`);

--
-- Chỉ mục cho bảng `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`message_id`),
  ADD KEY `fk_messages_conv` (`conversation_id`),
  ADD KEY `fk_messages_sender` (`sender_id`);

--
-- Chỉ mục cho bảng `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`notification_id`),
  ADD KEY `fk_notifications_user` (`user_id`);

--
-- Chỉ mục cho bảng `onchain_transactions`
--
ALTER TABLE `onchain_transactions`
  ADD PRIMARY KEY (`tx_id`),
  ADD UNIQUE KEY `tx_hash` (`tx_hash`),
  ADD KEY `fk_onchain_tx_wallet` (`wallet_id`);

--
-- Chỉ mục cho bảng `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`order_id`),
  ADD UNIQUE KEY `order_code` (`order_code`),
  ADD KEY `fk_orders_user` (`user_id`),
  ADD KEY `fk_orders_method` (`payment_method_id`),
  ADD KEY `fk_orders_promo` (`promo_code_id`),
  ADD KEY `fk_orders_regenerated` (`regenerated_from_order_id`);

--
-- Chỉ mục cho bảng `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`order_item_id`),
  ADD KEY `fk_order_items_order` (`order_id`),
  ADD KEY `fk_order_items_course` (`course_id`);

--
-- Chỉ mục cho bảng `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`token_id`),
  ADD KEY `fk_reset_tokens_user` (`user_id`);

--
-- Chỉ mục cho bảng `payment_methods`
--
ALTER TABLE `payment_methods`
  ADD PRIMARY KEY (`payment_method_id`),
  ADD UNIQUE KEY `method_code` (`method_code`),
  ADD KEY `fk_payment_methods_user` (`updated_by`);

--
-- Chỉ mục cho bảng `promo_codes`
--
ALTER TABLE `promo_codes`
  ADD PRIMARY KEY (`promo_code_id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Chỉ mục cho bảng `refund_requests`
--
ALTER TABLE `refund_requests`
  ADD PRIMARY KEY (`refund_id`),
  ADD KEY `fk_refund_order` (`order_id`),
  ADD KEY `fk_refund_user` (`user_id`),
  ADD KEY `fk_refund_reviewer` (`reviewed_by`);

--
-- Chỉ mục cho bảng `sweep_logs`
--
ALTER TABLE `sweep_logs`
  ADD PRIMARY KEY (`sweep_id`),
  ADD KEY `fk_sweep_logs_wallet` (`wallet_id`),
  ADD KEY `fk_sweep_logs_user` (`triggered_by`);

--
-- Chỉ mục cho bảng `treasury_audit_logs`
--
ALTER TABLE `treasury_audit_logs`
  ADD PRIMARY KEY (`audit_id`),
  ADD KEY `fk_treasury_audit_config` (`config_id`),
  ADD KEY `fk_treasury_audit_user` (`changed_by`);

--
-- Chỉ mục cho bảng `treasury_configs`
--
ALTER TABLE `treasury_configs`
  ADD PRIMARY KEY (`config_id`),
  ADD KEY `fk_treasury_configs_user` (`updated_by`);

--
-- Chỉ mục cho bảng `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Chỉ mục cho bảng `worker_monitors`
--
ALTER TABLE `worker_monitors`
  ADD PRIMARY KEY (`monitor_id`),
  ADD UNIQUE KEY `service_name` (`service_name`);

--
-- AUTO_INCREMENT cho các bảng đã đổ
--

--
-- AUTO_INCREMENT cho bảng `carts`
--
ALTER TABLE `carts`
  MODIFY `cart_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `cart_item_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `categories`
--
ALTER TABLE `categories`
  MODIFY `category_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `conversations`
--
ALTER TABLE `conversations`
  MODIFY `conversation_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `courses`
--
ALTER TABLE `courses`
  MODIFY `course_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `enrollments`
--
ALTER TABLE `enrollments`
  MODIFY `enrollment_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `hd_wallets`
--
ALTER TABLE `hd_wallets`
  MODIFY `wallet_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `messages`
--
ALTER TABLE `messages`
  MODIFY `message_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `notifications`
--
ALTER TABLE `notifications`
  MODIFY `notification_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `onchain_transactions`
--
ALTER TABLE `onchain_transactions`
  MODIFY `tx_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `orders`
--
ALTER TABLE `orders`
  MODIFY `order_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `order_items`
--
ALTER TABLE `order_items`
  MODIFY `order_item_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  MODIFY `token_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `payment_methods`
--
ALTER TABLE `payment_methods`
  MODIFY `payment_method_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `promo_codes`
--
ALTER TABLE `promo_codes`
  MODIFY `promo_code_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `refund_requests`
--
ALTER TABLE `refund_requests`
  MODIFY `refund_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `sweep_logs`
--
ALTER TABLE `sweep_logs`
  MODIFY `sweep_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `treasury_audit_logs`
--
ALTER TABLE `treasury_audit_logs`
  MODIFY `audit_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `treasury_configs`
--
ALTER TABLE `treasury_configs`
  MODIFY `config_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT cho bảng `worker_monitors`
--
ALTER TABLE `worker_monitors`
  MODIFY `monitor_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- Các ràng buộc cho các bảng đã đổ
--

--
-- Các ràng buộc cho bảng `carts`
--
ALTER TABLE `carts`
  ADD CONSTRAINT `fk_carts_promo` FOREIGN KEY (`promo_code_id`) REFERENCES `promo_codes` (`promo_code_id`),
  ADD CONSTRAINT `fk_carts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`cart_id`),
  ADD CONSTRAINT `fk_cart_items_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`);

--
-- Các ràng buộc cho bảng `conversations`
--
ALTER TABLE `conversations`
  ADD CONSTRAINT `fk_conv_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_conv_sales` FOREIGN KEY (`sales_id`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_conv_technician` FOREIGN KEY (`technician_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `courses`
--
ALTER TABLE `courses`
  ADD CONSTRAINT `fk_courses_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`);

--
-- Các ràng buộc cho bảng `enrollments`
--
ALTER TABLE `enrollments`
  ADD CONSTRAINT `fk_enrollments_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`),
  ADD CONSTRAINT `fk_enrollments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`),
  ADD CONSTRAINT `fk_enrollments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `hd_wallets`
--
ALTER TABLE `hd_wallets`
  ADD CONSTRAINT `fk_hd_wallets_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`);

--
-- Các ràng buộc cho bảng `messages`
--
ALTER TABLE `messages`
  ADD CONSTRAINT `fk_messages_conv` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`conversation_id`),
  ADD CONSTRAINT `fk_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `onchain_transactions`
--
ALTER TABLE `onchain_transactions`
  ADD CONSTRAINT `fk_onchain_tx_wallet` FOREIGN KEY (`wallet_id`) REFERENCES `hd_wallets` (`wallet_id`);

--
-- Các ràng buộc cho bảng `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_method` FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods` (`payment_method_id`),
  ADD CONSTRAINT `fk_orders_promo` FOREIGN KEY (`promo_code_id`) REFERENCES `promo_codes` (`promo_code_id`),
  ADD CONSTRAINT `fk_orders_regenerated` FOREIGN KEY (`regenerated_from_order_id`) REFERENCES `orders` (`order_id`),
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_order_items_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`),
  ADD CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`);

--
-- Các ràng buộc cho bảng `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD CONSTRAINT `fk_reset_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `payment_methods`
--
ALTER TABLE `payment_methods`
  ADD CONSTRAINT `fk_payment_methods_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `refund_requests`
--
ALTER TABLE `refund_requests`
  ADD CONSTRAINT `fk_refund_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`),
  ADD CONSTRAINT `fk_refund_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_refund_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `sweep_logs`
--
ALTER TABLE `sweep_logs`
  ADD CONSTRAINT `fk_sweep_logs_user` FOREIGN KEY (`triggered_by`) REFERENCES `users` (`user_id`),
  ADD CONSTRAINT `fk_sweep_logs_wallet` FOREIGN KEY (`wallet_id`) REFERENCES `hd_wallets` (`wallet_id`);

--
-- Các ràng buộc cho bảng `treasury_audit_logs`
--
ALTER TABLE `treasury_audit_logs`
  ADD CONSTRAINT `fk_treasury_audit_config` FOREIGN KEY (`config_id`) REFERENCES `treasury_configs` (`config_id`),
  ADD CONSTRAINT `fk_treasury_audit_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`user_id`);

--
-- Các ràng buộc cho bảng `treasury_configs`
--
ALTER TABLE `treasury_configs`
  ADD CONSTRAINT `fk_treasury_configs_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
