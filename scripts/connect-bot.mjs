// Runs after every Vercel production build: points Telegram at /api/bot (with the secret) and sends the
// command menu, so the bot works with no server and no manual step. Never fails the build.
import { readFileSync } from "node:fs";

const env = (k) => { const v = (process.env[k] || "").trim(); return v === "CHANGE_ME" ? "" : v; };
const log = (...a) => console.log("[connect-bot]", ...a);

async function main() {
  if (process.env.VERCEL_ENV !== "production") return log("skipped: not a production build");
  const token = env("TELEGRAM_BOT_TOKEN"), secret = env("TELEGRAM_WEBHOOK_SECRET"), host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const repo = env("GITHUB_REPO") || "arieli88/Shortcut-hub-files", branch = env("GITHUB_BRANCH") || "data", gh = env("GITHUB_TOKEN");

  // GitHub: can the site write to the data repo?
  if (gh) {
    const r = await fetch(`https://api.github.com/repos/${repo}`, { headers: { Authorization: `Bearer ${gh}` } });
    const j = await r.json();
    // permissions.push is the account's right, not the token's: a fine-grained token can still be read-only
    log("GitHub:", r.ok ? "token can read the repo (writing needs Contents: Read and write, checked on the first save)" : `token rejected (${r.status})`);
  } else log("GitHub: GITHUB_TOKEN not set");

  if (!token || !secret || !host) return log("bot: skipped, missing", [!token && "TELEGRAM_BOT_TOKEN", !secret && "TELEGRAM_WEBHOOK_SECRET", !host && "production URL"].filter(Boolean).join(", "));
  const tg = async (m, body) => { const j = await (await fetch(`https://api.telegram.org/bot${token}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json(); if (!j.ok) throw new Error(`${m}: ${j.description}`); return j.result; };

  const url = `https://${host}/api/bot`;
  await tg("setWebhook", { url, secret_token: secret, allowed_updates: ["message", "callback_query"] });
  log("bot: webhook ->", url);

  // menu: fixed commands + categories (from the data branch, else the starting data)
  let cats = null;
  if (gh) {
    const r = await fetch(`https://api.github.com/repos/${repo}/contents/data/categories.json?ref=${branch}`, { headers: { Authorization: `Bearer ${gh}`, Accept: "application/vnd.github.raw+json" } });
    if (r.ok) cats = await r.json();
  }
  cats ||= JSON.parse(readFileSync(new URL("../lib/seed.json", import.meta.url), "utf8")).cats;
  // keep in step with FIXED_CMDS in lib/types.ts
  const fixed = [["start", "פתיחה ועזרה"], ["add", "הוספת פריט: /add קטגוריה כותרת | תוכן | קישור"], ["search", "חיפוש בכל המאגר"], ["delete", "מחיקת פריט לפי מספר"], ["help", "רשימת הפקודות"]];
  await tg("setMyCommands", { commands: [...fixed, ...Object.entries(cats)].map(([command, description]) => ({ command, description: String(description).slice(0, 256) })) });
  log("bot: menu sent,", fixed.length + Object.keys(cats).length, "commands");
}

main().catch((e) => log("failed (the site is still deployed):", e.message));
