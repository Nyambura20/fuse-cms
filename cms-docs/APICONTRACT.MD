# Fuse Radio CMS API contract

**Status:** Proposed v1 contract. The current site has no API, database, or authentication package. Confirm the deployment target and provider choices before implementation; the resource shapes and behavior below are the application contract and should remain provider-independent.

## Conventions

- Base path: `/api/v1`.
- JSON request and response bodies use UTF-8 and `application/json`, except successful deletes, which return `204 No Content`.
- Timestamps are ISO 8601 UTC strings. IDs are opaque strings and must not be interpreted by clients.
- Public endpoints return published, non-archived content only. Admin endpoints require a valid server-managed session; admin credentials and session tokens are never accepted in query parameters.
- Unauthenticated requests to admin routes return `401`; authenticated users without the required role receive `403`.
- List responses use `data` plus `pagination`. Default page size is 20, maximum is 100. Invalid pagination or filters return `400`.
- Errors use `{ "error": { "code": "...", "message": "...", "fields"?: { "field": "reason" } } }`. Do not include stack traces or secrets.
- Create/update validation failures return `422`; missing resources return `404`; slug conflicts return `409`; unexpected server failures return `500`.
- Admin mutations record actor and timestamp. Publishing and archiving are explicit state transitions; a draft must never appear in public reads.

## Authentication and roles

`GET /auth/session` returns the current user or `401`. `POST /auth/login` accepts `{ "email": string, "password": string }`, establishes a secure, HttpOnly, SameSite session cookie, and returns `{ "user": AdminUser }`. `POST /auth/logout` clears the session and returns `204`.

V1 roles:

- `admin`: manage users and all content, publish/archive content, manage settings, and review enquiries.
- `editor`: create and update content, publish/archive editorial content, and review/respond to enquiries. Cannot manage users or security settings.

`AdminUser` is `{ "id": string, "name": string, "email": string, "role": "admin" | "editor" }`. Passwords are never returned. Login rate limiting and CSRF protection for cookie-authenticated mutations are required implementation concerns.

## Resource schemas

All editable resources include `id`, `createdAt`, `updatedAt`, `status` (`draft` or `published`), and `sortOrder` where ordering is relevant. Admin responses may also include `createdBy` and `updatedBy` IDs. Public responses omit internal actor fields.

### Show

```json
{
  "id": "opaque-id",
  "slug": "the-morning-inspiration",
  "name": "The Morning Inspiration",
  "tagline": "Start your day plugged in",
  "description": "Positive energy and the freshest wake-up mix.",
  "schedule": null,
  "accent": "amber-red",
  "image": { "url": "/images/show.jpg", "alt": "Show artwork" },
  "sortOrder": 0,
  "status": "published",
  "createdAt": "2026-01-01T00:00:00Z",
  "updatedAt": "2026-01-01T00:00:00Z"
}
```

`slug`, `name`, `tagline`, `description`, `accent`, and `status` are required; `schedule` and `image` are nullable. Slugs are lowercase URL-safe unique identifiers. `accent` is a validated token mapped to frontend styles, not arbitrary CSS or Tailwind input. The current `vibe` strings in `data/site.ts` should map to approved accent tokens during seeding.

### Service

Fields: `id`, `title`, `short`, `description`, `sortOrder`, `status`, timestamps. `title`, `short`, and `description` are required. Preserve current service text during initial migration.

### Sponsorship package

Fields: `id`, `name`, `price`, `currency`, `period`, `features: string[]`, `featured: boolean`, `sortOrder`, `status`, timestamps. `price` is a non-negative decimal string and `currency` is an ISO currency code (seed existing KSH values as `KES`). `features` is ordered and each item is plain text.

### On-air property

Fields: `id`, `name`, `sortOrder`, `status`, timestamps. `name` is required. Initial records come from `ON_AIR_PROPERTIES`.

### Article

Fields: `id`, `slug`, `title`, `excerpt`, `body`, optional `imageUrl`, `author`, `category`, `sortOrder`, `status`, `createdAt`, and `updatedAt`. The slug, title, excerpt, and body are required. Article body is plain text with blank lines between paragraphs; clients render it as text rather than executable HTML. The latest published article is promoted automatically as the feature story on the public home and Articles pages. New articles default to published in the CMS; choose Draft to keep one private. `imageUrl` is an optional public image URL used as the article cover.

### Site settings

