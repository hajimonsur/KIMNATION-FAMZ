# Kimnation Famz — component-based website starter

A responsive Next.js App Router starter recreated from the supplied Kimnation Famz reference recording. It uses a black / electric-lime / orange visual system and the reference's KWASU (Malete) × Lagos community identity.

## Stack

- Next.js 15 App Router + React 19 + TypeScript
- Tailwind CSS utility setup + custom CSS design system
- Lucide React icons
- Supabase/PostgreSQL planned for authentication, application data, realtime and media storage
- Custom CMS/admin UI built in this project (no Sanity)
- No payment gateway or payment flow is included

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To make a production build:

```bash
npm run build
npm start
```

## Routes

| Route | Purpose |
|---|---|
| `/` | Kimnation Famz homepage and all main landing sections |
| `/community` | Community feed and demo post composer / likes |
| `/face-of-the-week` | Featured dancer, nominees and demo vote interaction |
| `/malete-vs-lagos` | Chapter battle and demo chapter selection |
| `/charts-moves` | Track/move directory, search and level filter |
| `/crew-tour` | Dancer profiles, events and demo booking enquiry |
| `/join` | Demo member registration form |
| `/admin` | Custom CMS dashboard overview |
| `/admin/pages` | Page and homepage content management UI |
| `/admin/members` | Member management UI |
| `/admin/community` | Community moderation UI |
| `/admin/competitions` | Competition management UI |
| `/admin/voting` | Voting management UI |
| `/admin/charts` | Charts & Moves content management UI |
| `/admin/events` | Event management UI |
| `/admin/media` | Media library UI |
| `/admin/settings` | Site settings UI |

## Component-first structure

```text
app/
  layout.tsx                 Root metadata and app shell
  page.tsx                   Homepage composition
  community/page.tsx
  face-of-the-week/page.tsx
  malete-vs-lagos/page.tsx
  charts-moves/page.tsx
  crew-tour/page.tsx
  join/page.tsx
  admin/                     Custom CMS routes
components/
  layout/                    Header, announcement bar, footer, shell
  sections/                  Reusable homepage and feature-page sections
  ui/                        Shared buttons, headings and page intro
  admin/                     Admin shell, dashboard and CMS screens
lib/
  data.ts                    Central mock content data
  utils.ts                   Shared class utility
supabase/
  migrations/                Starter SQL schema
```

Each page composes reusable components. Do not merge the pages into one large component. New sections should be added under `components/sections`, shared interface elements under `components/ui`, and CMS functionality under `components/admin`.

## Mock-data notice

All member names, profiles, chapter scores, vote totals, tracks, event dates, dashboard metrics and booking enquiries are sample/demo data. The forms and interactions demonstrate front-end behaviour only; they do not persist data, send messages, upload files, create accounts or record real votes. Replace sample content with client-approved information before launch.

Some dancer photos are remote Unsplash placeholders. Replace them with Kimnation-approved images and video assets before production. The featured video is a visual placeholder, not a playable source video.

## Supabase integration (next phase)

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Apply `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL editor.
4. Add Supabase browser/server clients and connect the demo forms and admin screens to real queries/actions.
5. Configure Row Level Security policies before enabling any member-generated content, voting, or admin operations.
6. Add Supabase Auth, protected admin routes, role checks, upload policies, moderation and vote constraints.

The current starter intentionally does not ship with credentials, admin bypasses, payment processing or permissive database policies.

## Production items still required

- Supabase project credentials and migration execution
- Real authentication, password reset and chapter/member profile flows
- Admin roles and server-enforced access control
- Persistent CRUD for pages, members, posts, competitions, nominees, votes, events and media
- Real media upload and video hosting decision
- Server-side vote integrity (one vote per eligible account/period, as client decides)
- Content reporting, moderation and privacy/consent rules
- Approved brand assets, dancer releases, copy, dates, official contact information
- Accessibility, SEO metadata, analytics, backups and deployment configuration

## Design reference

Built from the user's supplied OBS recording and the screenshots extracted from it: the desktop header and neon ticker; oversized KIMNATION FAMZ hero; KWASU × Lagos hub selector; Community Feed; Face of the Week; Malete vs Lagos; challenge and Wall of Fame; Charts & Moves; Crew profiles and Campus & City Tour dates; floating Quick Book action.

## Brand identity CMS (Phase 2)

The CMS now includes **Settings & branding** at `/admin/settings`. An authorised admin/editor can upload a replacement Kimnation logo, preview it, add accessible alternative text, and publish it without changing source code.

### One-time Supabase setup

1. Open the Kimnation Supabase project and go to **SQL Editor**.
2. Run `supabase/migrations/0004_brand_identity.sql` after migrations `0001`, `0002`, and `0003` have been applied.
3. Confirm the `site-branding` Storage bucket exists. The migration creates it as a public-read bucket with staff-only upload/update/delete policies.
4. Deploy the updated project. No new environment variables are required; it uses the existing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

The existing bundled image at `public/images/kimnation-logo.png` remains the fallback. A custom logo is stored in Supabase Storage and its active URL is recorded in `public.site_settings` under the `brand_identity` key. The public header, footer and CMS sidebar read the active setting.

Accepted formats: PNG, JPG/JPEG and WebP. Maximum upload size: 5MB. Old logo files are retained so a rollback can be done later.
