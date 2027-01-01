const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

// Determine whether SSL is needed
// 1. Localhost: false
// 2. Render Internal URL (dpg-xxxx without .render.com): false (Render internal VPC does not use SSL)
// 3. Render External or Cloud (Neon, Supabase, .render.com): { rejectUnauthorized: false }
const isLocal = process.env.DATABASE_URL && (process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1'));
const isRenderInternal = process.env.DATABASE_URL && process.env.DATABASE_URL.includes('dpg-') && !process.env.DATABASE_URL.includes('.render.com');
const requiresSsl = (!isLocal && !isRenderInternal);

// Create PostgreSQL connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: requiresSsl ? { rejectUnauthorized: false } : false
});

const defaultSeedData = [
  { category: 'socialMediaItems', title: 'Crypto Trading', image: '/images/social-media-post/crypto.png', author: 'Aryan Sonkar' },
  { category: 'socialMediaItems', title: 'Mango King', image: '/images/social-media-post/mango.png', author: 'Aryan Sonkar' },
  { category: 'socialMediaItems', title: 'Reveal Glow', image: '/images/social-media-post/dermatology.png', author: 'Aryan Sonkar' },
  { category: 'socialMediaItems', title: 'Build Limits', image: '/images/social-media-post/gym.png', author: 'Aryan Sonkar' },
  { category: 'socialMediaItems', title: 'Food Promo', image: '/images/social-media-post/food.png', author: 'Aryan Sonkar' },
  { category: 'socialMediaItems', title: 'Maha Shivratri', image: '/images/social-media-post/shivratri.png', author: 'Aryan Sonkar' },
  { category: 'thumbnailItems', title: "America's Hidden Army", image: '/images/thumbnails/hidden-army.png', author: 'Aryan Sonkar' },
  { category: 'thumbnailItems', title: 'How to Apply Masking', image: '/images/thumbnails/masking.png', author: 'Aryan Sonkar' },
  { category: 'thumbnailItems', title: 'Oldest Tribes', image: '/images/thumbnails/jungle.png', author: 'Aryan Sonkar' },
  { category: 'thumbnailItems', title: 'Class 12 Physics', image: '/images/thumbnails/exam.png', author: 'Aryan Sonkar' },
  { category: 'thumbnailItems', title: 'Podcast with Roy', image: '/images/thumbnails/podcast.png', author: 'Aryan Sonkar' },
  { category: 'thumbnailItems', title: 'Journey with only $250', image: '/images/thumbnails/journey.png', author: 'Aryan Sonkar' },
  { category: 'posterItems', title: 'Sikkim Tour', image: '/images/posters/sikkim.png', author: 'Aryan Sonkar' },
  { category: 'posterItems', title: 'Puma Shoes', image: '/images/posters/puma.png', author: 'Aryan Sonkar' },
  { category: 'posterItems', title: 'Safari Nights', image: '/images/posters/safari.png', author: 'Aryan Sonkar' },
  { category: 'printMediaItems', title: 'Tom Cafe Brochure', image: '/images/print-media/cafe.png', author: 'Aryan Sonkar' },
  { category: 'printMediaItems', title: 'The Mountaineer', image: '/images/print-media/mountaineer.png', author: 'Aryan Sonkar' },
  { category: 'printMediaItems', title: 'Trikaal Book Cover', image: '/images/print-media/trikaal.png', author: 'Aryan Sonkar' },
  { category: 'printMediaItems', title: 'Will Smith Magazine', image: '/images/print-media/magazine.png', author: 'Aryan Sonkar' },
  { category: 'aiDesignItems', title: 'Freedom Perfume', image: '/images/ai-designs/ai1.png', author: 'Aryan Sonkar' },
  { category: 'aiDesignItems', title: 'Kurkure Momos', image: '/images/ai-designs/ai2.png', author: 'Aryan Sonkar' },
  { category: 'aiDesignItems', title: 'Sketch Art', image: '/images/ai-designs/ai3.png', author: 'Aryan Sonkar' },
  { category: 'aiDesignItems', title: 'AI Concept 1', image: '/images/ai-designs/ai4.png', author: 'Aryan Sonkar' },
  { category: 'aiDesignItems', title: 'AI Concept 2', image: '/images/ai-designs/ai5.png', author: 'Aryan Sonkar' }
];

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
  const createSettingsTableQuery = `
    CREATE TABLE IF NOT EXISTS site_settings (
      key VARCHAR(100) PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  const createImagesTableQuery = `
    CREATE TABLE IF NOT EXISTS uploaded_images (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) DEFAULT 'image',
      mime_type VARCHAR(100) NOT NULL,
      data BYTEA NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  try {
    await pool.query(createTableQuery);
    await pool.query('ALTER TABLE portfolio_items ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0;');
    await pool.query(createSettingsTableQuery);
    await pool.query(createImagesTableQuery);
    console.log('✅ PostgreSQL: portfolio_items, site_settings, and uploaded_images tables verified/created.');

    const countRes = await pool.query('SELECT COUNT(*) FROM portfolio_items');
    if (parseInt(countRes.rows[0].count, 10) === 0) {
      console.log('🌱 Database is empty. Auto-seeding initial 24 portfolio items...');
      const orderByCat = {};
      for (const item of defaultSeedData) {
        const idx = orderByCat[item.category] || 0;
        orderByCat[item.category] = idx + 1;
        await pool.query(
          'INSERT INTO portfolio_items (category, title, image, author, sort_order) VALUES ($1, $2, $3, $4, $5)',
          [item.category, item.title, item.image, item.author, idx]
        );
      }
      console.log('✅ Successfully auto-seeded portfolio items into database!');
    }
  } catch (err) {
    console.error('❌ Error initializing database table:', err.message);
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  initDb,
  pool
};
