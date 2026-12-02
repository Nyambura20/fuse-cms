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

Open `http://localhost:3000`. The first API read seeds `.data/cms.json` with the existing nine shows, six agency services, three sponsorship packages, contact details, taglines, and stream URL. This file is local content storage; back it up before removing it.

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

The CMS is currently a single-instance development implementation. `.data/cms.json` requires a persistent writable disk and is not suitable as shared or serverless production storage. Replace the file store with the production database before running multiple instances or deploying to an ephemeral filesystem. Set a unique, long session secret and strong admin password outside development. Media upload, editor accounts, rate limiting, and email notifications are not included yet. The radio site integration code is in place; production still needs its API URL configured and verified.

## Connect the public radio site

The radio website reads published shows, services, articles, sponsorship packages, on-air properties, taglines, contact details, and stream URL from this app's public API on each server rendered page request. The latest published article is promoted to a feature story on the homepage and Articles page. Set `FUSE_CMS_API_URL` in the radio website's server environment to this app's API root, for example `https://cms.example.com/api/v1`. The radio app proxies contact submissions through its own `/api/cms/contact-enquiries` route, so the CMS does not need browser CORS access. If the CMS is unavailable, public content pages fall back to seeded content in `fuse-radio/data/site.ts` and the sample story in `fuse-radio/lib/cms.ts`.

For local development, run the CMS on port 3001 (`PORT=3001 npm run dev`), then set `FUSE_CMS_API_URL=http://localhost:3001/api/v1` in `fuse-radio/.env.local` and restart the radio app. Run the public site separately from `fuse-radio`.

See [`cms-docs/APICONTRACT.MD`](cms-docs/APICONTRACT.MD) for the API shape and [`cms-docs/IMPLEMENTATION_STATUS.md`](cms-docs/IMPLEMENTATION_STATUS.md) for current gaps.
