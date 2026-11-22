# Portfolio Backend (Node.js + Express + PostgreSQL)

A complete REST API server built with **Express.js** and **PostgreSQL** (`pg`) to power Aryan's Graphic Design Portfolio and Admin Panel.

---

## 🚀 Features

- **Express.js API Server** with CORS and body parsing up to 50MB.
- **PostgreSQL Database** support with automated table creation (`portfolio_items`).
- **REST Endpoints**:
  - `GET /api/get-posts`: Fetch all portfolio items grouped by category.
  - `POST /api/save-posts`: Save/sync updated portfolio posts from Admin Panel.
  - `POST /api/upload-image`: Base64 image upload for admin panel.
  - `POST /api/upload-file`: Standard multipart file upload via `multer`.
- **Database Seeder**: `npm run seed` automatically migrates all existing items from `portfolio/src/data.json` directly into your PostgreSQL database.
- **Environment variables** configured via `.env`.

---

## ⚙️ Setup & Installation

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment (`.env`)
Create or edit `.env` in the `backend/` folder:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://username:password@localhost:5432/aryan_portfolio
```
*(You can use a free cloud PostgreSQL like **Neon.tech** or **Supabase** or a local PostgreSQL).*

### 3. Seed Database (Import existing portfolio items)
```bash
npm run seed
```

### 4. Run Server
Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

