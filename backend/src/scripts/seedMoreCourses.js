require('dotenv').config();
const { pool } = require('../config/db');

// 10 Published courses per active category (9 categories x 10 = 90 courses)
const catalogByCategory = [
  {
    category_id: 1, // Blockchain & Web3
    prefix: 100,
    instructors: ['Dr. Vitalik N.', 'Truong Quyen', 'Le Hoang Hai'],
    courses: [
      ['DeFi Protocols & Uniswap V3 Deep Dive', 'Master AMMs, concentrated liquidity, flash loans, and yield strategies on EVM chains.', ['AMM Math', 'Uniswap V3', 'Flash Loans', 'Oracles'], 'Advanced', 85, 4.91],
      ['Ethers.js v6 & Web3 Frontend Integration', 'Connect MetaMask, sign EIP-712 messages, listen to contract events, and handle gas UX.', ['Providers', 'MetaMask UX', 'Event Listeners', 'EIP-712'], 'Intermediate', 42, 4.84],
      ['Foundry & Forge Smart Contract Testing', 'Write blazing-fast fuzz tests, invariant tests, and deployment scripts in Solidity.', ['Forge CLI', 'Fuzzing', 'Invariants', 'Gas Snapshots'], 'Advanced', 74, 4.89],
      ['NFT Standards: ERC-721 & ERC-1155', 'Build gas-optimized NFT minting platforms, royalties, and IPFS metadata pipelines.', ['ERC-721A', 'ERC-1155', 'IPFS', 'Royalties'], 'Beginner', 38, 4.72],
      ['Layer 2 Scaling: Arbitrum, Optimism & Base', 'Deploy cross-chain dApps and understand optimistic vs ZK rollups and bridges.', ['Rollups', 'Bridges', 'L2 Gas', 'Cross-Chain'], 'Intermediate', 64, 4.80],
      ['Account Abstraction (ERC-4337) in Practice', 'Build gasless smart wallets, paymasters, session keys, and social recovery.', ['UserOps', 'Bundlers', 'Paymasters', 'Smart Wallets'], 'Advanced', 82, 4.93],
      ['DAO Governance & On-Chain Voting Systems', 'Design Governor contracts, timelocks, snapshot voting, and treasury proposals.', ['ERC20Votes', 'Governor', 'Timelock', 'Snapshot'], 'Intermediate', 56, 4.75],
      ['The Graph & Blockchain Data Indexing', 'Index smart contract events into fast GraphQL APIs for production dApps.', ['Subgraphs', 'GraphQL', 'Mappings', 'Event Sync'], 'Intermediate', 49, 4.78],
      ['Zero-Knowledge Proofs with Circom & SnarkJS', 'Build privacy-preserving proofs and verify ZK-SNARKs directly inside Solidity.', ['Circuits', 'Circom', 'SnarkJS', 'On-Chain Verifier'], 'Advanced', 95, 4.94],
      ['Blockchain Fundamentals for E-Commerce', 'Understand wallets, transactions, gas fees, and stablecoin checkout flows from scratch.', ['Wallets', 'Gas Fees', 'Stablecoins', 'Checkout Flow'], 'Beginner', 29, 4.68],
    ],
  },
  {
    category_id: 2, // Full-Stack Web Dev
    prefix: 200,
    instructors: ['Nguyen Van Nam', 'Nguyen Mai Anh', 'Tran Minh Duc'],
    courses: [
      ['Node.js & Express Microservices Architecture', 'Build scalable REST APIs with MySQL, Redis caching, JWT auth, and background workers.', ['Express', 'MySQL Pool', 'JWT & RBAC', 'Workers'], 'Intermediate', 48, 4.78],
      ['React 19, Vite & Tailwind CSS v4 Bootcamp', 'Craft fast, responsive modern web applications with hooks and design tokens.', ['React 19', 'Tailwind v4', 'Routing', 'Performance'], 'Beginner', 35, 4.82],
      ['TypeScript Deep Dive for Full-Stack Devs', 'Master generics, utility types, type guards, and end-to-end type safety.', ['Generics', 'Narrowing', 'Zod', 'Strict Mode'], 'Intermediate', 44, 4.86],
      ['PostgreSQL & MySQL Performance Tuning', 'Optimize slow queries, design composite indexes, and handle high-concurrency locks.', ['EXPLAIN', 'Indexing', 'Transactions', 'Locking'], 'Advanced', 68, 4.90],
      ['GraphQL APIs with Apollo Server & Client', 'Design schemas, resolvers, DataLoader batching, and real-time subscriptions.', ['Schemas', 'Resolvers', 'DataLoader', 'Subscriptions'], 'Intermediate', 52, 4.74],
      ['Authentication & OAuth2 Security Patterns', 'Implement sessions, refresh tokens, Google/GitHub OAuth2, and CSRF protection.', ['JWT', 'OAuth2', 'Cookies', 'RBAC'], 'Intermediate', 46, 4.81],
      ['WebSockets & Real-Time Chat Applications', 'Build live notifications, presence indicators, and scalable chat rooms with Socket.IO.', ['WebSockets', 'Socket.IO', 'Rooms', 'Scaling'], 'Intermediate', 41, 4.77],
      ['Testing Web Apps with Vitest & Playwright', 'Write unit, integration, and end-to-end browser tests for confident releases.', ['Vitest', 'Testing Library', 'Playwright', 'CI'], 'Beginner', 36, 4.71],
      ['REST API Design & OpenAPI Documentation', 'Design clean, versioned APIs with validation, rate limiting, and Swagger docs.', ['REST', 'OpenAPI', 'Rate Limiting', 'Error Handling'], 'Beginner', 31, 4.69],
      ['Full-Stack E-Commerce Capstone Project', 'Build a complete storefront with cart, promo codes, orders, and admin dashboard.', ['Catalog', 'Cart', 'Checkout', 'Admin Portal'], 'Advanced', 72, 4.88],
    ],
  },
  {
    category_id: 3, // Data Science & AI
    prefix: 300,
    instructors: ['Dr. Lan Pham', 'Doan Tuan Kiet', 'Nguyen Van Nam'],
    courses: [
      ['Generative AI & LLM App Engineering', 'Build RAG pipelines, prompt evaluation suites, and AI agents using Python.', ['Prompting', 'RAG', 'Tool Calling', 'Eval'], 'Intermediate', 68, 4.93],
      ['Python for Data Analysis & Visualization', 'Clean real-world datasets and build dashboards with Pandas, NumPy, and Plotly.', ['NumPy', 'Pandas', 'EDA', 'Plotly'], 'Beginner', 32, 4.72],
      ['Deep Learning with PyTorch from Scratch', 'Train CNNs, RNNs, and Transformers with GPU acceleration and experiment tracking.', ['Tensors', 'Autograd', 'CNNs', 'Transformers'], 'Advanced', 79, 4.90],
      ['Natural Language Processing & Embeddings', 'Build semantic search, sentiment analysis, and text classification systems.', ['Tokenization', 'Embeddings', 'BERT', 'Vector Search'], 'Intermediate', 58, 4.83],
      ['Computer Vision with OpenCV & YOLO', 'Detect objects, track movement, and deploy vision models at the edge.', ['OpenCV', 'YOLOv8', 'Segmentation', 'ONNX'], 'Intermediate', 61, 4.79],
      ['Recommendation Systems for E-Commerce', 'Build collaborative filtering, matrix factorization, and hybrid product recommenders.', ['Collaborative', 'Content-Based', 'Ranking', 'A/B Test'], 'Advanced', 75, 4.87],
      ['Time Series Forecasting & Demand Planning', 'Forecast sales and inventory using ARIMA, Prophet, and gradient boosting.', ['Stationarity', 'ARIMA', 'Prophet', 'LightGBM'], 'Intermediate', 54, 4.76],
      ['Statistics & Probability for Data Scientists', 'Master hypothesis testing, Bayesian inference, and experimental design.', ['Distributions', 'A/B Testing', 'Bayesian', 'Regression'], 'Beginner', 34, 4.70],
      ['MLOps: Deploying & Monitoring ML Models', 'Automate training pipelines, model registries, and drift detection in production.', ['MLflow', 'FastAPI', 'Docker', 'Drift Monitoring'], 'Advanced', 82, 4.88],
      ['Fraud Detection with Anomaly Detection ML', 'Detect suspicious payments and account takeovers in real-time transactions.', ['Imbalanced Data', 'Isolation Forest', 'SHAP', 'Scoring'], 'Advanced', 71, 4.85],
    ],
  },
  {
    category_id: 4, // Cloud & DevOps
    prefix: 400,
    instructors: ['Tran Minh Duc', 'Le Hoang Hai', 'Doan Tuan Kiet'],
    courses: [
      ['AWS Cloud Practitioner to Solutions Architect', 'Design resilient cloud architectures with EC2, RDS, S3, VPC, and IAM.', ['IAM & VPC', 'EC2', 'RDS & S3', 'CloudFront'], 'Intermediate', 62, 4.81],
      ['CI/CD Pipelines with GitHub Actions', 'Automate builds, tests, Docker image publishing, and zero-downtime deployments.', ['Workflows', 'Secrets', 'Docker Build', 'Deploy'], 'Beginner', 36, 4.75],
      ['Terraform & Infrastructure as Code', 'Provision reproducible multi-environment cloud infrastructure declaratively.', ['HCL', 'State', 'Modules', 'Workspaces'], 'Intermediate', 58, 4.84],
      ['Linux Administration & Shell Scripting', 'Master systemd, networking, permissions, cron jobs, and Bash automation.', ['Permissions', 'Networking', 'Systemd', 'Bash'], 'Beginner', 33, 4.73],
      ['Observability with Prometheus & Grafana', 'Monitor latency, error rates, logs, and custom business metrics with alerts.', ['Prometheus', 'Grafana', 'Loki', 'Alertmanager'], 'Intermediate', 55, 4.82],
      ['Nginx Reverse Proxy & Load Balancing', 'Configure SSL/TLS, caching, rate limiting, and high-availability upstreams.', ['Reverse Proxy', 'TLS/HTTPS', 'Load Balancing', 'Caching'], 'Intermediate', 44, 4.78],
      ['Google Cloud Platform (GCP) Essentials', 'Deploy containerized apps on Cloud Run, GKE, Cloud SQL, and Pub/Sub.', ['Cloud Run', 'GKE', 'Cloud SQL', 'Pub/Sub'], 'Beginner', 49, 4.74],
      ['Site Reliability Engineering (SRE) Basics', 'Define SLIs, SLOs, error budgets, incident response, and postmortems.', ['SLI/SLO', 'Error Budgets', 'On-Call', 'Chaos Testing'], 'Advanced', 69, 4.86],
      ['Serverless Architectures with AWS Lambda', 'Build event-driven APIs using Lambda, API Gateway, DynamoDB, and SQS.', ['Lambda', 'API Gateway', 'DynamoDB', 'SQS'], 'Intermediate', 53, 4.79],
      ['Container Security & DevSecOps', 'Scan images, harden Kubernetes clusters, and manage secrets securely.', ['Trivy', 'RBAC', 'NetworkPolicy', 'Vault'], 'Advanced', 76, 4.89],
    ],
  },
  {
    category_id: 5, // Cybersecurity
    prefix: 500,
    instructors: ['Le Hoang Hai', 'Truong Quyen', 'Tran Minh Duc'],
    courses: [
      ['Practical Web Application Penetration Testing', 'Discover and remediate OWASP Top 10 vulnerabilities including SQLi, XSS, and IDOR.', ['OWASP Top 10', 'Burp Suite', 'Auth Bypass', 'Hardening'], 'Intermediate', 58, 4.89],
      ['Network Security & Packet Analysis', 'Analyze traffic with Wireshark, configure firewalls, and detect intrusions.', ['TCP/IP', 'Wireshark', 'Firewalls', 'IDS/IPS'], 'Beginner', 42, 4.76],
      ['Cryptography Fundamentals for Developers', 'Understand hashing, AES, RSA, ECDSA, digital signatures, and key management.', ['SHA-256', 'AES-GCM', 'ECDSA', 'PKI'], 'Intermediate', 54, 4.85],
      ['API Security & Zero-Trust Architecture', 'Protect REST and GraphQL APIs against broken auth, injection, and abuse.', ['OWASP API', 'Rate Limit', 'mTLS', 'Zero Trust'], 'Intermediate', 56, 4.82],
      ['Ethical Hacking with Kali Linux', 'Perform reconnaissance, vulnerability scanning, and ethical exploitation in labs.', ['Recon', 'Nmap', 'Metasploit', 'Reporting'], 'Beginner', 45, 4.78],
      ['Cloud Security Posture Management', 'Audit AWS/GCP IAM policies, S3 buckets, and detect cloud misconfigurations.', ['IAM Audit', 'CloudTrail', 'GuardDuty', 'Compliance'], 'Advanced', 72, 4.84],
      ['Incident Response & Digital Forensics', 'Investigate breaches, preserve evidence, and contain active threats.', ['Triage', 'Log Forensics', 'Containment', 'Playbooks'], 'Advanced', 78, 4.87],
      ['Secure Coding in JavaScript & Node.js', 'Prevent prototype pollution, SSRF, command injection, and dependency attacks.', ['Sanitization', 'SSRF', 'CSP', 'Supply Chain'], 'Intermediate', 49, 4.80],
      ['Crypto Wallet & Key Custody Security', 'Protect seed phrases, hardware signers, HSMs, and multi-sig treasury workflows.', ['BIP39 Security', 'Multi-Sig', 'HSM', 'Phishing Defense'], 'Advanced', 84, 4.92],
      ['SOC Analyst & SIEM Log Monitoring', 'Detect threats using SIEM correlation rules, threat intelligence, and alerts.', ['SIEM', 'Detection Rules', 'MITRE ATT&CK', 'Triage'], 'Beginner', 47, 4.74],
    ],
  },
  {
    category_id: 6, // UI/UX Product Design
    prefix: 600,
    instructors: ['Nguyen Mai Anh', 'Pham Tuan Anh', 'Nguyen Van Nam'],
    courses: [
      ['UX Research & Conversion Optimization', 'Design high-converting checkout flows, trust signals, and accessible product pages.', ['Interviews', 'Checkout UX', 'A/B Testing', 'A11y'], 'Beginner', 34, 4.68],
      ['Interactive Prototyping & Micro-Interactions', 'Bring interfaces to life with Figma Smart Animate, variables, and motion curves.', ['Smart Animate', 'Variables', 'Transitions', 'Usability'], 'Intermediate', 42, 4.80],
      ['Web3 & Fintech Dashboard Design', 'Design clear wallet states, transaction progress, and financial tables.', ['Wallet UX', 'Data Tables', 'Trust Signals', 'Error States'], 'Intermediate', 48, 4.86],
      ['Typography, Color & Visual Hierarchy', 'Master grid systems, contrast ratios, and cohesive brand palettes.', ['Grids', 'Type Scale', 'Color Theory', 'WCAG'], 'Beginner', 28, 4.72],
      ['Mobile App UI Design for iOS & Android', 'Apply Human Interface Guidelines and Material 3 to native mobile products.', ['iOS HIG', 'Material 3', 'Navigation', 'Touch Targets'], 'Beginner', 36, 4.75],
      ['Accessibility (WCAG 2.2) for Product Designers', 'Build inclusive products supporting keyboard navigation and screen readers.', ['Contrast', 'Focus States', 'ARIA', 'Auditing'], 'Intermediate', 39, 4.79],
      ['Design Handoff: Bridging Figma & Developers', 'Structure Dev Mode specs, design tokens, and component documentation.', ['Dev Mode', 'Tokens', 'Tailwind Map', 'QA Review'], 'Intermediate', 41, 4.77],
      ['Information Architecture & User Flows', 'Organize complex SaaS navigation, sitemaps, and onboarding journeys.', ['Card Sorting', 'Sitemaps', 'User Flows', 'Onboarding'], 'Beginner', 32, 4.70],
      ['Usability Testing & Product Analytics', 'Run moderated tests, analyze funnels, and turn insights into design iterations.', ['Test Scripts', 'Heatmaps', 'Funnels', 'Synthesis'], 'Intermediate', 45, 4.81],
      ['Portfolio & Case Study Storytelling', 'Present product design decisions, metrics, and impact for senior roles.', ['Problem Framing', 'Process', 'Metrics', 'Presentation'], 'Beginner', 29, 4.73],
    ],
  },
  {
    category_id: 7, // Mobile App Development
    prefix: 700,
    instructors: ['Pham Tuan Anh', 'Nguyen Van Nam', 'Nguyen Mai Anh'],
    courses: [
      ['React Native & Mobile Crypto Wallet UX', 'Build iOS and Android apps with biometric auth, QR scanners, and push notifications.', ['Expo Router', 'Biometrics', 'QR Payment', 'Release'], 'Intermediate', 52, 4.76],
      ['SwiftUI & iOS App Development Bootcamp', 'Build modern native iOS apps with SwiftUI, Combine, and CoreData.', ['SwiftUI', 'State', 'Networking', 'CoreData'], 'Beginner', 49, 4.82],
      ['Kotlin & Jetpack Compose for Android', 'Create declarative Android UIs with MVVM, Coroutines, and Room DB.', ['Compose', 'MVVM', 'Coroutines', 'Room'], 'Intermediate', 54, 4.84],
      ['Flutter State Management: Riverpod & Bloc', 'Architect maintainable large-scale Flutter apps with clean architecture.', ['Riverpod', 'Bloc', 'Clean Arch', 'Testing'], 'Advanced', 64, 4.88],
      ['Mobile Offline-First & Local Sync', 'Build resilient mobile apps that work offline and sync reliably when reconnected.', ['SQLite', 'Sync Queue', 'Conflict Res', 'Caching'], 'Advanced', 68, 4.85],
      ['Firebase & Supabase for Mobile Backends', 'Add auth, real-time databases, file storage, and push notifications fast.', ['Auth', 'Realtime DB', 'Storage', 'FCM Push'], 'Beginner', 37, 4.73],
      ['Mobile Performance & Battery Optimization', 'Profile jank, memory leaks, bundle size, and network usage on real devices.', ['Profiling', 'Memory Leaks', 'Lazy Load', '60fps UI'], 'Advanced', 61, 4.81],
      ['QR Code & NFC Mobile Payment Flows', 'Implement fast camera scanning, deep links, and VietQR/crypto payment links.', ['Camera API', 'Deep Links', 'VietQR', 'WalletConnect'], 'Intermediate', 46, 4.79],
      ['Automated Mobile Testing with Maestro & Detox', 'Run reliable UI automation tests on iOS simulators and Android emulators.', ['Unit Tests', 'Maestro', 'Detox', 'CI Builds'], 'Intermediate', 48, 4.75],
      ['App Store & Google Play Publishing Guide', 'Prepare signing keys, store listings, privacy policies, and OTA updates.', ['Code Signing', 'Review Guide', 'Fastlane', 'OTA Updates'], 'Beginner', 31, 4.71],
    ],
  },
  {
    category_id: 8, // FinTech & Payments
    prefix: 800,
    instructors: ['Dr. Hoang Minh', 'Truong Quyen', 'Dr. Vitalik N.'],
    courses: [
      ['Cross-Border Treasury & Stablecoin Settlement', 'Architect corporate treasury workflows, reconciliation ledgers, and multi-sig controls.', ['Treasury Ops', 'USDC Rails', 'Reconciliation', 'Compliance'], 'Advanced', 75, 4.90],
      ['Payment Gateway Architecture from Scratch', 'Design idempotent checkout APIs, webhooks, retries, and double-entry ledgers.', ['Idempotency', 'Webhooks', 'Ledgers', 'Settlement'], 'Advanced', 78, 4.92],
      ['Stripe, PayPal & VietQR Integration Mastery', 'Integrate fiat payment rails cleanly alongside crypto options in e-commerce.', ['Stripe API', 'VietQR', 'Webhooks', 'Refunds'], 'Intermediate', 49, 4.83],
      ['Double-Entry Accounting for Engineers', 'Model immutable financial ledgers, balances, holds, and audit trails in SQL.', ['Debits/Credits', 'Ledger Schema', 'Reconciliation', 'Audits'], 'Intermediate', 56, 4.87],
      ['KYC, AML & Crypto Travel Rule Compliance', 'Understand identity verification, sanctions screening, and on-chain analytics.', ['KYC/KYB', 'AML Screening', 'Travel Rule', 'Risk Scoring'], 'Intermediate', 62, 4.80],
      ['Stablecoin Economics: USDC, USDT & DAI', 'Analyze fiat-backed vs crypto-collateralized stablecoins, pegs, and reserves.', ['Fiat-Backed', 'Depeg Risks', 'Reserves', 'MiCA'], 'Beginner', 38, 4.78],
      ['Chargebacks, Disputes & Refund Automation', 'Build fair refund workflows, evidence collection, and fraud prevention.', ['Disputes', 'Refund Policy', 'Evidence', 'Automation'], 'Beginner', 35, 4.72],
      ['Open Banking & Real-Time Payment Rails', 'Explore SEPA Instant, FedNow, Napas 24/7, and ISO 20022 messaging.', ['Open Banking', 'ISO 20022', 'Napas', 'Instant Pay'], 'Intermediate', 58, 4.79],
      ['Tokenized Real-World Assets (RWA) in FinTech', 'Learn how bonds, invoices, and treasury bills are tokenized on-chain.', ['RWA', 'ERC-3643', 'Custody', 'Yield'], 'Advanced', 82, 4.88],
      ['FinTech Product Management & Unit Economics', 'Calculate take rates, interchange fees, CAC/LTV, and payment conversion.', ['Take Rate', 'Interchange', 'Conversion', 'Pricing'], 'Beginner', 41, 4.74],
    ],
  },
  {
    category_id: 9, // Data Engineering
    prefix: 900,
    instructors: ['Doan Tuan Kiet', 'Dr. Lan Pham', 'Tran Minh Duc'],
    courses: [
      ['Modern SQL & Data Warehousing with dbt', 'Model analytics-ready tables, write data quality tests, and automate ETL pipelines.', ['Window Funcs', 'Star Schema', 'dbt Models', 'Airflow'], 'Intermediate', 54, 4.79],
      ['Apache Airflow & Pipeline Orchestration', 'Schedule, monitor, and backfill complex batch data pipelines reliably.', ['DAGs', 'Operators', 'Sensors', 'Backfills'], 'Intermediate', 58, 4.83],
      ['Apache Spark & Distributed Data Processing', 'Process terabytes of data using PySpark DataFrames and Spark SQL.', ['PySpark', 'Partitioning', 'Shuffles', 'Optimization'], 'Advanced', 74, 4.88],
      ['Data Lakehouse with Delta Lake & Iceberg', 'Combine low-cost object storage with ACID transactions and time travel.', ['Parquet', 'Delta Lake', 'Iceberg', 'Compaction'], 'Advanced', 76, 4.86],
      ['Change Data Capture (CDC) with Debezium', 'Stream live MySQL/PostgreSQL changes into Kafka and analytics warehouses.', ['Binlog', 'Debezium', 'Kafka Connect', 'Sinks'], 'Advanced', 72, 4.85],
      ['BigQuery & Snowflake Cloud Warehouses', 'Design clustered, partitioned tables and control cloud query costs.', ['Partitioning', 'Clustering', 'Cost Control', 'BI Sync'], 'Intermediate', 52, 4.78],
      ['Blockchain ETL: Indexing On-Chain Data', 'Extract blocks, logs, and ERC-20 transfers into SQL for real-time analytics.', ['RPC Batching', 'Log Decoding', 'Reorgs', 'Analytics'], 'Advanced', 79, 4.91],
      ['Python ETL & Data Quality Engineering', 'Build testable ingestion scripts with Pydantic, Great Expectations, and logging.', ['Ingestion', 'Validation', 'Idempotency', 'Monitoring'], 'Beginner', 39, 4.74],
      ['ClickHouse for Real-Time Analytics', 'Power sub-second dashboards over billions of clickstream and order events.', ['MergeTree', 'Materialized', 'Ingestion', 'Dashboards'], 'Advanced', 69, 4.84],
      ['Data Modeling Fundamentals for Analytics', 'Master dimensional modeling, slowly changing dimensions, and fact tables.', ['Facts & Dims', 'SCD Type 2', 'Normalization', 'Grain'], 'Beginner', 36, 4.76],
    ],
  },
];

