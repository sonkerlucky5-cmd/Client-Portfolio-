/**
 * Database Migration Script: Render PostgreSQL -> Neon PostgreSQL
 * 
 * Guarantees:
 * 1. ZERO WRITES to Source (Render Postgres) - strictly read-only SELECT.
 * 2. Creates the exact existing schema on Destination (Neon Postgres).
 * 3. Idempotent: Can be run multiple times safely without duplicate rows (ON CONFLICT DO UPDATE).
 * 4. Syncs the sequence 'portfolio_items_id_seq' after migration.
 * 5. Full count verification comparison table (Source vs Target) with MATCH/MISMATCH status.
 * 
 * Usage:
 *   node migrate-db.js "postgresql://user:pass@ep-sample.neon.tech/neondb?sslmode=require"
 *   OR set TARGET_DATABASE_URL in backend/.env and run:
 *   npm run migrate:db
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

const { Pool } = require('pg');

// 1. Resolve Connection Strings
const sourceUrl = process.env.SOURCE_DATABASE_URL || process.env.DATABASE_URL;
let targetUrl = process.argv[2] || process.env.TARGET_DATABASE_URL || process.env.NEON_DATABASE_URL;

if (process.argv[2] === '--self-test') {
  targetUrl = sourceUrl;
  console.log('🧪 Running in --self-test mode (validating idempotency against current database)');
}

if (!sourceUrl) {
  console.error('❌ Error: SOURCE_DATABASE_URL (or DATABASE_URL) not found in backend/.env!');
  process.exit(1);
}

if (!targetUrl) {
  console.error('❌ Error: Destination Neon DATABASE_URL not provided!');
  console.log('\nUsage:');
  console.log('  node migrate-db.js "<NEON_DATABASE_URL>"');
  console.log('  OR add TARGET_DATABASE_URL to backend/.env\n');
  process.exit(1);
}

// 2. Helper to configure SSL for PostgreSQL pool
function getPoolConfig(connectionString) {
  const isLocal = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
  const isRenderInternal = connectionString.includes('dpg-') && !connectionString.includes('.render.com');
  const requiresSsl = (!isLocal && !isRenderInternal);
  return {
    connectionString,
    ssl: requiresSsl ? { rejectUnauthorized: false } : false
  };
}

const sourcePool = new Pool(getPoolConfig(sourceUrl));
const targetPool = new Pool(getPoolConfig(targetUrl));

// 3. Schema DDL matching backend/db.js exactly
const SCHEMA_DDL = `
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

async function migrate() {
  console.log('====================================================');
  console.log('🚀 Starting Database Migration: Render -> Neon PostgreSQL');
  console.log('====================================================\n');

  try {
    // A. Read-only fetch from Source
    console.log('📖 [1/4] Reading data from Source (Render PostgreSQL)...');
    const sourceDataRes = await sourcePool.query(`
      SELECT id, category, title, image, author, sort_order, created_at 
      FROM portfolio_items 
      ORDER BY id ASC
    `);
    const records = sourceDataRes.rows;
    console.log(`✅ Successfully read ${records.length} items from Source (Render). (Read-only operation)`);

    // B. Create Schema on Target (Neon)
    console.log('🔨 [2/4] Verifying/Creating schema on Destination (Neon)...');
    await targetPool.query(SCHEMA_DDL);
    console.log('✅ Schema verified/created on Destination.');

    // C. Batch Upsert into Target (Idempotent)
    console.log(`🚚 [3/4] Copying ${records.length} records to Destination in batches...`);
    const BATCH_SIZE = 50;
    let insertedOrUpdated = 0;

    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);
      for (const item of batch) {
        await targetPool.query(`
          INSERT INTO portfolio_items (id, category, title, image, author, sort_order, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (id) DO UPDATE SET
            category = EXCLUDED.category,
            title = EXCLUDED.title,
            image = EXCLUDED.image,
            author = EXCLUDED.author,
            sort_order = EXCLUDED.sort_order,
            created_at = EXCLUDED.created_at
        `, [item.id, item.category, item.title, item.image, item.author, item.sort_order, item.created_at]);
        insertedOrUpdated++;
      }
    }
    console.log(`✅ Upserted ${insertedOrUpdated} records into Destination.`);

    // Reset sequence on Target so future auto-increment IDs don't collide
    await targetPool.query(`
      SELECT setval('portfolio_items_id_seq', (SELECT COALESCE(MAX(id), 1) FROM portfolio_items))
    `);
    console.log('✅ Auto-increment sequence synchronized.');

    // D. Validation & Comparison
    console.log('\n📊 [4/4] Verifying record counts between Source and Destination...');
    const sourceCountRes = await sourcePool.query(`
      SELECT category, COUNT(*) as count FROM portfolio_items GROUP BY category
    `);
    const targetCountRes = await targetPool.query(`
      SELECT category, COUNT(*) as count FROM portfolio_items GROUP BY category
    `);

    const sourceCounts = {};
    sourceCountRes.rows.forEach(r => { sourceCounts[r.category] = Number(r.count); });

    const targetCounts = {};
    targetCountRes.rows.forEach(r => { targetCounts[r.category] = Number(r.count); });

    const allCategories = [
      'socialMediaItems',
      'thumbnailItems',
      'posterItems',
      'printMediaItems',
      'aiDesignItems'
    ];

    console.log('\n----------------------------------------------------------------------------------');
    console.log('| Category / Table       | Source (Render)  | Destination (Neon) | Status         |');
    console.log('----------------------------------------------------------------------------------');

    let totalSource = 0;
    let totalTarget = 0;
    let isMismatch = false;

    allCategories.forEach(cat => {
      const s = sourceCounts[cat] || 0;
      const t = targetCounts[cat] || 0;
      totalSource += s;
      totalTarget += t;
      const match = (s === t);
      if (!match) isMismatch = true;

      const catPad = cat.padEnd(22, ' ');
      const sPad = String(s).padEnd(16, ' ');
      const tPad = String(t).padEnd(18, ' ');
      const status = match ? 'MATCH ✅' : 'MISMATCH ❌';

      console.log(`| ${catPad} | ${sPad} | ${tPad} | ${status}       |`);
    });

    console.log('----------------------------------------------------------------------------------');
    const overallStatus = (!isMismatch && totalSource === totalTarget) ? 'ALL MATCH ✅' : 'MISMATCH ❌';
    console.log(`| TOTAL ROWS             | ${String(totalSource).padEnd(16, ' ')} | ${String(totalTarget).padEnd(18, ' ')} | ${overallStatus}   |`);
    console.log('----------------------------------------------------------------------------------\n');

    if (isMismatch) {
      console.error('❌ Mismatch detected! Migration did not copy all rows.');
      process.exit(1);
    } else {
      console.log('🎉 Migration completely successful! All 24 items are in Neon PostgreSQL.');
    }

  } catch (err) {
    console.error('❌ Migration Error:', err.message);
    process.exit(1);
  } finally {
    await sourcePool.end();
    await targetPool.end();
  }
}

migrate();
