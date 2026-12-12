# Daybook

**Live:** [statsip.com](https://www.statsip.com) · [Vercel mirror](https://daybook-sage-tau.vercel.app) · ▶ [Watch the 1-minute demo reel](https://www.instagram.com/reels/DgOoQKqS_c6/)

A minimal, installable web app (PWA) for tasks, ideas, saved reels, and learning goals with hours tracking, synced live across Windows, Mac, iPhone, iPad, and Android. Runs entirely on free tiers (Supabase + Vercel/Cloudflare Pages).

## Features (Phase 1)

- **Tasks**: checkbox on the left, completed tasks get a strike-through. Today / Overdue / Upcoming. The remaining count shows on the app icon badge where supported.
- **Ideas**: quick capture; `→` turns an idea into a task for today.
- **Reels**: save any reel or video link with a note. On Android, share straight from Instagram into Daybook.
- **Learning**: skills with a weekly or monthly hours target, progress bar, one-tap `+30m` / `+1h` logging, and a checklist of topics and links to learn.
- Live sync between devices, automatic light and dark mode.

## 1. Create the free backend (Supabase), about 5 minutes

1. Sign up at <https://supabase.com> → **New project** (free plan).
2. Open **SQL Editor** → paste all of [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
3. **Authentication → Sign In / Providers → Email**: for personal use, turn **off** "Confirm email" (otherwise also set **Authentication → URL Configuration → Site URL** to your deployed URL).
4. **Project Settings → API** (or the **Connect** button): copy the Project URL and the anon / publishable key.

## 2. Run locally

```bash
cp .env.example .env.local   # paste the two values
npm install
npm run dev
```

## 3. Deploy (free) so every device can use it

**Live:** <https://daybook-sage-tau.vercel.app> — every push to `main` on GitHub redeploys automatically.

The public Supabase URL and publishable key for production live in `.env.production` (safe to commit: data is protected by row-level security). To deploy elsewhere: push to GitHub → <https://vercel.com/new> → import → Deploy.
(Cloudflare Pages works the same way: build command `npm run build`, output `dist`.)

## 4. Install on each device

| Device | How |
|---|---|
| iPhone / iPad | Open the URL in **Safari** → Share → **Add to Home Screen** |
| Android | Open in **Chrome** → menu → **Install app** (Daybook then appears in the share sheet) |
| Windows / Mac | Open in **Chrome or Edge** → install icon in the address bar. Optional: pin it to the taskbar or Dock / launch at startup |

### Save reels from Instagram on iPhone (Apple Shortcut)
iOS doesn't let web apps join the share sheet, so use a one-time Shortcut:
1. **Shortcuts** app → **+** → name it *Save to Daybook* → in its settings enable **Show in Share Sheet** and accept **URLs**.
2. Add action **URL**: `https://YOUR-APP-URL/?url=` then insert the **Shortcut Input** variable.
3. Add action **Open URLs**.

Now in Instagram: Share → *Save to Daybook*. (Optionally add an "Ask for Input" step and append `&note=` + its answer.)

## Roadmap

- **Phase 2**: push reminders ("4 tasks left today") at times you choose, using Web Push + a free scheduled job.
- **Phase 3**: home-screen widgets (Scriptable on iPhone/iPad, also shown on the Mac desktop; native widget on Android).
- **Later**: shared lists with other people.
