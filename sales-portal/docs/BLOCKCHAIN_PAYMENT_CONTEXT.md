# Blockchain Payment Context

## 1. Project overview

Course E-commerce Platform with Stablecoin (ERC-20) payments, HD Wallet BIP44 and Auto-Sweeping.

This document provides technical context for implementing the Sales Portal frontend. It is not an approved API contract or a replacement for the Functional Requirements (FR) and leader feedback.

## 2. Blockchain configuration reference

| Environment variable | Example / placeholder | Purpose |
|---|---|---|
| MASTER_MNEMONIC | `<BACKEND_ONLY_SECRET>` | BIP39 recovery phrase used to derive the HD wallet hierarchy. |
| MASTER_XPUB | `<BACKEND_ONLY_EXTENDED_PUBLIC_KEY>` | Extended public key used to derive receiving addresses along compatible non-hardened paths. |
| GAS_STATION_ADDRESS | `<TEST_GAS_STATION_ADDRESS>` | Wallet providing test ETH for transaction fees. |
| GAS_STATION_PRIVATE_KEY | `<BACKEND_ONLY_SECRET>` | Signs gas funding transactions. |
| TREASURY_ADDRESS | `<TEST_TREASURY_ADDRESS>` | Central wallet receiving collected stablecoins. |
| Treasury private key (optional backup) | `<BACKEND_ONLY_SECRET>` | Controls the treasury wallet; not required by the Sales frontend. |

All values are intentionally placeholders. Obtain any necessary public test configuration from the backend team. Never request or embed private keys or recovery phrases in the frontend.

## 3. Conceptual payment workflow

1. Customer creates an order and selects Stablecoin payment.
2. Backend derives a receiving address for the order using the HD wallet configuration.
3. Customer transfers the supported ERC-20 test token to the assigned address.
4. Backend monitors the blockchain and validates payment against the order, including token, network, amount and required confirmations.
5. Backend updates the payment status according to approved business rules.
6. Gas Station supplies test ETH to the receiving wallet when needed for sweeping.
7. Backend signs and submits the token transfer from the receiving wallet to the Treasury wallet (Auto-Sweeping).
8. Backend tracks sweeping results independently of the customer payment status unless approved requirements specify otherwise.

This workflow is conceptual; confirm exact derivation paths, confirmation thresholds, token contracts and state transitions with the backend team.

## 4. Testing environments

- Hardhat Local: local Ethereum development network, using simulated assets.
- Sepolia Testnet: public Ethereum test network, using test ETH and supported test ERC-20 tokens.
- Never use Ethereum Mainnet, real ETH or real stablecoins for this project testing configuration.
- Network identifiers, RPC endpoints and token contracts must be confirmed with the backend team. Do not invent them.

## 5. Sales Portal frontend scope

Implement only functionality supported by the approved Sales FR, leader feedback and Stitch designs.

Potential order/payment display fields, subject to FR and API confirmation:

- Order ID, order amount, currency and payment method.
- Payment status: Pending Payment, Confirming, Paid, Expired, Payment Exception (confirm the final approved state model).
- Transaction hash, receiving address, confirmation count and network, only if required.
- Payment exception handling and expired order regeneration, only as permitted by approved Sales requirements.

Use mock data and a replaceable API service layer until backend endpoints are available. Treat backend responses as authoritative for payment status. Do not infer that a payment succeeded merely because a transaction hash exists.

## 6. Security and implementation constraints

- Do not implement wallet derivation, private-key management, transaction signing, gas funding, real payment processing or auto-sweeping in the Sales frontend.
- Never put mnemonic phrases or private keys in source code, frontend environment variables (including VITE_* and NEXT_PUBLIC_*), browser storage, logs, screenshots or Git commits.
- Keep backend secrets in secure backend-only configuration; use sanitized placeholders in .env.example and exclude real .env files from version control.
- Treat previously shared test keys as exposed and replace them before reuse. Never fund them with real assets.
- Do not create new business requirements or redesign approved Stitch screens without approval.
- Do not implement other roles or select a conflicting technology stack.

## 7. Instructions for Antigravity

Read this document together with the latest Sales Functional Requirements, leader feedback, DESIGN.md and Stitch export before implementation. Use this file only as technical context. If sources conflict, flag the conflict and ask for clarification. Do not assume this document grants Sales users blockchain administrative permissions. Identify missing API contracts and use clearly labelled mock data where necessary.
