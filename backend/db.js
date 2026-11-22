const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

const mongoose = require('mongoose');
const { Pool } = require('pg');
const PortfolioItem = require('./models/PortfolioItem');

const defaultSeedData = [
  { id: 1, category: 'socialMediaItems', title: 'Crypto Trading', image: '/images/social-media-post/crypto.png', author: 'Aryan Sonkar' },
  { id: 2, category: 'socialMediaItems', title: 'Mango King', image: '/images/social-media-post/mango.png', author: 'Aryan Sonkar' },
  { id: 3, category: 'socialMediaItems', title: 'Reveal Glow', image: '/images/social-media-post/dermatology.png', author: 'Aryan Sonkar' },
  { id: 4, category: 'socialMediaItems', title: 'Build Limits', image: '/images/social-media-post/gym.png', author: 'Aryan Sonkar' },
  { id: 5, category: 'socialMediaItems', title: 'Food Promo', image: '/images/social-media-post/food.png', author: 'Aryan Sonkar' },
  { id: 6, category: 'socialMediaItems', title: 'Maha Shivratri', image: '/images/social-media-post/shivratri.png', author: 'Aryan Sonkar' },
  { id: 7, category: 'thumbnailItems', title: "America's Hidden Army", image: '/images/thumbnails/hidden-army.png', author: 'Aryan Sonkar' },
  { id: 8, category: 'thumbnailItems', title: 'How to Apply Masking', image: '/images/thumbnails/masking.png', author: 'Aryan Sonkar' },
  { id: 9, category: 'thumbnailItems', title: 'Oldest Tribes', image: '/images/thumbnails/jungle.png', author: 'Aryan Sonkar' },
  { id: 10, category: 'thumbnailItems', title: 'Class 12 Physics', image: '/images/thumbnails/exam.png', author: 'Aryan Sonkar' },
  { id: 11, category: 'thumbnailItems', title: 'Podcast with Roy', image: '/images/thumbnails/podcast.png', author: 'Aryan Sonkar' },
  { id: 12, category: 'thumbnailItems', title: 'Journey with only $250', image: '/images/thumbnails/journey.png', author: 'Aryan Sonkar' },
  { id: 13, category: 'posterItems', title: 'Sikkim Tour', image: '/images/posters/sikkim.png', author: 'Aryan Sonkar' },
  { id: 14, category: 'posterItems', title: 'Puma Shoes', image: '/images/posters/puma.png', author: 'Aryan Sonkar' },
  { id: 15, category: 'posterItems', title: 'Safari Nights', image: '/images/posters/safari.png', author: 'Aryan Sonkar' },
  { id: 16, category: 'printMediaItems', title: 'Tom Cafe Brochure', image: '/images/print-media/cafe.png', author: 'Aryan Sonkar' },
  { id: 17, category: 'printMediaItems', title: 'The Mountaineer', image: '/images/print-media/mountaineer.png', author: 'Aryan Sonkar' },
  { id: 18, category: 'printMediaItems', title: 'Trikaal Book Cover', image: '/images/print-media/trikaal.png', author: 'Aryan Sonkar' },
  { id: 19, category: 'printMediaItems', title: 'Will Smith Magazine', image: '/images/print-media/magazine.png', author: 'Aryan Sonkar' },
  { id: 20, category: 'aiDesignItems', title: 'Freedom Perfume', image: '/images/ai-designs/ai1.png', author: 'Aryan Sonkar' },
  { id: 21, category: 'aiDesignItems', title: 'Kurkure Momos', image: '/images/ai-designs/ai2.png', author: 'Aryan Sonkar' },
  { id: 22, category: 'aiDesignItems', title: 'Sketch Art', image: '/images/ai-designs/ai3.png', author: 'Aryan Sonkar' },
  { id: 23, category: 'aiDesignItems', title: 'AI Concept 1', image: '/images/ai-designs/ai4.png', author: 'Aryan Sonkar' },
  { id: 24, category: 'aiDesignItems', title: 'AI Concept 2', image: '/images/ai-designs/ai5.png', author: 'Aryan Sonkar' }
];

let dbType = 'none';
let pool = null;

// Determine DB type: MongoDB Atlas (preferred if MONGODB_URI exists) or PostgreSQL
if (process.env.MONGODB_URI) {
  dbType = 'mongodb';
} else if (process.env.DATABASE_URL) {
  dbType = 'postgresql';
  const isLocal = process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1');
  const isRenderInternal = process.env.DATABASE_URL.includes('dpg-') && !process.env.DATABASE_URL.includes('.render.com');
  const requiresSsl = (!isLocal && !isRenderInternal);

  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: requiresSsl ? { rejectUnauthorized: false } : false
  });
}