Singleton resource with `id`, `taglines: { main, secondary, feel }`, `contact: { email, phone, phoneIntl, website }`, `streamUrl`, `updatedAt`. Validate `streamUrl` as HTTPS and allow only approved audio stream URLs. Public reads expose the configured values; writes require admin role. Never place credentials in settings.

### Contact enquiry

Public submission fields: `name`, `email`, `message`. Admin fields: `id`, those submission fields, `status` (`new`, `in_progress`, `resolved`, `spam`), `createdAt`, `updatedAt`, optional `internalNote`, optional `resolvedAt`. Public callers cannot set status, notes, or timestamps. Do not expose enquiry reads publicly.

## Public endpoints

- `GET /shows?limit=&cursor=` — published shows ordered by `sortOrder`, then name.
- `GET /shows/{slug}` — one published show; `404` for draft, archived, or unknown slug.
- `GET /services` — published services ordered by `sortOrder`.
- `GET /sponsorship-packages` — published packages ordered by `sortOrder`.
- `GET /on-air-properties` — published properties ordered by `sortOrder`.
- `GET /articles` — published articles ordered by `sortOrder`.
- `GET /articles/{slug}` — one published article; drafts, archived, or unknown slugs return `404`.
- `GET /site-settings` — public site settings, excluding internal metadata.
- `POST /contact-enquiries` — creates an enquiry and returns `201 { "data": { "id": "...", "message": "Enquiry received" } }`. Validate fields, rate limit, reject oversized bodies, and apply spam protection. Never echo the submitted message in an error response.

Public list shape: `{ "data": [/* resource */], "pagination": { "limit": 20, "nextCursor": null } }`. Public records marked draft or archived are never included.

## Admin endpoints

Every route below requires a session. Collections support `GET` and `POST`; item routes support `GET`, `PATCH`, and archive via `POST /{id}/archive`. Create requests return `201`; update requests return `200`. Mutations accept only editable fields and ignore/reject server-managed fields.

- `/admin/shows` and `/admin/shows/{id}`
- `/admin/services` and `/admin/services/{id}`
- `/admin/sponsorship-packages` and `/admin/sponsorship-packages/{id}`
- `/admin/on-air-properties` and `/admin/on-air-properties/{id}`
- `/admin/articles` and `/admin/articles/{id}`
- `/admin/contact-enquiries` and `/admin/contact-enquiries/{id}`
- `/admin/site-settings` (singleton; `GET` and `PATCH`)
- `/admin/profile` (`GET` and `PATCH` for the signed-in administrator's display name and email)

Admin collection queries support `status`, `q` (bounded text search), `limit`, `cursor`, and documented stable sorting. Enquiry collections additionally support status and created date filters. `PATCH` is partial; omitted fields remain unchanged. Slug uniqueness is enforced across active records. Archiving removes an item from public reads while retaining its admin record and historical references. Editorial records can also be permanently deleted through authenticated `DELETE /admin/{collection}/{id}` after an explicit confirmation in the admin UI; enquiries do not expose hard deletion.

Enquiry `PATCH` may update `status` and `internalNote` only. Enquiries have no public update or delete route. User management endpoints are out of v1 scope and must not be inferred from the role definitions.

## Media

Media upload transport depends on the selected storage provider. The admin API may expose a protected upload initiation endpoint after that decision. Uploaded files must be image formats supported by the frontend, size-limited, scanned/validated server-side, and returned as `{ "url": string, "alt": string }`. Do not accept arbitrary remote URLs as uploaded media; if remote image references are allowed, restrict them to an approved host allowlist.

## Example requests

Create a draft show:

```http
POST /api/v1/admin/shows
Content-Type: application/json
Cookie: session=...
```

```json
{
  "slug": "weekend-vibes",
  "name": "Weekend Vibes",
  "tagline": "Your weekend soundtrack",
  "description": "Music and conversation for the weekend.",
  "schedule": "Saturdays at 6 PM",
  "accent": "red-orange",
  "status": "draft",
  "sortOrder": 10
}
```

Submit a public enquiry:

```http
POST /api/v1/contact-enquiries
Content-Type: application/json
```

```json
{
  "name": "Amina",
  "email": "amina@example.com",
  "message": "I would like to discuss a sponsorship."
}
```

## Compatibility and rollout

The initial seed must preserve values from `data/site.ts`: the current Shoutcast URL, contact details, taglines, all nine shows, six services, three packages, and seven on-air properties. During cutover, public pages should consume the public API through a server-side data layer with a controlled fallback to seeded content. Keep current routes stable. Publish the API only after authentication and public/private response boundaries are in place.
