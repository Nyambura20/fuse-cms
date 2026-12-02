# Fuse Radio CMS implementation status

**Last updated:** 2026-12-02
**Overall:** CMS MVP implemented; Supabase production storage is ready for project setup

## Current state

- The public site is a Next.js Pages Router application with TypeScript and Tailwind CSS.
- Editable content currently lives in `data/site.ts` and is imported directly by pages and the radio player.
- Existing public pages: home, shows, services, advertising packages, and contact.
- The radio site's contact form now submits enquiries to the CMS and shows a delivery result; enquiries use the configured CMS storage backend.
- The standalone `fuse-cms` app now contains a dashboard, sign-in, content editing for shows/services/packages/on-air properties, an enquiry inbox, site settings, session-protected API routes, and seeded current content.
- The CMS has an Articles section with a seeded sample story. New articles default to published, accept an optional cover image URL, and appear as the latest feature on the radio homepage and `/articles`; individual story pages render from the CMS API.
- Site settings include editable homepage headline/introduction copy and the displayed navbar phone number; missing values in older local JSON settings are filled from defaults.
- The Fuse Radio logo appears in the admin sidebar and sign-in page. Save feedback uses a transient toast, editorial records can be deleted with confirmation, and the administrator can edit their display name and login email.
- The CMS uses Supabase for production persistence and `.data/cms.json` for local development when Supabase is not configured. The public radio site reads its public content API and proxies contact enquiries through its own server API.
- The site has a live Shoutcast stream configured in `data/site.ts`.

## Documents created

- `AGENT.md` defines implementation context, migration expectations, and working rules.
- `APICONTRACT.MD` defines the implemented v1 resource shapes, API routes, access rules, validation, and rollout behavior.
- `README.md` documents local setup, Supabase setup, data import, and deployment environment variables.

## Decisions required before provider-specific implementation

- Supabase schema and server-side persistent storage integration are implemented. Production still needs a Supabase project, schema setup, environment variables, and initial local-data import.
- Production authentication/session approach and secure admin account provisioning; local implementation currently uses one environment-configured administrator.
- Media storage provider and upload constraints.
- Whether enquiry email notifications are required and which delivery provider/address to use.

## Not yet implemented

- Additional schema migrations beyond the initial `supabase/schema.sql` setup. The initial local JSON import is available as `npm run db:import` and must be run by an operator with Supabase credentials.
- Multiple user accounts and editor roles. Single administrator sign-in is present.
- Complete API parity with the contract, including robust validation, pagination, rate limiting, and audit records. Basic archive workflows are present for editorial records.
- Media upload/storage.
- Email notifications for contact enquiries.
- Production deployment configuration and live integration verification. Set `FUSE_CMS_API_URL` in the radio site's server environment.

Supabase is the production persistence backend. The JSON store is for local development only. Update this file after the hosted database is initialized and local CMS content has been imported.

## Verification

- Dependency installation did not complete in this restricted environment, so the Next.js production build and TypeScript check could not run (`next` and the TypeScript compiler files were incomplete in `node_modules`).
