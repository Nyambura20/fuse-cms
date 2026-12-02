# Fuse Radio CMS implementation guide

## Project context

Fuse Radio is a Next.js Pages Router site using React 19, TypeScript, and Tailwind CSS. The public site currently reads its editable content from `data/site.ts`; pages live in `pages/`, shared presentation is in `components/`, and the live audio player is in `components/RadioPlayer.tsx`. Keep changes compatible with this structure unless a deliberate migration is approved.

The CMS should let authorized staff maintain the public site's editorial content without editing source files. Initial content types are radio shows, agency services, sponsorship packages, on-air sponsorship properties, global site/contact settings, and incoming contact enquiries. The stream player and its audio behavior are operational functionality, not editorial content; keep the existing Shoutcast URL configurable through site settings, but do not proxy or re-encode the stream through the CMS.

## Working rules

- Read `APICONTRACT.MD` before implementing API or data changes. Keep API behavior and types aligned with it.
- Use strict TypeScript, the existing `@/*` path alias, and the established Pages Router conventions.
- Keep public pages usable when CMS data is unavailable. Use seeded/current content as a fallback during migration; never make a public page depend on a successful admin session.
- Preserve existing slugs and public URLs when migrating the current records. A slug change needs a redirect or an explicit content migration.
- Keep presentation choices in the frontend. Do not store Tailwind class strings supplied by CMS editors; expose validated style tokens such as a show accent key and map them to classes in code.
- Validate all request bodies on the server. Normalize and validate slugs, URLs, email addresses, enums, lengths, pagination, and sort parameters.
- Public read endpoints expose published content only. Admin endpoints require an authenticated user and the role stated in the API contract. Never return password hashes, session secrets, or internal audit data to public callers.
- Use soft deletion or archive state for editorial records so accidental deletion does not break old links. Do not hard-delete enquiries through routine UI operations.
- Store uploaded media outside the application bundle in the selected media service; persist stable URLs and metadata. Enforce upload type and size limits and do not trust client-provided filenames.
- Keep secrets in environment variables. Document required variables in a safe example file; never commit credentials or production data.
- Add accessible labels, keyboard support, loading/error states, and confirmation for destructive or publish actions in the admin UI.
- Keep the admin area private from search indexing and ensure authorization is checked server-side on every write.

## Existing content source and migration

`data/site.ts` currently defines `STREAM_URL`, `CONTACT`, `Show`/`SHOWS`, `Service`/`SERVICES`, `SponsorshipPackage`/`PACKAGES`, `ON_AIR_PROPERTIES`, and `TAGLINES`. Treat these as the initial seed and compatibility reference. Migrate existing text and ordering without silently rewriting business claims, prices, or contact details. Preserve the stream URL exactly unless the station supplies a replacement.

Current public routes are `/`, `/shows`, `/services`, `/advertise`, and `/contact`. The radio site now posts contact enquiries to the CMS API through its same-origin proxy and reports success only after persistence. Email notifications remain an optional future addition.

## Build sequence

1. Confirm deployment, database, authentication/session, and media-storage choices before selecting provider-specific packages.
2. Define validated domain types and persistence/migrations, then seed the current `data/site.ts` content idempotently.
3. Implement the API in `APICONTRACT.MD`, including public published reads and authenticated admin writes.
4. Add admin sign-in and content management screens; do not expose admin write actions through public pages.
5. Move public pages to the CMS read layer with a controlled fallback and cache/revalidation behavior.
6. Route contact submissions into persisted enquiries and add an admin inbox.
7. Update this status document as work lands, including migration, verification, and deployment notes.

## Completion expectations

The CMS is complete when an authorized editor can sign in, manage and publish the listed content, review enquiries, and see changes reflected on public pages without a code deploy; public users can read published content and submit enquiries; seeded content and existing public URLs are preserved; and the documented verification steps pass.
