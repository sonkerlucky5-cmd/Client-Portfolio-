const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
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

// Diagnostic Health & Config check (Safe: hides passwords and DB host)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database_configured: !!process.env.DATABASE_URL,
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
      'SELECT id, category, title, image, author, sort_order FROM portfolio_items ORDER BY sort_order ASC, id ASC'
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
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ error: 'Invalid data format' });
  }

  // Validate all items BEFORE starting any database write/truncate
  const rowsToInsert = [];
  for (const [category, items] of Object.entries(data)) {
    if (!Array.isArray(items)) continue;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || typeof item.title !== 'string' || !item.title.trim() || typeof item.image !== 'string' || !item.image.trim()) {
        return res.status(400).json({ error: `Invalid item in category "${category}" at index ${i}` });
      }
      if (item.image.trim().startsWith('blob:')) {
        return res.status(400).json({ error: `Temporary blob URL is not allowed in "${category}"` });
      }
      rowsToInsert.push([
        category,
        item.title.trim(),
        item.image.trim(),
        (typeof item.author === 'string' && item.author.trim()) ? item.author.trim() : 'Aryan Sonkar',
        i
      ]);
    }
  }

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE portfolio_items RESTART IDENTITY');

    for (const row of rowsToInsert) {
      await client.query(
        'INSERT INTO portfolio_items (category, title, image, author, sort_order) VALUES ($1, $2, $3, $4, $5)',
        row
      );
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

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif'
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB max decoded size

/**
 * POST /api/upload-image
 * Stores validated base64 image directly in PostgreSQL (uploaded_images) and returns /api/images/:id
 */
app.post('/api/upload-image', requireAuth, async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.status(500).json({ error: 'Database configuration missing on server' });
    }
    const { name, imageBase64 } = req.body || {};
    if (typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Invalid image format. Must be a base64 image data URI.' });
    }

    const match = imageBase64.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif|avif));base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) {
      return res.status(400).json({ error: 'Unsupported image format. Allowed: PNG, JPG, WebP, GIF, AVIF.' });
    }

    const rawMime = match[1].toLowerCase();
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    const buffer = Buffer.from(match[2], 'base64');

    if (buffer.length === 0) {
      return res.status(400).json({ error: 'Empty image payload.' });
    }
    if (buffer.length > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Image too large. Max size is 5 MB.' });
    }

    const safeName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 255) : 'image';
    const result = await query(
      'INSERT INTO uploaded_images (name, mime_type, data) VALUES ($1, $2, $3) RETURNING id',
      [safeName, mimeType, buffer]
    );

    const imageId = result.rows[0].id;
    return res.json({ success: true, id: imageId, url: `/api/images/${imageId}` });
  } catch (err) {
    console.error('Image upload DB error:', err.message);
    return res.status(500).json({ error: 'Failed to upload image to database' });
  }
});

/**
 * GET /api/images/:id
 * Serves stored portfolio images from PostgreSQL with safe headers and immutable caching
 */
app.get('/api/images/:id', async (req, res) => {
  const rawId = String(req.params.id || '');
  if (!/^\d+$/.test(rawId)) {
    return res.status(400).json({ error: 'Invalid image ID' });
  }
  const imageId = Number(rawId);
  if (!Number.isSafeInteger(imageId) || imageId <= 0) {
    return res.status(400).json({ error: 'Invalid image ID' });
  }

  try {
    const result = await query(
      'SELECT mime_type, data FROM uploaded_images WHERE id = $1',
      [imageId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    const row = result.rows[0];
    const contentType = ALLOWED_IMAGE_MIMES.has(row.mime_type)
      ? row.mime_type
      : 'application/octet-stream';

    res.set({
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable'
    });
    return res.send(row.data);
  } catch (err) {
    console.error('Error serving image:', err.message);
    return res.status(500).json({ error: 'Failed to load image' });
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

const getDefaultContactConfig = () => ({
  email: process.env.CONTACT_EMAIL || 'aryansonkar03289@gmail.com',
  phone: process.env.CONTACT_PHONE || '+91 90269 02613',
  whatsapp: process.env.CONTACT_WHATSAPP || '919026902613',
  instagram: process.env.CONTACT_INSTAGRAM || 'https://www.instagram.com/arys.graphix?utm_source=qr&igsh=MW9sODh4dWRoZXFpdg%3D%3D',
  instagramHandle: process.env.CONTACT_INSTAGRAM_HANDLE || '@arys.graphix',
  linkedin: process.env.CONTACT_LINKEDIN || 'https://www.linkedin.com/in/aryan-sonkar-b2baa42b2?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  linkedinName: process.env.CONTACT_LINKEDIN_NAME || 'Aryan Sonkar'
});

const isSafeHttpUrl = (val) => {
  try {
    const u = new URL(val);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * GET /api/config/contact
 * Provides public contact details from PostgreSQL site_settings (with .env fallback)
 */
app.get('/api/config/contact', async (req, res) => {
  const defaults = getDefaultContactConfig();
  if (!process.env.DATABASE_URL) {
    return res.json(defaults);
  }
  try {
    const result = await query('SELECT value FROM site_settings WHERE key = $1', ['contact']);
    if (result.rows.length > 0 && result.rows[0].value && typeof result.rows[0].value === 'object') {
      return res.json({ ...defaults, ...result.rows[0].value });
    }
    return res.json(defaults);
  } catch (err) {
    console.warn('Contact settings DB fallback:', err.message);
    return res.json(defaults);
  }
});

/**
 * POST /api/save-contact
 * Saves updated contact details persistently into PostgreSQL site_settings
 */
app.post('/api/save-contact', requireAuth, async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.replace(/\D/g, '') : '';
  const instagram = typeof body.instagram === 'string' ? body.instagram.trim() : '';
  const instagramHandle = typeof body.instagramHandle === 'string' ? body.instagramHandle.trim() : '';
  const linkedin = typeof body.linkedin === 'string' ? body.linkedin.trim() : '';
  const linkedinName = typeof body.linkedinName === 'string' ? body.linkedinName.trim() : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email address is required' });
  }
  if (!phone) {
    return res.status(400).json({ error: 'Phone display text is required' });
  }
  if (!whatsapp || whatsapp.length < 8) {
    return res.status(400).json({ error: 'Valid WhatsApp number (with country code, digits only) is required' });
  }
  if (!instagram || !isSafeHttpUrl(instagram)) {
    return res.status(400).json({ error: 'Valid Instagram URL (http/https) is required' });
  }
  if (!linkedin || !isSafeHttpUrl(linkedin)) {
    return res.status(400).json({ error: 'Valid LinkedIn URL (http/https) is required' });
  }

  const contactData = {
    email,
    phone,
    whatsapp,
    instagram,
    instagramHandle: instagramHandle || '@arys.graphix',
    linkedin,
    linkedinName: linkedinName || 'Aryan Sonkar'
  };

  try {
    await query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
       ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
      ['contact', JSON.stringify(contactData)]
    );
    return res.json({ success: true, message: 'Contact settings saved successfully!', contact: contactData });
  } catch (err) {
    console.error('Error saving contact settings:', err.message);
    return res.status(500).json({ error: 'Failed to save contact settings to database' });
  }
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
