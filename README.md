# CFi JAM Summit 2027 Web Platform

Website, delegate registration, preorder merch store, folder-based media gallery, and content admin panel for Christian Fellowship International (CFi) and JAM Summit 2027 (`Call of Duty`, March 23-28, 2027).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router 7
- **Backend / API proxy:** Netlify Functions (`netlify/functions/*`) mapped to `/api/*`
- **Database:** Turso (libSQL / SQLite) using `db/schema.sql` and `db/seed.sql`
- **Media storage:** Cloudflare R2 (images compressed to WebP client-side; MP4/WebM videos)
- **Payments:** Bank transfer receipt upload for summit registration; Paystack / WhatsApp options for merch preorders

## Project Structure

```text
.
├── db/
│   ├── schema.sql          # Turso / SQLite schema
│   └── seed.sql            # Starter content and seed rows
├── netlify/functions/      # /api/* serverless handlers
│   ├── lib/
│   ├── admin.ts            # Protected CMS routes (/api/admin/*)
│   ├── bootstrap.ts        # Public site config & content (/api/bootstrap)
│   ├── preorders.ts        # Merch preorder submissions (/api/preorders)
│   └── register.ts         # Delegate registration (/api/register)
├── src/                    # React + Vite frontend
│   ├── assets/             # Bundled brand assets, hero photos, flyers, video
│   ├── components/
│   ├── context/
│   ├── lib/
│   ├── pages/
│   └── types/
├── .env.example
├── index.html
├── netlify.toml
├── package.json
└── vite.config.ts
```

## Main Routes

| Route | Purpose |
| --- | --- |
| `/` | CFi homepage with editable hero slideshow, stats, events, and `@cfireal` channels |
| `/about` | History, vision, mission, C F i Real values, objectives, and venue info |
| `/jamsummit` | JAM Summit 2027 video hero, WAT countdown, Call of Duty flyers, schedule, volunteer units, registration tracks, and merch link |
| `/merch` | Preorder merch catalog, variant selection, cart drawer, and checkout |
| `/media` | Folder-based gallery (`Flyers`, `Past Editions`, `Worship Nights`, `Recaps`, `Videos`) with filtering, lightbox/player, and downloads |
| `/executives` | Fellowship leadership directory |
| `/register` | Delegate registration (Undergraduate, Alumni, Non-CFite, Bulk), bank transfer details, receipt upload, and FAQ |
| `/admin` | Token-protected CMS for pages, hero slideshow, JAM Summit hero, merch, executives, media folders, event settings, orders, and registrations (no public navigation links point here) |

## Local Development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a root `.env` from `.env.example` and fill in your credentials. Never commit `.env`.

   ```env
   TURSO_DATABASE_URL=libsql://your-db.turso.io
   TURSO_AUTH_TOKEN=your_turso_token

   R2_ACCOUNT_ID=your_account_id
   R2_ACCESS_KEY_ID=your_r2_access_key_id
   R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
   R2_BUCKET_NAME=jamsummit-media
   R2_PUBLIC_BASE_URL=https://pub-xxxxxxxx.r2.dev

   PAYSTACK_SECRET_KEY=sk_test_or_live_key
   ADMIN_API_TOKEN=change_this_secret
   VITE_PAYSTACK_PUBLIC_KEY=pk_test_or_live_key
   VITE_R2_PUBLIC_BASE_URL=https://pub-xxxxxxxx.r2.dev
   ```

3. Apply the database schema to your Turso database (and optionally load `db/seed.sql`):

   ```bash
   turso db shell <your-db-name> < db/schema.sql
   turso db shell <your-db-name> < db/seed.sql
   ```

4. Run locally:

   - Frontend only (falls back to starter preview data if `/api/*` is not running):

     ```bash
     npm run dev
     ```

   - Full stack (React frontend + Netlify Functions `/api/*` on `http://localhost:8888`):

     ```bash
     npx netlify-cli dev
     ```

## Scripts

- `npm run dev` - Start Vite dev server
- `npm run typecheck` - Run TypeScript check (`tsc --noEmit`)
- `npm run build` - Type-check and build production bundle to `dist/`
- `npm run preview` - Preview the production build locally

## Deployment (Netlify)

`netlify.toml` is preconfigured to run `npm run build`, publish `dist/`, bundle `netlify/functions`, route `/api/admin/*` and `/api/*` to the corresponding functions, and fall back to `index.html` for client-side routes.

Mirror every variable from `.env` in **Netlify Site Configuration -> Environment Variables** before deploying. Keep secret tokens (`TURSO_AUTH_TOKEN`, `R2_SECRET_ACCESS_KEY`, `PAYSTACK_SECRET_KEY`, `ADMIN_API_TOKEN`) without a `VITE_` prefix so they stay server-side only.
