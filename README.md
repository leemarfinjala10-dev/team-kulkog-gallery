# TEAM KULKOG - OLD LANDFILL FIGHTERS

Mobile-first photo gallery. People scan a QR code, land straight on the photos,
and can comment, react and chat without an account.

- **Empty by design.** No sample photos, no seed data, no demo messages. The
  gallery shows the empty state until you upload through `/admin`.
- **Built to be fast on weak mobile data.** Server-rendered gallery (ISR), three
  WebP sizes per photo, 24 photos per page, lazy lightbox / comments / chat /
  admin code, service worker caching, about 103 KB of JavaScript on first load.

---

## 1. What is inside

| Path | What it does |
| --- | --- |
| `app/page.tsx` | Gallery. Static + ISR (30 s), revalidated instantly after an admin change. |
| `app/admin` | Owner upload, captions, reorder, delete, moderation. |
| `app/qr` | Printable poster QR code with PNG download. |
| `components/GalleryGrid.tsx` | Masonry grid, "Magpakita pa", IntersectionObserver. |
| `components/Lightbox.tsx` | Swipe, pinch zoom, keyboard, watermark, reactions. |
| `components/Comments.tsx` | Lazy comments sheet, optimistic posts, retry queue. |
| `components/Chat.tsx` | Realtime chat panel, loads only when opened. |
| `app/api/*` | Small JSON routes; all writes go through the server. |
| `supabase/schema.sql` | Tables, indexes, triggers, RLS, realtime, storage. |
| `public/sw.js` | PWA: app shell, static files and every photo already seen. |

---

## 2. Setup

### 2.1 Supabase

1. Create a project at [supabase.com](https://supabase.com) (free plan is enough).
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql`, run it.
   That creates the tables (all empty), indexes, triggers, row level security,
   the realtime publication and the public `photos` storage bucket.
3. Open **Project Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY` (server only!)

RLS allows the public to **read only**. Every write (upload, comment, reaction,
chat, delete) happens in a route handler with the service role key, so the
browser can never write to the tables or the storage bucket directly.

### 2.2 Environment variables

Copy `.env.example` to `.env.local` and fill it in:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ADMIN_PASSWORD=your-long-password
ADMIN_SESSION_SECRET=optional-extra-secret
NEXT_PUBLIC_SITE_URL=https://your-site.vercel.app
```

`ADMIN_PASSWORD` protects `/admin`. `NEXT_PUBLIC_SITE_URL` is what the QR code
and the Open Graph tags point to.

### 2.3 Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

Without Supabase keys the site still builds and shows the empty state, which is
handy for design work. Uploads need the keys.

### 2.4 Deploy free on Vercel

1. Push the repo to GitHub.
2. Vercel → **Add New → Project** → import the repo.
3. Add the same environment variables in **Settings → Environment Variables**.
4. Deploy. Then set `NEXT_PUBLIC_SITE_URL` to the final domain and redeploy once
   so the QR code and previews use it.

---

## 3. How the team uses it

**Viewing.** Scan the QR from `/qr` → the gallery opens on the photos. Tap a
photo for the lightbox. Swipe or use arrow keys. Pinch or double-tap to zoom.

**Commenting.** Open a photo → "Mga Komento" → type a nickname once (saved in
the browser, also used by chat) → send. Rate limit is one comment per 5 s; the
text limit is 300 characters. A light profanity filter masks common words.
Visitors can delete their own comments (tracked by a browser ID).

**Chatting.** The floating button opens the chat. Realtime runs only while the
panel is open; when closed the app asks for just the unread number every 18 s.

**Uploading.** Go to `/admin`, enter the password, drop as many photos as you
want. The browser resizes each one to three WebP files (24 px blur, 400 px
thumb, 1600 px full) and uploads them with a green progress bar per file. Then
add captions, reorder with the arrows, or delete.

**Moderating.** `/admin` → Moderate tab deletes any comment or chat message.

---

## 4. Performance notes

- First load JavaScript: about **103 KB** shared; lightbox, comments, chat, admin
  and the QR library are separate chunks that download on demand.
- Photos are pre-sized at upload time and served from the Supabase CDN with
  `Cache-Control: immutable`; the page never needs an image optimizer.
- The grid renders 24 photos server-side, then loads more with an
  IntersectionObserver ("Magpakita pa" stays as a manual fallback).
- `navigator.connection` + `saveData` set `data-net="slow"` on `<html>`: no
  stagger animations, no glass blur, thumbnails instead of full images.
- `prefers-reduced-motion` disables all animation. Only `transform` and
  `opacity` are animated.
- Photos carry an inline 24 px blur placeholder and a dominant colour, so the
  layout never jumps while images stream in.
- The service worker caches the shell and every photo already viewed, so a
  second visit is instant and works offline. An "Offline ka ngayon" banner shows
  when the connection drops, and failed comments / chat messages wait in a
  retry queue ("Hindi pa naipapadala - susubukan ulit").

---

## 5. Data model

```
photos     id, caption, storage_prefix, width, height, blur, dominant_color,
           comments_count, sort_order, created_at
comments   id, photo_id -> photos, nickname, text, client_id, created_at
reactions  photo_id -> photos, emoji, count   (primary key: photo_id + emoji)
messages   id, nickname, text, client_id, created_at
```

Indexes: `photos(sort_order desc, created_at desc)`,
`comments(photo_id, created_at desc)`, `comments(created_at desc)`,
`messages(created_at desc)`. A trigger keeps `photos.comments_count` correct.

All four tables are created empty. There is no seed script and no demo content
anywhere in the repo.

---

## 6. Notes

- One admin password, no user accounts. The cookie is HttpOnly, signed with
  `ADMIN_SESSION_SECRET` (or `ADMIN_PASSWORD`), and lasts 30 days.
- Rate limits are per server instance; Postgres constraints are the second wall.
- The PWA icons are generated from `app/icon.svg` by `scripts/make-icons.mjs`,
  which runs on `npm run dev` and `npm run build`, so no PNG is committed.