async function seed() {
  let inserted = 0;
  let skipped = 0;

  for (const group of catalogByCategory) {
    for (let i = 0; i < group.courses.length; i++) {
      const [title, description, syllabus, level, price, rating] = group.courses[i];
      const codeNum = group.prefix + i + 1;
      const course_code = `CRS-${codeNum}`;
      const instructor = group.instructors[i % group.instructors.length];
      const thumbnail_url = `https://cdn.g6.edu/c/${codeNum}.jpg`;

      const [existing] = await pool.query(
        'SELECT course_id FROM courses WHERE course_code = ? LIMIT 1',
        [course_code]
      );
      if (existing.length > 0) {
        skipped++;
        continue;
      }

      await pool.query(
        `INSERT INTO courses
          (category_id, course_code, title, description, syllabus, instructor_name, difficulty_level, price_usd, price_stablecoin, thumbnail_url, rating, visibility_status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Published', NOW())`,
        [
          group.category_id,
          course_code,
          title,
          description,
          JSON.stringify(syllabus),
          instructor,
          level,
          price,
          price,
          thumbnail_url,
          rating,
        ]
      );
      inserted++;
    }
  }

  console.log(`[Seed] Done! Inserted ${inserted} new courses, skipped ${skipped} existing.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err.message);
  process.exit(1);
});
