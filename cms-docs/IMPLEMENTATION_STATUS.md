# Fuse Radio CMS implementation status

**Last updated:** 2026-12-01  
**Overall:** Local CMS MVP implemented; production integrations remain

## Current state

- The public site is a Next.js Pages Router application with TypeScript and Tailwind CSS.
- Editable content currently lives in `data/site.ts` and is imported directly by pages and the radio player.
- Existing public pages: home, shows, services, advertising packages, and contact.
- The radio site's contact form now submits enquiries to the CMS and shows a delivery result; the CMS inbox stores them in its local JSON store.
- The standalone `fuse-cms` app now contains a dashboard, sign-in, content editing for shows/services/packages/on-air properties, an enquiry inbox, site settings, session-protected API routes, and seeded current content.
- The CMS has an Articles section with a seeded sample story. New articles default to published, accept an optional cover image URL, and appear as the latest feature on the radio homepage and `/articles`; individual story pages render from the CMS API.
- Site settings include editable homepage headline/introduction copy and the displayed navbar phone number; missing values in older local JSON settings are filled from defaults.
- The Fuse Radio logo appears in the admin sidebar and sign-in page. Save feedback uses a transient toast, editorial records can be deleted with confirmation, and the administrator can edit their display name and login email.
- The app persists data to local `.data/cms.json`; the public radio site now reads its public content API and proxies contact enquiries through its own server API.
- The site has a live Shoutcast stream configured in `data/site.ts`.

## Documents created

- `AGENT.md` defines implementation context, migration expectations, and working rules.
- `APICONTRACT.MD` defines the proposed v1 resource shapes, API routes, access rules, validation, and rollout behavior.
- `README.md` documents local setup and the current file-storage limitation.

## Decisions required before provider-specific implementation

- Production hosting/runtime and database provider.
- Production authentication/session approach and secure admin account provisioning; local implementation currently uses one environment-configured administrator.
- Media storage provider and upload constraints.
- Whether enquiry email notifications are required and which delivery provider/address to use.

## Not yet implemented

- Production database schema, migrations, and persistent shared storage. Local JSON seed is present.
- Multiple user accounts and editor roles. Single administrator sign-in is present.
- Complete API parity with the contract, including robust validation, pagination, rate limiting, and audit records. Basic archive workflows are present for editorial records.
- Media upload/storage.
- Email notifications for contact enquiries.
- Production deployment configuration and live integration verification. Set `FUSE_CMS_API_URL` in the radio site's server environment.

The current JSON store is for local development on one persistent instance only. Do not expose it as production persistence on a serverless or multi-instance deployment. Update this file as each item lands, including migration/seed results, verification, and deployment follow-up.

## Verification

- Dependency installation did not complete in this restricted environment, so the Next.js production build and TypeScript check could not run (`next` and the TypeScript compiler files were incomplete in `node_modules`).
