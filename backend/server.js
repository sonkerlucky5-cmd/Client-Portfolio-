const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
require('dotenv').config();

const { query, initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // Allow frontend from Netlify or localhost
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded static files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Multer storage config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const cleanName = file.originalname.replace(/\s+/g, '-');
    cb(null, uniqueSuffix + '-' + cleanName);
  }
});
const upload = multer({ storage });

// Health check
app.get('/', (req, res) => {
  res.send('Portfolio Backend API (Node.js + Express + PostgreSQL) is running! 🚀');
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
    res.status(500).json({ error: 'Failed to fetch posts from database' });
  }
});

/**
 * POST /api/save-posts
 * Syncs full updated categorized data back to PostgreSQL
 */
app.post('/api/save-posts', async (req, res) => {
  try {
    const data = req.body;
    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: 'Invalid data format' });
    }

    // Begin transaction
    await query('BEGIN');
    await query('TRUNCATE TABLE portfolio_items RESTART IDENTITY');

    for (const [category, items] of Object.entries(data)) {
      if (Array.isArray(items)) {
        for (const item of items) {
          await query(
            'INSERT INTO portfolio_items (category, title, image, author) VALUES ($1, $2, $3, $4)',
            [category, item.title, item.image, item.author || 'Aryan Sonkar']
          );
        }
      }
    }

    await query('COMMIT');
    res.json({ success: true, message: 'Posts saved successfully!' });
  } catch (err) {
    await query('ROLLBACK');
    console.error('Error saving posts:', err.message);
    res.status(500).json({ error: 'Failed to save posts to database' });
  }
});

/**
 * POST /api/upload-image
 * Handles base64 image upload or standard multipart
 */
app.post('/api/upload-image', (req, res) => {
  try {
    const { name, imageBase64 } = req.body;
    if (!name || !imageBase64) {
      return res.status(400).json({ error: 'Name and imageBase64 required' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const filename = Date.now() + '_' + name.replace(/\s+/g, '-');
    const targetPath = path.join(uploadsDir, filename);

    fs.writeFileSync(targetPath, Buffer.from(cleanBase64, 'base64'));

    const host = req.get('host');
    const protocol = req.protocol;
    // Build public accessible image URL
    const fileUrl = `${protocol}://${host}/uploads/${filename}`;

    res.json({ success: true, url: fileUrl });
  } catch (err) {
    console.error('Upload error:', err.message);
    res.status(500).json({ error: 'Failed to save uploaded image' });
  }
});

/**
 * POST /api/admin/login
 * Validates admin password securely on the backend from backend .env
 */
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  const adminSecret = process.env.ADMIN_PASSWORD || 'Indian902613';

  if (!password) {
    return res.status(400).json({ success: false, error: 'Password is required' });
  }

  if (password === adminSecret) {
    return res.json({
      success: true,
      message: 'Authenticated successfully',
      token: 'admin-authorized-token'
    });
  } else {
    return res.status(401).json({ success: false, error: 'Invalid password' });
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

/**
 * POST /api/upload-file (Multipart support for direct file uploads)
 */
app.post('/api/upload-file', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const host = req.get('host');
  const protocol = req.protocol;
  const fileUrl = `${protocol}://${host}/uploads/${req.file.filename}`;
  res.json({ success: true, url: fileUrl });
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

