/**
 * Migration Script: Neo4j (Aura DB) / PostgreSQL -> MongoDB Atlas (M0 Free Cluster)
 * 
 * Features:
 * - Connects to Neo4j Aura via neo4j-driver if NEO4J_URI is provided
 * - Fallback to PostgreSQL or static seed data if Neo4j is not configured
 * - Connects to MongoDB Atlas via Mongoose
 * - Idempotent upsert via bulkWrite (update with upsert: true) so re-running never creates duplicates
 * - Processes in batches of 100 for high efficiency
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

async function fetchFromNeo4j() {
  console.log(`🌐 Connecting to Neo4j Aura DB at ${NEO4J_URI}...`);
  const driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD));
  const session = driver.session();
  try {
    // 1-Hop traversal query: Match PortfolioItems and their Category relationships
    const cypherQuery = `
      MATCH (p:PortfolioItem)
      OPTIONAL MATCH (c:Category)-[:CONTAINS]->(p)
      RETURN 
        p.id AS id,
        coalesce(c.name, p.category, 'socialMediaItems') AS category,
        p.title AS title,
        p.image AS image,
        coalesce(p.author, 'Aryan Sonkar') AS author,
        coalesce(p.sort_order, 0) AS sort_order
    `;
    console.log('🔍 Executing Cypher query on Neo4j...');
    const result = await session.run(cypherQuery);
    const records = result.records.map(record => ({
      id: record.get('id') ? Number(record.get('id')) : null,
      category: record.get('category'),
      title: record.get('title'),
      image: record.get('image'),
      author: record.get('author'),
      sort_order: Number(record.get('sort_order') || 0)
    }));
    console.log(`✅ Retrieved ${records.length} records from Neo4j Aura DB.`);
    return records;
  } finally {
    await session.close();
    await driver.close();
  }
}

async function fetchFromPostgres() {
  console.log('🐘 Connecting to PostgreSQL source database...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
  });
  try {
    const result = await pool.query('SELECT id, category, title, image, author, sort_order FROM portfolio_items ORDER BY id ASC');
    console.log(`✅ Retrieved ${result.rows.length} records from PostgreSQL.`);
    return result.rows;
  } finally {
    await pool.end();
  }
}

async function fetchDefaultFallback() {
  console.log('📦 Reading from default seed dataset...');
  const { defaultSeedData } = require('./db');
  return defaultSeedData;
}

async function migrate() {
  console.log('====================================================');
  console.log('🚀 Starting Idempotent Migration to MongoDB Atlas');
  console.log('====================================================\n');

  if (!MONGODB_URI) {
    console.error('❌ Error: MONGODB_URI is not set in environment variables!');
    console.error('Please set MONGODB_URI in backend/.env before running migration.');
    process.exit(1);
  }

  // 1. Fetch Source Data
  let sourceRecords = [];
  let sourceName = '';

  if (NEO4J_URI && NEO4J_PASSWORD) {
    try {
      sourceRecords = await fetchFromNeo4j();
      sourceName = 'Neo4j Aura DB';
    } catch (err) {
      console.warn(`⚠️ Neo4j connection failed (${err.message}). Trying fallback source...`);
    }
  }

  if (sourceRecords.length === 0 && process.env.DATABASE_URL) {
    try {
      sourceRecords = await fetchFromPostgres();
      sourceName = 'PostgreSQL';
    } catch (err) {
      console.warn(`⚠️ PostgreSQL connection failed (${err.message}). Trying fallback source...`);
    }
  }

  if (sourceRecords.length === 0) {
    sourceRecords = await fetchDefaultFallback();
    sourceName = 'Default Seed Dataset';
  }

  console.log(`\n📊 Source (${sourceName}) records to migrate: ${sourceRecords.length}`);

  // 2. Connect to MongoDB Atlas
  console.log('🍃 Connecting to MongoDB Atlas...');
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 10000
  });
  console.log('✅ Connected to MongoDB Atlas.');

  // 3. Batch Upsert (Idempotent)
  const BATCH_SIZE = 100;
  let upsertedCount = 0;
  let modifiedCount = 0;
  let matchedCount = 0;

  for (let i = 0; i < sourceRecords.length; i += BATCH_SIZE) {
    const batch = sourceRecords.slice(i, i + BATCH_SIZE);
    const bulkOps = batch.map((item, index) => ({
      updateOne: {
        filter: { category: item.category, title: item.title },
        update: {
          $set: {
            id: item.id || (i + index + 1),
            category: item.category,
            title: item.title,
            image: item.image,
            author: item.author || 'Aryan Sonkar',
            sort_order: item.sort_order || (i + index + 1)
          }
        },
        upsert: true
      }
    }));

    const result = await PortfolioItem.bulkWrite(bulkOps);
    upsertedCount += result.upsertedCount;
    modifiedCount += result.modifiedCount;
    matchedCount += result.matchedCount;
  }

  console.log('\n====================================================');
  console.log('🎉 Migration Completed Successfully!');
  console.log(`- Total Source Items: ${sourceRecords.length}`);
  console.log(`- New Documents Upserted: ${upsertedCount}`);
  console.log(`- Existing Documents Updated: ${modifiedCount}`);
  console.log(`- Unchanged (Already Up-to-date): ${matchedCount - modifiedCount}`);
  console.log('====================================================\n');

  await mongoose.disconnect();
}

migrate().catch(err => {
  console.error('❌ Migration failed with error:', err);
  process.exit(1);
});
