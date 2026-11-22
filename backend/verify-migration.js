/**
 * Verification Script: Compare Source Database vs MongoDB Atlas
 * 
 * Verifies:
 * - Total items/documents
 * - Category-wise breakdown
 * - Highlights matches (✅) and mismatches (❌)
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

const mongoose = require('mongoose');
const neo4j = require('neo4j-driver');
const { Pool } = require('pg');
const PortfolioItem = require('./models/PortfolioItem');

const MONGODB_URI = process.env.MONGODB_URI;
const NEO4J_URI = process.env.NEO4J_URI;
const NEO4J_USERNAME = process.env.NEO4J_USERNAME || 'neo4j';
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD;

async function getSourceCounts() {
  const counts = {};

  if (NEO4J_URI && NEO4J_PASSWORD) {
    try {
      console.log('🔍 Checking Neo4j Aura node and relationship counts...');
      const driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD));
      const session = driver.session();
      try {
        const res = await session.run(`
          MATCH (p:PortfolioItem)
          OPTIONAL MATCH (c:Category)-[:CONTAINS]->(p)
          RETURN coalesce(c.name, p.category, 'unknown') AS cat, count(p) AS count
        `);
        res.records.forEach(r => {
          counts[r.get('cat')] = Number(r.get('count'));
        });
        return { source: 'Neo4j Aura DB', counts };
      } finally {
        await session.close();
        await driver.close();
      }
    } catch (err) {
      console.warn(`⚠️ Neo4j check skipped (${err.message}). Falling back to PostgreSQL...`);
    }
  }

  if (process.env.DATABASE_URL) {
    try {
      console.log('🐘 Checking PostgreSQL table row counts...');
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
      });
      const res = await pool.query('SELECT category, count(*) AS count FROM portfolio_items GROUP BY category');
      res.rows.forEach(r => {
        counts[r.category] = Number(r.count);
      });
      await pool.end();
      return { source: 'PostgreSQL', counts };
    } catch (err) {
      console.warn(`⚠️ PostgreSQL check failed (${err.message}). Using default seed data counts...`);
    }
  }

  const { defaultSeedData } = require('./db');
  defaultSeedData.forEach(item => {
    counts[item.category] = (counts[item.category] || 0) + 1;
  });
  return { source: 'Default Seed Dataset', counts };
}

async function verify() {
  console.log('====================================================');
  console.log('🧪 Starting Migration Verification: Source vs MongoDB Atlas');
  console.log('====================================================\n');

  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI not configured in backend/.env');
    process.exit(1);
  }

  // 1. Get Source Counts
  const { source, counts: sourceCounts } = await getSourceCounts();

  // 2. Connect to MongoDB and get Target Counts
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const mongoAgg = await PortfolioItem.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } }
  ]);

  const mongoCounts = {};
  mongoAgg.forEach(r => {
    mongoCounts[r._id] = r.count;
  });

  // 3. Build Comparison
  const allCategories = Array.from(new Set([
    ...Object.keys(sourceCounts),
    ...Object.keys(mongoCounts),
    'socialMediaItems',
    'thumbnailItems',
    'posterItems',
    'printMediaItems',
    'aiDesignItems'
  ]));

  console.log(`\nSource: [${source}] | Target: [MongoDB Atlas: portfolio_items]\n`);
  console.log('----------------------------------------------------------------------------------');
  console.log('| Category               | Source Count     | MongoDB Count    | Verification    |');
  console.log('----------------------------------------------------------------------------------');

  let hasMismatch = false;
  let totalSource = 0;
  let totalMongo = 0;

  allCategories.forEach(cat => {
    const sCount = sourceCounts[cat] || 0;
    const mCount = mongoCounts[cat] || 0;
    totalSource += sCount;
    totalMongo += mCount;

    const match = sCount === mCount;
    if (!match) hasMismatch = true;
    const status = match ? 'MATCH  ✅' : 'MISMATCH ❌';

    const catPadded = cat.padEnd(22, ' ');
    const sPadded = String(sCount).padEnd(16, ' ');
    const mPadded = String(mCount).padEnd(16, ' ');

    console.log(`| ${catPadded} | ${sPadded} | ${mPadded} | ${status}      |`);
  });

  console.log('----------------------------------------------------------------------------------');
  const totalStatus = (totalSource === totalMongo && !hasMismatch) ? 'ALL MATCH ✅' : 'MISMATCH ❌';
  console.log(`| TOTAL                  | ${String(totalSource).padEnd(16, ' ')} | ${String(totalMongo).padEnd(16, ' ')} | ${totalStatus}   |`);
  console.log('----------------------------------------------------------------------------------\n');

  await mongoose.disconnect();

  if (hasMismatch) {
    console.error('❌ Verification Failed: Some counts do not match between Source and MongoDB Atlas.');
    process.exit(1);
  } else {
    console.log('🎉 Verification Succeeded: All categories and record counts match perfectly!');
    process.exit(0);
  }
}

verify().catch(err => {
  console.error('❌ Verification script encountered an error:', err.message);
  process.exit(1);
});
