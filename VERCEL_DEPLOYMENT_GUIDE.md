# 🚀 Vercel Deployment Guide for GDG CTRL+SPIN

This guide walks you through deploying the **CTRL+SPIN** full-stack application (Vite SPA + Express API + Supabase PostgreSQL) to **Vercel**.

---

## 📋 1. Project Configuration Summary

The project is already pre-configured for Vercel with:
- **`vercel.json`**: Handles building the Vite frontend and routing `/api/*` to the serverless backend.
- **`api/index.ts`**: Serves all backend endpoints (Auth, Rounds, Scores, Teams, Games, Leaderboard).
- **Supabase Database**: Cloud PostgreSQL database hosted and connected.

---

## 🌐 2. Deployment via Vercel Dashboard (Recommended)

### Step 1: Push Code to GitHub / GitLab / Bitbucket
Push your latest project code to your repository:
```bash
git add .
git commit -m "Configure Vercel deployment and serverless API"
git push origin main
```

### Step 2: Import Project to Vercel
1. Go to [https://vercel.com/dashboard](https://vercel.com/dashboard).
2. Click **"Add New..."** ➜ **"Project"**.
3. Select your **CTRL+SPIN** GitHub repository and click **Import**.

### Step 3: Configure Build & Environment Settings
- **Framework Preset:** `Vite`
- **Root Directory:** `./`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

### Step 4: Add Environment Variables in Vercel
Under **"Environment Variables"**, add the following keys:

| Variable Key | Value | Description |
|---|---|---|
| `SUPABASE_URL` | `https://vutdzaitrxyrjunvvayq.supabase.co` | Supabase Cloud URL |
| `SUPABASE_KEY` | `sb_publishable_ddHo2bAW-igSa1m-q9Cxbg_lG-IsT5T` | Supabase Service / Anon Key |
| `JWT_SECRET` | `gdg_ctrl_spin_jwt_secret_key_2026` | Admin Authentication Secret |

### Step 5: Click Deploy
Click **"Deploy"**. Vercel will build the frontend and set up the serverless backend in under 1 minute!

---

## 💻 3. Deployment via Vercel CLI (Alternative)

If you have the **Vercel CLI** installed:
```bash
# 1. Install Vercel CLI globally (if not already installed)
npm i -g vercel

# 2. Deploy to preview
vercel

# 3. Deploy to production
vercel --prod
```

---

## 🔑 4. Production Admin Credentials

- **Admin Login URL:** `https://your-vercel-domain.vercel.app/admin`
- **Username:** `admin`
- **Password:** `admin123` (or your Supabase database admin password)
- **Round Control & Reset Password:** `nammathan`

---

## 🎯 Verification Checklist
- [x] Public Homepage (`/`) loads with GDG CIT theme.
- [x] Member Dashboard (`/team`) allows team selection and displays live challenge status.
- [x] Leaderboard (`/leaderboard`) displays 3D podium and Mentimeter animated bar race.
- [x] Admin Login (`/admin`) and Round Control (`/admin/round`) work seamlessly against Supabase.
