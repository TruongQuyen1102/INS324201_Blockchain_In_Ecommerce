/**
 * ============================================================================
 * DATABASE CONNECTION POOL (MySQL XAMPP - g6_stablecoin)
 * ============================================================================
 * Dùng mysql2/promise để hỗ trợ async/await và Transaction (FOR UPDATE)
 * khi sinh derivation_index ví HD tránh trùng lặp.
 */
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "g6_stablecoin",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: "+07:00",
});

module.exports = pool;
