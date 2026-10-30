const { Pool } = require('pg');
require('dotenv').config();

// Determine whether SSL is needed (required for Render, Neon, Supabase, etc.)
const isLocal = process.env.DATABASE_URL && (process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1'));

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

// Initialize database schema and default table if not exists
const initDb = async () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS portfolio_items (
      id SERIAL PRIMARY KEY,
      category VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      image TEXT NOT NULL,
      author VARCHAR(100) DEFAULT 'Aryan Sonkar',
      sort_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(createTableQuery);
    console.log('✅ PostgreSQL: portfolio_items table verified/created.');
  } catch (err) {
    console.error('❌ Error initializing database table:', err.message);
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  initDb,
  pool
};

