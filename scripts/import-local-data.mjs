import { readFile } from "node:fs/promises";
import path from "node:path";

const envFile = path.join(process.cwd(), ".env.local");
try {
  const contents = await readFile(envFile, "utf8");
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const projectUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!projectUrl || !secret) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in fuse-cms/.env.local first.");
  process.exit(1);
}

const dataPath = path.join(process.cwd(), ".data", "cms.json");
const payload = JSON.parse(await readFile(dataPath, "utf8"));
const response = await fetch(`${projectUrl}/rest/v1/cms_state?on_conflict=id`, {
  method: "POST",
  headers: {
    apikey: secret,
    ...(secret.startsWith("sb_secret_") ? {} : { Authorization: `Bearer ${secret}` }),
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  },
  body: JSON.stringify({ id: "primary", payload, updated_at: new Date().toISOString() }),
});
if (!response.ok) {
  console.error(`Import failed (${response.status}): ${(await response.text()).slice(0, 1000)}`);
  process.exit(1);
}
console.log(`Imported local CMS data to Supabase (${payload.articles?.length ?? 0} articles, ${payload.shows?.length ?? 0} shows).`);
