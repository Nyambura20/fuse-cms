import type { NextApiRequest, NextApiResponse } from "next";
import { randomUUID } from "node:crypto";
import { isAuthenticated, makeSession, requireAuth, sessionCookie, userConfigured } from "@/lib/auth";
import { readDb, writeDb, type Database } from "@/lib/store";

export const config = { api: { bodyParser: { sizeLimit: "256kb" } } };
const fail = (res: NextApiResponse, status: number, code: string, message: string) => res.status(status).json({ error: { code, message } });
const objectBody = (body: unknown): Record<string, unknown> => body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
function insertAtTop<T extends { sortOrder: number }>(items: T[], item: T) {
  for (const existing of items) existing.sortOrder += 1;
  items.unshift({ ...item, sortOrder: 0 });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  const parts = (req.query.path as string[] | undefined) ?? [];
  const area = parts[0] || "";
  const action = parts[1] || "";
  const id = parts[2] || "";
  if (area === "auth" && action === "login" && req.method === "POST") {
    if (!userConfigured()) return fail(res, 503, "SETUP_REQUIRED", "Set CMS_ADMIN_EMAIL, CMS_ADMIN_PASSWORD, CMS_SESSION_SECRET, SUPABASE_URL and SUPABASE_SECRET_KEY in the environment.");
    const body = objectBody(req.body);
    let account: Database;
    try { account = await readDb(); } catch { return fail(res, 503, "STORAGE_UNAVAILABLE", "CMS storage is unavailable. Check the Supabase project URL, secret key and cms_state table."); }
    const loginEmail = account.adminProfile.email || process.env.CMS_ADMIN_EMAIL || "";
    const valid = String(body.email || "").toLowerCase() === loginEmail.toLowerCase() && String(body.password || "") === process.env.CMS_ADMIN_PASSWORD;
    if (!valid) return fail(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    res.setHeader("Set-Cookie", sessionCookie(makeSession(), 60 * 60 * 12));
    return res.status(200).json({ user: { ...account.adminProfile, role: "admin" } });
  }
  if (area === "auth" && action === "logout" && req.method === "POST") {
    res.setHeader("Set-Cookie", sessionCookie("", 0)); return res.status(204).end();
  }
  if (area === "auth" && action === "session" && req.method === "GET") {
    if (!isAuthenticated(req)) return fail(res, 401, "UNAUTHORIZED", "Sign in to continue.");
    const account = await readDb();
    return res.status(200).json({ user: { ...account.adminProfile, role: "admin" } });
  }

  let db: Database;
  try { db = await readDb(); } catch { return fail(res, 500, "STORAGE_ERROR", "Content storage could not be read."); }
  const publicCollections: Record<string, keyof Pick<Database, "shows" | "services" | "packages" | "properties" | "articles">> = { shows: "shows", services: "services", "sponsorship-packages": "packages", "on-air-properties": "properties", articles: "articles" };
  if (req.method === "GET" && publicCollections[area] && !action) {
    const key = publicCollections[area];
    return res.status(200).json({ data: db[key].filter((item) => item.status === "published").sort((a, b) => a.sortOrder - b.sortOrder) });
  }
  if (req.method === "GET" && area === "shows" && action) {
    const show = db.shows.find((item) => item.slug === action && item.status === "published");
    return show ? res.status(200).json({ data: show }) : fail(res, 404, "NOT_FOUND", "Show not found.");
  }
  if (req.method === "GET" && area === "articles" && action) {
    const article = db.articles.find((item) => item.slug === action && item.status === "published");
    return article ? res.status(200).json({ data: article }) : fail(res, 404, "NOT_FOUND", "Article not found.");
  }
  if (req.method === "GET" && area === "site-settings") return res.status(200).json({ data: db.settings });
  if (req.method === "POST" && area === "contact-enquiries") {
    const body = objectBody(req.body);
    const name = String(body.name || "").trim(); const email = String(body.email || "").trim(); const message = String(body.message || "").trim();
    if (name.length < 1 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || message.length < 3 || message.length > 5000) return fail(res, 422, "VALIDATION_ERROR", "Enter a name, valid email and message up to 5,000 characters.");
    db.enquiries.unshift({ id: randomUUID(), name, email, message, status: "new", createdAt: new Date().toISOString() });
    await writeDb(db); return res.status(201).json({ data: { id: db.enquiries[0].id, message: "Enquiry received" } });
  }

  if (!requireAuth(req, res)) return;
  const adminKey = area === "admin" ? action : undefined;
  const collectionMap: Record<string, "shows" | "services" | "packages" | "properties" | "articles" | "enquiries"> = { shows: "shows", services: "services", "sponsorship-packages": "packages", "on-air-properties": "properties", articles: "articles", "contact-enquiries": "enquiries" };
  if (area === "admin" && adminKey === "profile") {
    if (req.method === "GET") return res.status(200).json({ data: db.adminProfile });
    if (req.method === "PATCH") {
      const body = objectBody(req.body); const name = String(body.name || "").trim(); const email = String(body.email || "").trim();
      if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail(res, 422, "VALIDATION_ERROR", "Enter a name and valid email address.");
      db.adminProfile = { name, email }; await writeDb(db); return res.status(200).json({ data: db.adminProfile });
    }
  }
  if (area === "admin" && adminKey === "site-settings") {
    if (req.method === "GET") return res.status(200).json({ data: db.settings });
    if (req.method === "PATCH") {
      const body = objectBody(req.body); const proposed = { ...db.settings, ...body } as Database["settings"];
      if (!proposed.contact?.email || !proposed.streamUrl?.startsWith("https://") || !proposed.home?.heroTitle?.trim() || typeof proposed.home?.intro !== "string") return fail(res, 422, "VALIDATION_ERROR", "Provide a homepage headline and introduction, contact email, and HTTPS stream URL.");
      db.settings = proposed; await writeDb(db); return res.status(200).json({ data: db.settings });
    }
  }
  if (area !== "admin" || !adminKey || !collectionMap[adminKey]) return fail(res, 404, "NOT_FOUND", "This API route does not exist.");
  const key = collectionMap[adminKey];
  if (!id && req.method === "GET") return res.status(200).json({ data: key === "enquiries" ? db[key] : [...db[key]].sort((a, b) => a.sortOrder - b.sortOrder) });
  if (!id && req.method === "POST") {
    const body = objectBody(req.body);
    if (key === "enquiries") return fail(res, 405, "METHOD_NOT_ALLOWED", "Enquiries are created through the public contact endpoint.");
    const name = String(body.name || body.title || "").trim();
    if (!name) return fail(res, 422, "VALIDATION_ERROR", "A title or name is required.");
    if (key === "shows") {
      const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
      if (db.shows.some((x) => x.slug === slug)) return fail(res, 409, "SLUG_TAKEN", "That show URL is already in use.");
      const item = { id: randomUUID(), slug, name, tagline: String(body.tagline || ""), description: String(body.description || ""), schedule: String(body.schedule || ""), accent: String(body.accent || "red-orange"), status: body.status === "draft" ? "draft" as const : "published" as const, sortOrder: 0 };
      insertAtTop(db.shows, item); await writeDb(db); return res.status(201).json({ data: item });
    }
    if (key === "services") {
      const item = { id: randomUUID(), title: name, short: String(body.short || name), description: String(body.description || ""), status: body.status === "draft" ? "draft" as const : "published" as const, sortOrder: 0 };
      insertAtTop(db.services, item); await writeDb(db); return res.status(201).json({ data: item });
    }
    if (key === "properties") {
      const item = { id: randomUUID(), name, status: body.status === "draft" ? "draft" as const : "published" as const, sortOrder: 0 };
      insertAtTop(db.properties, item); await writeDb(db); return res.status(201).json({ data: item });
    }
    if (key === "articles") {
      const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
      const excerpt = String(body.excerpt || "").trim(); const articleBody = String(body.body || "").trim();
      if (db.articles.some((article) => article.slug === slug)) return fail(res, 409, "SLUG_TAKEN", "That article URL is already in use.");
      if (!slug || !excerpt || !articleBody) return fail(res, 422, "VALIDATION_ERROR", "Add a URL slug, short summary and article text.");
      const now = new Date().toISOString();
      const item = { id: randomUUID(), slug, title: name, excerpt, body: articleBody, imageUrl: String(body.imageUrl || ""), author: String(body.author || "Fuse Radio"), category: String(body.category || "News"), status: body.status === "draft" ? "draft" as const : "published" as const, sortOrder: 0, createdAt: now, updatedAt: now };
      insertAtTop(db.articles, item); await writeDb(db); return res.status(201).json({ data: item });
    }
    const item = { id: randomUUID(), name, price: String(body.price || "0"), currency: "KES", period: String(body.period || "per week"), features: Array.isArray(body.features) ? body.features.map(String) : [], featured: Boolean(body.featured), status: body.status === "draft" ? "draft" as const : "published" as const, sortOrder: 0 };
    insertAtTop(db.packages, item); await writeDb(db); return res.status(201).json({ data: item });
  }
  if (id && (req.method === "PATCH" || req.method === "DELETE" || (req.method === "POST" && parts[3] === "archive"))) {
    const index = db[key].findIndex((item) => item.id === id);
    if (index < 0) return fail(res, 404, "NOT_FOUND", "Content not found.");
    if (req.method === "DELETE") {
      if (key === "enquiries") return fail(res, 405, "METHOD_NOT_ALLOWED", "Enquiries cannot be deleted from this endpoint.");
      db[key].splice(index, 1); await writeDb(db); return res.status(204).end();
    }
    if (req.method === "POST" && parts[3] === "archive") {
      if (key === "enquiries") return fail(res, 405, "METHOD_NOT_ALLOWED", "Enquiries cannot be archived here.");
      db[key][index] = { ...db[key][index], status: "archived" } as never;
      await writeDb(db); return res.status(200).json({ data: db[key][index] });
    }
    const body = objectBody(req.body);
    if (key === "enquiries") {
      const current = db.enquiries[index];
      db.enquiries[index] = { ...current, status: (["new", "in_progress", "resolved", "spam"].includes(String(body.status)) ? body.status : current.status) as typeof current.status };
    } else {
      const current = db[key][index] as unknown as Record<string, unknown>;
      const update = key === "articles" ? { ...body, updatedAt: new Date().toISOString() } : body;
      db[key][index] = { ...current, ...update, id: current.id } as never;
    }
    await writeDb(db); return res.status(200).json({ data: db[key][index] });
  }
  if (req.method !== "GET" && req.method !== "POST" && req.method !== "PATCH" && req.method !== "DELETE") res.setHeader("Allow", "GET, POST, PATCH, DELETE");
  return fail(res, 405, "METHOD_NOT_ALLOWED", "This method is not available for the route.");
}
