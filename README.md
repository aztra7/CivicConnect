# CivicConnect

Expo (React Native) app for citizens and officials, with Supabase backend. Works on **web**, iOS, and Android.

## Local setup

```bash
npm install
cp .env.example .env
# Edit .env with your Supabase URL and anon key
npm start
```

- **Web:** `npm run web` or press `w` in the Expo CLI.
- **Production web build:** `npm run build:web` → static files in `dist/`.

## Push to GitHub

1. Create a **new empty repository** on GitHub (no README/license if you want a clean first push).
2. In this folder:

```bash
git add .
git commit -m "Initial commit: CivicConnect"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Replace `YOUR_USERNAME` / `YOUR_REPO` with yours.

> **Do not commit `.env`** — it is listed in `.gitignore`. Only `.env.example` is safe to share.

## Deploy on Vercel (shareable link)

1. Push the project to GitHub (steps above).
2. Go to [vercel.com](https://vercel.com) → **Add New…** → **Project** → import the GitHub repo.
3. Vercel reads `vercel.json`: build is `npm run build:web`, output is `dist`.
4. **Environment variables** (required for the app to talk to Supabase):

   | Name | Value |
   |------|--------|
   | `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon (public) key |

   Add them under **Settings → Environment Variables** for **Production** (and Preview if you want PR previews).

5. Deploy. Vercel will give you a URL like `https://your-project.vercel.app`.

After changing env vars, trigger **Redeploy** so the new values are baked into the web bundle.

## Stack

- Expo ~55, React Navigation, TypeScript  
- Supabase (`EXPO_PUBLIC_*` env vars)
