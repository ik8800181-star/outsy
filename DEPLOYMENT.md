# Outsy Backend & Vercel Deployment Guide

## 1. Supabase Setup
1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** and execute `/supabase/migrations/001_outsy_schema.sql`.
3. In **Authentication -> Providers**, enable Email/Password (and optionally enable email confirmation).
4. In **Project Settings -> API**, copy your **Project URL** (`VITE_SUPABASE_URL`) and **anon public key** (`VITE_SUPABASE_ANON_KEY`).

## 2. Environment Variables
Create a `.env` file locally (or add them in Vercel Project Settings -> Environment Variables):
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```
Never expose `service_role` keys in client code.

## 3. Deploying to Vercel
1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the repository in [Vercel](https://vercel.com).
3. Framework preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
5. `vercel.json` is already configured with SPA rewrites (`/(.*) -> /index.html`).
6. Deploy!

## 4. Local Demo Mode
If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not yet configured, Outsy runs in **Local Demo Mode** using browser `localStorage` persistence. Sample activities are explicitly marked as **Demo Sample**, while any activity you publish is saved and surfaced as a **Community Live** event.
