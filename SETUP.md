# StudyShare — Setup & Deployment Guide

StudyShare is a centralized college file-sharing platform built with **React + Vite**, **Tailwind CSS**, **Supabase** (Auth, PostgreSQL, Private Storage, Row Level Security), **Lucide React**, and **Vercel**.

---

## 1. External Dashboard Configurations Required

### A. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project (choose a region close to your campus).
2. Wait for the database to finish provisioning.

### B. Run the Database & Storage Migration
1. In the Supabase Dashboard, open **SQL Editor** -> **New Query**.
2. Copy the entire contents of `supabase/migrations/001_initial_schema.sql` and run it.
3. Verify it created:
   - Tables: `profiles`, `folders`, `files`, `file_reports`, `activity_logs`
   - Private Storage bucket: `study-files` (`public = false`)
   - Default 8 subject folders + `Unit 1`–`Unit 5` subfolders
   - RLS policies, rate-limit trigger (`3 uploads/hour` for anonymous guests), and `is_admin()` / `get_admin_stats()` RPCs.

### C. Enable Authentication & Anonymous Guest Access
1. Go to **Authentication -> Providers -> Email**:
   - Ensure **Enable Email provider** is ON.
   - Optionally disable "Confirm email" during class testing if you want instant registration, or keep it ON for production.
2. Go to **Authentication -> Settings** (or **Providers -> Anonymous Sign-Ins**):
   - Toggle **Allow anonymous sign-ins** to **ON**.
3. **CAPTCHA Protection (Recommended for Guest Uploads)**:
   - Create a free **Cloudflare Turnstile** widget at [dash.cloudflare.com](https://dash.cloudflare.com) (add `localhost` and your `.vercel.app` domain).
   - In Supabase Dashboard -> **Authentication -> Attack Protection**, enable **CAPTCHA protection**, select **Turnstile**, and paste your Turnstile **Secret Key**.
   - Put the Turnstile **Site Key** into `VITE_TURNSTILE_SITE_KEY` in `.env` and Vercel.

### D. Configure Auth Redirect URLs
1. Go to **Authentication -> URL Configuration**.
2. Set **Site URL** to your production Vercel URL (e.g., `https://studyshare.vercel.app`).
3. Add `http://localhost:5173` and `https://*.vercel.app/**` to **Redirect URLs** (needed for email confirmation and password reset links).

### E. Promote Your First Admin User
1. Register your own student account in the StudyShare web app.
2. In Supabase Dashboard -> **SQL Editor**, run:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-email@college.edu';
   ```
3. Refresh StudyShare — you will now see the **Admin Dashboard** in the sidebar, enforced by backend RLS policies.

---

## 2. Local Development

```bash
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from Supabase -> Project Settings -> API
npm install
npm run dev
```

> **Note:** If `.env` is not configured yet, StudyShare automatically starts in **Demo Mode** with realistic sample data and a Demo Role Switcher in the profile menu so you can test the UI immediately.

---

## 3. Deploy to Vercel
1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) -> **Add New Project** -> import your repo.
3. Framework Preset: **Vite** (auto-detected via `vercel.json`).
4. Add Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TURNSTILE_SITE_KEY` (optional, if Turnstile CAPTCHA is enabled)
5. Click **Deploy**.
