# Fuse Radio CMS

Standalone content desk for the Fuse Radio website. It includes a small Next.js admin application, a session-protected API, and an initial seed from the existing radio site content.

## Run locally

```sh
npm install
cp .env.example .env.local
```

Set `CMS_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD`, and `CMS_SESSION_SECRET` in `.env.local`, then start the app:

```sh
npm run dev
```

Open `http://localhost:3000`. Without Supabase variables, development uses `.data/cms.json` and seeds it with the existing shows, services, packages, articles, contact details, taglines, and stream URL.

## Supabase database

The CMS uses Supabase in production. It stores the CMS document in the `public.cms_state` table as JSONB; the API talks to Supabase server-side, so the secret key is never sent to a browser or the radio website. Supabase secret keys are sent in the `apikey` header only; a legacy service role JWT is also supported.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. Set `SUPABASE_URL` to the project URL and `SUPABASE_SECRET_KEY` to a server-side secret key in `fuse-cms/.env.local` for local testing. A legacy service role key can be supplied as `SUPABASE_SERVICE_ROLE_KEY` if needed.
4. To copy the current local CMS content into Supabase, run `npm run db:import` from `fuse-cms`. This overwrites the `primary` CMS row, so run it once when initializing the database and again only when you intend to replace the hosted content with your local copy.
5. Start the CMS. Once Supabase is configured, CMS reads and saves use Supabase; the local JSON file is not used.

For Vercel, add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to the CMS project's Environment Variables. Also set `CMS_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD`, and a unique `CMS_SESSION_SECRET`. Add them to Production and Preview if both environments need a working CMS. Do not add the Supabase secret key to the radio website project or expose it with a `NEXT_PUBLIC_` prefix. The radio project only needs `FUSE_CMS_API_URL` set to the deployed CMS API URL, such as `https://your-cms.vercel.app/api/v1`.

## Current scope

- Sign-in using one administrator configured with environment variables.
- Dashboard counts and published show lineup.
- Create, edit, publish, and archive shows, services, sponsorship packages, on-air sponsorship properties, and site settings.
- Create articles with an optional cover image URL. New articles publish immediately by default and appear as the featured story on the public home and Articles pages; choose Draft to keep one hidden.
- Edit the homepage headline, highlighted phrase, intro copy, and the phone number shown in the radio site's navbar.
- Edit the administrator display name and sign-in email from **My profile**; the password remains configured in the environment.
- Permanently delete editorial records after a confirmation prompt.
- Contact enquiry inbox and status updates.
- Public read endpoints and contact form submission endpoint under `/api/v1`.

The CMS API and admin UI are deployed together as a Next.js app. Supabase provides persistent shared content storage for Vercel. Without Supabase configuration, JSON storage is available only in local development. Set a unique, long session secret and strong admin password outside development. Media upload, editor accounts, rate limiting, and email notifications are not included yet. The radio site integration code is in place; production still needs its API URL configured and verified.

## Connect the public radio site

The radio website reads published shows, services, articles, sponsorship packages, on-air properties, taglines, contact details, and stream URL from this app's public API on each server rendered page request. The latest published article is promoted to a feature story on the homepage and Articles page. Set `FUSE_CMS_API_URL` in the radio website's server environment to this app's API root, for example `https://cms.example.com/api/v1`. The radio app proxies contact submissions through its own `/api/cms/contact-enquiries` route, so the CMS does not need browser CORS access. If the CMS is unavailable, public content pages fall back to seeded content in `fuse-radio/data/site.ts` and the sample story in `fuse-radio/lib/cms.ts`.

For local development, run the CMS on port 3001 (`PORT=3001 npm run dev`), then set `FUSE_CMS_API_URL=http://localhost:3001/api/v1` in `fuse-radio/.env.local` and restart the radio app. Run the public site separately from `fuse-radio`.

See [`cms-docs/APICONTRACT.MD`](cms-docs/APICONTRACT.MD) for the API shape and [`cms-docs/IMPLEMENTATION_STATUS.md`](cms-docs/IMPLEMENTATION_STATUS.md) for current gaps.
