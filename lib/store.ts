import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type Status = "draft" | "published" | "archived";
export type Show = { id: string; slug: string; name: string; tagline: string; description: string; schedule: string; accent: string; status: Status; sortOrder: number };
export type Service = { id: string; title: string; short: string; description: string; status: Status; sortOrder: number };
export type Package = { id: string; name: string; price: string; currency: string; period: string; features: string[]; featured: boolean; status: Status; sortOrder: number };
export type Property = { id: string; name: string; status: Status; sortOrder: number };
export type Article = { id: string; slug: string; title: string; excerpt: string; body: string; imageUrl?: string; author: string; category: string; status: Status; sortOrder: number; createdAt: string; updatedAt: string };
export type Enquiry = { id: string; name: string; email: string; message: string; status: "new" | "in_progress" | "resolved" | "spam"; createdAt: string };
export type Settings = { taglines: { main: string; secondary: string; feel: string }; home: { heroTitle: string; heroAccent: string; intro: string }; contact: { email: string; phone: string; phoneIntl: string; website: string }; streamUrl: string };
export type AdminProfile = { name: string; email: string };
export type Database = { shows: Show[]; services: Service[]; packages: Package[]; properties: Property[]; articles: Article[]; enquiries: Enquiry[]; settings: Settings; adminProfile: AdminProfile };

