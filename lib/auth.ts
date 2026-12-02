import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";

const cookieName = "fuse_cms_session";
const secret = () => process.env.CMS_SESSION_SECRET || (process.env.NODE_ENV === "development" ? "local-development-secret-change-before-deploying" : "");
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("base64url"); }
export function sessionCookie(value: string, maxAge: number) {
  return `${cookieName}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}
export function makeSession() {
  const payload = Buffer.from(JSON.stringify({ sub: "admin", exp: Date.now() + 1000 * 60 * 60 * 12 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export function isAuthenticated(req: NextApiRequest) {
  const token = req.cookies[cookieName];
  if (!token || !secret()) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  const a = Buffer.from(signature); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now(); } catch { return false; }
}

export function requireAuth(req: NextApiRequest, res: NextApiResponse) {
  if (isAuthenticated(req)) return true;
  res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Sign in to continue." } });
  return false;
}

export function userConfigured() {
  const storageConfigured = process.env.NODE_ENV !== "production" || Boolean(process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
  return Boolean(process.env.CMS_ADMIN_EMAIL && process.env.CMS_ADMIN_PASSWORD && secret() && storageConfigured);
}
