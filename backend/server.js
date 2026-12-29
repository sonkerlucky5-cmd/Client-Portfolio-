const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const cloudinary = require('cloudinary').v2;
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

const { query, initDb, pool } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy for secure headers behind Render/reverse proxy
app.set('trust proxy', 1);

// Configure CORS (supports comma-separated origins, ignores trailing slashes, allows same-site Netlify previews)
const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');
const configuredOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const netlifyPreviewPatterns = configuredOrigins
  .map((origin) => {
    try {
      const { protocol, hostname } = new URL(origin);
      if (hostname.endsWith('.netlify.app') && !hostname.includes('--')) {
        return new RegExp(`^${escapeRegex(protocol)}//[a-z0-9-]+--${escapeRegex(hostname)}$`, 'i');
      }
    } catch {
      // Ignore invalid origin entries
    }
    return null;
  })
  .filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (configuredOrigins.includes(normalized)) return true;
  return netlifyPreviewPatterns.some((pattern) => pattern.test(normalized));
};

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    console.warn(`CORS blocked origin: ${origin}`);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Body parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Auth Middleware
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

// Health check
app.get('/', (req, res) => {
  res.send('Portfolio Backend API (Node.js + Express + PostgreSQL) is running! 🚀');
});

// Diagnostic Health & Config check (Safe: hides passwords)
app.get('/api/health', (req, res) => {
  const dbUrl = process.env.DATABASE_URL;
  let sanitizedDb = 'NOT_CONFIGURED';
  if (dbUrl) {
    try {
      const u = new URL(dbUrl);
      sanitizedDb = `${u.protocol}//${u.username}:****@${u.host}${u.pathname}`;
    } catch {
      sanitizedDb = 'INVALID_URL_FORMAT';
    }
  }
  res.json({
    status: 'ok',
    database_configured: !!dbUrl,
    database_host: sanitizedDb,
    frontend_url: configuredOrigins.join(', '),
    auth_configured: Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && process.env.JWT_SECRET)
  });
});

/**
 * GET /api/get-posts
 * Returns all portfolio items categorized into JSON format matching the React frontend
 */
app.get('/api/get-posts', async (req, res) => {
  try {
    const result = await query(
      'SELECT id, category, title, image, author FROM portfolio_items ORDER BY id ASC'
    );

    const categories = {
      socialMediaItems: [],
      thumbnailItems: [],
      posterItems: [],
      printMediaItems: [],
      aiDesignItems: []
    };

    result.rows.forEach(item => {
      const cat = item.category;
      if (!categories[cat]) {
        categories[cat] = [];
      }
      categories[cat].push({
        id: item.id,
        title: item.title,
        image: item.image,
        author: item.author || 'Aryan Sonkar'
      });
    });

    res.json(categories);
  } catch (err) {
    console.error('Error fetching posts:', err.message);
    res.status(500).json({ error: 'Failed to fetch posts from database', details: err.message });
  }
});

/**
 * POST /api/save-posts
 * Syncs full updated categorized data back to PostgreSQL using a dedicated client transaction
 */
app.post('/api/save-posts', requireAuth, async (req, res) => {
  const data = req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ error: 'Invalid data format' });
  }

  let client;
  try {
    client = await pool.connect();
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
    res.json({ success: true, message: 'Posts saved successfully!' });
  } catch (err) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rbErr) {
        console.error('Rollback error:', rbErr.message);
      }
    }
    console.error('Error saving posts:', err.message);
    res.status(500).json({ error: 'Failed to save posts to database' });
  } finally {
    if (client) {
      client.release();
    }
  }
});

/**
 * POST /api/upload-image
 * Handles base64 image upload to Cloudinary and returns secure_url
 */
app.post('/api/upload-image', requireAuth, async (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string' || !imageBase64.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Invalid image format. Must be base64 data URI starting with data:image/' });
    }

    const uploadResult = await cloudinary.uploader.upload(imageBase64, {
      folder: 'portfolio',
      resource_type: 'image'
    });

    res.json({ success: true, url: uploadResult.secure_url });
  } catch (err) {
    console.error('Cloudinary upload error:', err.message);
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

const safeEqual = (a, b) => {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

/**
 * POST /api/admin/login
 * Validates admin email and password securely against process.env and issues signed JWT
 */
app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body || {};

  const missingAuth = [];
  if (!process.env.ADMIN_EMAIL) missingAuth.push('ADMIN_EMAIL');
  if (!process.env.ADMIN_PASSWORD) missingAuth.push('ADMIN_PASSWORD');
  if (!process.env.JWT_SECRET) missingAuth.push('JWT_SECRET');
  if (missingAuth.length > 0) {
    console.error('Missing auth env vars:', missingAuth.join(', '));
    return res.status(500).json({ error: 'Server authentication configuration missing' });
  }

  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const configuredEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();

  const emailMatch = safeEqual(normalizedEmail, configuredEmail);
  const passwordMatch = safeEqual(password, process.env.ADMIN_PASSWORD);

  if (emailMatch && passwordMatch) {
    const token = jwt.sign({ role: 'admin', email: configuredEmail }, process.env.JWT_SECRET, { expiresIn: '12h' });
    return res.json({
      success: true,
      message: 'Authenticated successfully',
      token,
      email: configuredEmail
    });
  } else {
    return res.status(401).json({ success: false, error: 'Invalid email or password' });
  }
});

/**
 * GET /api/config/contact
 * Provides public contact and social media credentials securely from backend .env
 */
app.get('/api/config/contact', (req, res) => {
  res.json({
    email: process.env.CONTACT_EMAIL || 'aryansonkar03289@gmail.com',
    phone: process.env.CONTACT_PHONE || '+91 90269 02613',
    whatsapp: process.env.CONTACT_WHATSAPP || '919026902613',
    instagram: process.env.CONTACT_INSTAGRAM || 'https://www.instagram.com/arys.graphix?utm_source=qr&igsh=MW9sODh4dWRoZXFpdg%3D%3D',
    linkedin: process.env.CONTACT_LINKEDIN || 'https://www.linkedin.com/in/aryan-sonkar-b2baa42b2?utm_source=share_via&utm_content=profile&utm_medium=member_android'
  });
});

// Start Server and verify DB
app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  if (process.env.DATABASE_URL) {
    await initDb();
  } else {
    console.warn('⚠️ DATABASE_URL not found in .env. Please configure your PostgreSQL connection.');
  }
});