const dbPath = path.join(process.cwd(), ".data", "cms.json");
const supabaseUrl = () => process.env.SUPABASE_URL?.replace(/\/$/, "");
const supabaseKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const usesSupabase = () => Boolean(supabaseUrl() && supabaseKey());
const streamUrl = "https://s1.free-shoutcast.com/stream/18422/;stream.mp3?37a74b";
const seed: Database = {
  shows: [
    ["the-morning-inspiration", "The Morning Inspiration", "Start your day plugged in", "Positive energy, motivation and the freshest wake-up mix to power your morning across Africa.", "", "amber-red"],
    ["fuse-radio-top-10-at-10", "Fuse Radio Top 10 At 10", "The countdown that counts", "Not just the ultimate countdown of the 10 biggest hits in Africa — it's a playlist of all your favorite jams! The music you stream, request and love!", "Every day at 10", "red-rose"],
    ["chill-nation", "Chill Nation", "Slow it down, feel it deep", "The ultimate playlist to date night. Just you, bae & all your favorite love songs.", "Weekdays from 9 PM", "teal-cyan"],
    ["fuse-reload", "Fuse Reload", "Recharge the frequency", "Your essential guide to all the brand new music. Tune in, turn it up & tell us your favorite new jam!", "Weekdays from 7 PM", "orange-red"],
    ["soul-train-to-mzansi", "Soul Train To Mzansi", "All aboard to the south", "Amapiano, Afro-house and the sounds of South Africa on a one-way soul train to Mzansi.", "", "yellow-orange"],
    ["fuse-retro", "Fuse Retro", "Classics never die", "Golden-era African classics and timeless throwbacks that shaped the sound of a continent.", "", "fuchsia-purple"],
    ["fuse-reggae-slam", "Fuse Reggae Slam", "When it hits, you feel no pain!", "Unwind your weekend with the biggest reggae & dancehall hits from across the globe!", "Weekends", "green-emerald"],
    ["fuse-radio-block-party", "Fuse Radio Block Party", "The street is the venue", "If you've made it to the weekend, then just know your weekend is about to be made on the Fuse Radio Block Party.", "Every Friday & Saturday from 7 PM", "sky-blue"],
    ["the-urban-gospel-connect", "The Urban Gospel Connect", "with Tommy Owiti", "Uplifting urban gospel connecting faith and culture, hosted by Tommy Owiti.", "", "violet-indigo"],
  ].map(([slug, name, tagline, description, schedule, accent], i) => ({ id: slug, slug, name, tagline, description, schedule, accent, status: "published", sortOrder: i } as Show)),
  services: [
    ["Radio Programming, Concepts & Copy Writing", "Radio Programming", "We are creative storytellers who believe in creating authentic, captivating and compelling content that resonates with your audience — one line at a time. Our strategic approach explores your campaign goals, provides insight into your target audience and formulates innovative concepts that speak directly to them."],
    ["Podcast Branding, Intros & Editing", "Podcasting", "State-of-the-art podcast studios for brands and individuals shaping a better world through conversations. Great sounding podcast intros and jingles, royalty-free music, plus full podcast editing and production for both audio and video podcasts."],
    ["Branding & Production", "Branding", "Quick turn-around design plus production of branding material. From standard pull-up banners to fully custom branding, we deliver under tight deadlines without compromising quality — backed by a database of reliable suppliers."],
    ["Brand Activations", "Activations", "We don't look at your consumers as passive receivers of messages. Our trained brand ambassadors and experienced road-show teams get your brand to the ground and create real interaction between your clients and your products."],
    ["Media Buying", "Media Buying", "Proficient in media buying and negotiating, we strive for maximum impact irrespective of budget. Every campaign is tracked and analysed, with clear ROI reports stating the reach and impact of each campaign against the budget."],
    ["Voice Overs, Jingles & Custom Audio", "Custom Audio", "With a team of high expertise we support podcasters, DJs, radio stations and businesses with custom voice overs, jingles, royalty-free music and custom audio requirements for video."],
  ].map(([title, short, description], i) => ({ id: `service-${i + 1}`, title, short, description, status: "published", sortOrder: i } as Service)),
  packages: [
    { id: "property-sponsorship", name: "Property Sponsorship", price: "25000", currency: "KES", period: "per week", features: ["6 opening & closing tags per day", "6 ads per day", "Website post", "Social media post"], featured: false, status: "published", sortOrder: 0 },
    { id: "show-activation", name: "Show Activation", price: "50000", currency: "KES", period: "per week", features: ["3 mentions per show", "6 ads per day", "Social media post", "Website post"], featured: true, status: "published", sortOrder: 1 },
    { id: "on-ground-activation", name: "On-Ground Activation", price: "150000", currency: "KES", period: "per week", features: ["Venue branding", "In-event activation", "Social media activation", "Website post"], featured: false, status: "published", sortOrder: 2 },
  ],
  properties: ["Time Checks", "Frequency Checks", "News", "Song of The Hour", "Weather Report", "Traffic Updates", "Keja Hunt"].map((name, i) => ({ id: `property-${i + 1}`, name, status: "published", sortOrder: i })),
  articles: [
    { id: "demo-finding-next-big-sound", slug: "demo-finding-next-big-sound", title: "Demo: Finding the Next Big Sound", excerpt: "A sample music feature to preview how a new article appears across the homepage and article pages.", body: "This demo shows how a music feature can introduce a sound, artist or release to Fuse Radio readers. The copy is placeholder text for checking the article layout.\n\nReplace it with the approved article before using this as a real publication.", imageUrl: "/images/retro-radio.jpg", author: "Fuse Radio", category: "Music", status: "published", sortOrder: 0, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
    { id: "demo-voices-behind-mic", slug: "demo-voices-behind-mic", title: "Demo: Voices Behind the Mic", excerpt: "Preview an interview-style article layout with a cover image, introduction and full article text.", body: "This sample is a placeholder for an interview or behind-the-scenes feature. It demonstrates how the CMS summary leads into the complete article page.\n\nReplace this text with an approved interview and real quotes before publishing a real article.", imageUrl: "/images/feels-good.jpg", author: "Fuse Radio", category: "Station life", status: "published", sortOrder: 1, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
    { id: "demo-community-tunes-in", slug: "demo-community-tunes-in", title: "Demo: A Community That Tunes In", excerpt: "A sample community article showing another category and image in the article feed.", body: "This demo article can stand in for a community update, event recap or listener feature. The text is intentionally marked as sample copy so it is not mistaken for a real report.\n\nUse the CMS edit screen to replace the title, summary, image and article text.", imageUrl: "/images/african-hits.jpg", author: "Fuse Radio", category: "Community", status: "published", sortOrder: 2, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
    { id: "sanaa-shambaa-preview", slug: "sanaa-shambaa-preview", title: "Sanaa Shambaa: Article Preview", excerpt: "A sample article entry to preview how a newly published article appears on the Fuse Radio website.", body: "This is sample preview copy, not the original Sanaa Shambaa article. It demonstrates how an article created in the CMS appears in the featured article section and on its own page.\n\nReplace this text with the original article once its content is available to import.", imageUrl: "/images/african-hits.jpg", author: "Fuse Radio", category: "Sample", status: "published", sortOrder: 3, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
    { id: "welcome-to-fuse-radio-stories", slug: "welcome-to-fuse-radio-stories", title: "Welcome to Fuse Radio Articles", excerpt: "A new place for music, culture and articles from across the Fuse Radio community.", body: "Welcome to Fuse Radio Articles — a space for the music, people and ideas shaping our sound.\n\nWe’ll share station updates, artist features, fresh releases and moments from the communities that keep us tuned in.\n\nThis sample article was added so you can preview how a published article appears on the Fuse Radio website. Create or edit an article in the CMS to make it your own.", author: "Fuse Radio", category: "Station news", status: "published", sortOrder: 4, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
  ],
  enquiries: [],
  adminProfile: { name: "Fuse Radio Admin", email: process.env.CMS_ADMIN_EMAIL || "admin@fuseradio.co.ke" },
  settings: { taglines: { main: "Home of African Hits", secondary: "Your Radio... Your Music!", feel: "Where It Always Feels Good" }, home: { heroTitle: "Home of African Hits", heroAccent: "African", intro: "Your Radio... Your Music! From Afrobeats to Amapiano, gospel to reggae — Fuse Radio is where it always feels good." }, contact: { email: "fuseradiokenya@gmail.com", phone: "0726347034", phoneIntl: "+254726347034", website: "fuseradio.co.ke" }, streamUrl },
};

function withSeed(stored: Partial<Database> = {}): Database {
  return {
      ...structuredClone(seed), ...stored,
      properties: stored.properties || structuredClone(seed.properties),
      articles: stored.articles || structuredClone(seed.articles),
      adminProfile: { ...seed.adminProfile, ...stored.adminProfile },
      settings: {
        ...seed.settings, ...stored.settings,
        taglines: { ...seed.settings.taglines, ...stored.settings?.taglines },
        home: { ...seed.settings.home, ...stored.settings?.home },
        contact: { ...seed.settings.contact, ...stored.settings?.contact },
      },
    } as Database;
}

async function supabaseRequest(pathname: string, init: RequestInit = {}) {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) throw new Error("Supabase storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  const response = await fetch(`${url}/rest/v1/${pathname}`, {
    ...init,
    headers: {
      apikey: key,
      ...(key.startsWith("sb_secret_") ? {} : { Authorization: `Bearer ${key}` }),
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Supabase storage request failed (${response.status}): ${detail.slice(0, 500)}`);
  }
  return response;
}

export async function readDb(): Promise<Database> {
  if (usesSupabase()) {
    const response = await supabaseRequest("cms_state?select=payload&id=eq.primary&limit=1");
    const rows = await response.json() as Array<{ payload?: Partial<Database> }>;
    if (rows[0]?.payload) return withSeed(rows[0].payload);
    const initial = withSeed();
    await writeDb(initial);
    return initial;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Persistent storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  try {
    const stored = JSON.parse(await readFile(dbPath, "utf8")) as Partial<Database>;
    return withSeed(stored);
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await mkdir(path.dirname(dbPath), { recursive: true });
    await writeFile(dbPath, JSON.stringify(seed, null, 2));
    return structuredClone(seed);
  }
}

export async function writeDb(db: Database) {
  if (usesSupabase()) {
    await supabaseRequest("cms_state?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: "primary", payload: db, updated_at: new Date().toISOString() }),
    });
    return;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Persistent storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  await mkdir(path.dirname(dbPath), { recursive: true });
  const temp = `${dbPath}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(db, null, 2), { mode: 0o600 });
  const { rename } = await import("node:fs/promises");
  await rename(temp, dbPath);
}
