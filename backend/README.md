# Portfolio Backend (Node.js + Express + MongoDB Atlas)

A high-performance REST API backend built with **Express.js**, **Mongoose**, and **MongoDB Atlas (Free M0 Cluster)** to power Aryan Sonkar's Graphic Design Portfolio and Admin Panel.

---

## 🚀 Key Features

- **MongoDB Atlas Integration**: Primary database using Mongoose with connection pooling and automated schema initialization (`portfolio_items`).
- **Full Backward Compatibility**: Dual database engine support (MongoDB Atlas primary, PostgreSQL fallback).
- **Zero Frontend Impact**: API outputs identical JSON schemas for `/api/get-posts`, `/api/save-posts`, `/api/health`, and authentication endpoints.
- **Migration & Verification Suite**:
  - `npm run migrate:mongo`: Idempotent batch migration script (upserts from Neo4j Aura or PostgreSQL into MongoDB Atlas).
  - `npm run verify:mongo`: Dual-side count verification script (validates document and category totals).

---

## 🍃 MongoDB Atlas (Free M0 Cluster 512MB) Setup Guide

### Step 1: Create Free Cluster on MongoDB Atlas
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and sign in/sign up.
2. Click **Create** and select the **M0 Free** shared cluster (512MB storage, free forever).
3. Select your preferred provider (AWS) and closest region (e.g., `Singapore - ap-southeast-1` or `Mumbai - ap-south-1`).
4. Click **Create Deployment**.

### Step 2: Configure Database Access & Network Access
1. **Database Access**:
   - Go to **Security > Database Access > Add New Database User**.
   - Choose **Password** authentication.
   - Enter a username (e.g. `aryan_user`) and a secure password.
   - Set privileges to **Read and write to any database**.
2. **Network Access (Required for Render & Local Access)**:
   - Go to **Security > Network Access > Add IP Address**.
   - Click **Allow Access from Anywhere** (`0.0.0.0/0`).
   - Click **Confirm**.

### Step 3: Get your Connection String
1. Go to **Deployments > Database > Connect**.
2. Select **Drivers** (Node.js).
3. Copy your connection string:
   ```text
   mongodb+srv://aryan_user:<db_password>@cluster0.abcde.mongodb.net/aryan_portfolio?retryWrites=true&w=majority
   ```
4. Replace `<db_password>` with your actual password and ensure the database name is `aryan_portfolio`.

---

## ☁️ How to Configure `MONGODB_URI` on Render

1. Open your [Render Dashboard](https://dashboard.render.com/).
2. Select your Web Service: **`client-portfolio-o7fz`**.
3. In the left navigation menu, click **Environment**.
4. Click **Add Environment Variable**:
   - **Key:** `MONGODB_URI`
   - **Value:** `mongodb+srv://aryan_user:<password>@cluster0.abcde.mongodb.net/aryan_portfolio?retryWrites=true&w=majority`
5. *(Optional)* You can keep `DATABASE_URL` as a backup or remove it once MongoDB is active.
6. Click **Save Changes**.
7. Render will automatically redeploy your application. On startup, it will connect to MongoDB Atlas and auto-seed the initial 24 portfolio items if the collection is empty!

---

## 🛠️ Migration & Verification CLI Commands

### 1. Run Idempotent Migration
Reads source data from Neo4j Aura (or PostgreSQL fallback) and upserts it in batches into MongoDB Atlas:
```bash
cd backend
npm run migrate:mongo
```

### 2. Verify Data Consistency
Compares document counts between your source database and MongoDB Atlas:
```bash
cd backend
npm run verify:mongo
```

---

## 📡 API Endpoints

- `GET /api/health`: Diagnostic health check returning active database engine, connection status, and sanitized host.
- `GET /api/get-posts`: Returns all 24 items grouped into 5 categories (`socialMediaItems`, `thumbnailItems`, `posterItems`, `printMediaItems`, `aiDesignItems`).
- `POST /api/save-posts`: Admin-authenticated endpoint to save updated posts.
- `POST /api/upload-image`: Cloudinary image uploader.
- `POST /api/admin/login`: Admin authentication.
- `GET /api/config/contact`: Public social contact information.