const initDb = async () => {
  if (dbType === 'mongodb') {
    try {
      console.log('🍃 Connecting to MongoDB Atlas...');
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000
      });
      console.log('✅ MongoDB Atlas connected successfully.');

      const count = await PortfolioItem.countDocuments();
      if (count === 0) {
        console.log('🌱 MongoDB collection empty. Auto-seeding initial 24 portfolio items...');
        await PortfolioItem.insertMany(defaultSeedData);
        console.log('✅ Successfully auto-seeded portfolio items into MongoDB Atlas!');
      }
    } catch (err) {
      console.error('❌ MongoDB Atlas connection error:', err.message);
    }
  } else if (dbType === 'postgresql' && pool) {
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

      const countRes = await pool.query('SELECT COUNT(*) FROM portfolio_items');
      if (parseInt(countRes.rows[0].count, 10) === 0) {
        console.log('🌱 Database is empty. Auto-seeding initial 24 portfolio items...');
        for (const item of defaultSeedData) {
          await pool.query(
            'INSERT INTO portfolio_items (category, title, image, author) VALUES ($1, $2, $3, $4)',
            [item.category, item.title, item.image, item.author]
          );
        }
        console.log('✅ Successfully auto-seeded portfolio items into database!');
      }
    } catch (err) {
      console.error('❌ Error initializing PostgreSQL table:', err.message);
    }
  }
};

/**
 * Fetch all items organized by category
 */
const getPostsFromDb = async () => {
  const categories = {
    socialMediaItems: [],
    thumbnailItems: [],
    posterItems: [],
    printMediaItems: [],
    aiDesignItems: []
  };

  if (dbType === 'mongodb') {
    const items = await PortfolioItem.find().sort({ sort_order: 1, _id: 1 }).lean();
    items.forEach((item, index) => {
      const cat = item.category;
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push({
        id: item.id || (index + 1),
        title: item.title,
        image: item.image,
        author: item.author || 'Aryan Sonkar'
      });
    });
    return categories;
  } else if (dbType === 'postgresql' && pool) {
    const result = await pool.query(
      'SELECT id, category, title, image, author FROM portfolio_items ORDER BY id ASC'
    );
    result.rows.forEach(item => {
      const cat = item.category;
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push({
        id: item.id,
        title: item.title,
        image: item.image,
        author: item.author || 'Aryan Sonkar'
      });
    });
    return categories;
  } else {
    // Fallback to static seed data if no database configured
    defaultSeedData.forEach(item => {
      const cat = item.category;
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push({
        id: item.id,
        title: item.title,
        image: item.image,
        author: item.author
      });
    });
    return categories;
  }
};

/**
 * Bulk save categorized posts
 */
const savePostsToDb = async (data) => {
  if (dbType === 'mongodb') {
    const itemsToInsert = [];
    let counter = 1;
    for (const [category, items] of Object.entries(data)) {
      if (Array.isArray(items)) {
        for (const item of items) {
          itemsToInsert.push({
            id: counter++,
            category,
            title: item.title,
            image: item.image,
            author: item.author || 'Aryan Sonkar',
            sort_order: counter
          });
        }
      }
    }
    await PortfolioItem.deleteMany({});
    if (itemsToInsert.length > 0) {
      await PortfolioItem.insertMany(itemsToInsert);
    }
    return { success: true };
  } else if (dbType === 'postgresql' && pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('TRUNCATE TABLE portfolio_items RESTART IDENTITY');
      for (const [category, items] of Object.entries(data)) {
        if (Array.isArray(items)) {
          for (const item of items) {
            await client.query(
              'INSERT INTO portfolio_items (category, title, image, author) VALUES ($1, $2, $3, $4)',
              [category, item.title, item.image, item.author || 'Aryan Sonkar']
            );
          }
        }
      }
      await client.query('COMMIT');
      return { success: true };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } else {
    throw new Error('No database configured to save posts');
  }
};

module.exports = {
  dbType,
  initDb,
  getPostsFromDb,
  savePostsToDb,
  pool,
  query: (text, params) => pool ? pool.query(text, params) : null,
  PortfolioItem,
  defaultSeedData
};
