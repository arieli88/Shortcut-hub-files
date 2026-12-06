import { env } from "@/lib/env";
/* Server only. Telegram Bot API calls. */
import { createHash } from "crypto";
import { FIXED_CMDS, type Cats } from "./types";

const token = () => env("TELEGRAM_BOT_TOKEN") || "";
export const botConfigured = () => Boolean(token());
/** a Telegram ID as kept in TELEGRAM_ALLOWED_IDS: a hash, so the list does not show the numbers.
    shortcut: unsalted, so someone who sees the list could brute-force 10-digit IDs; the list is private in Vercel anyway */
export const idCode = (id: number | string) => "u_" + createHash("sha256").update("my-hub-tg:" + id).digest("hex").slice(0, 20);
/** codes (or plain numeric IDs) allowed to use the bot, comma separated */
export const allowedIds = () => env("TELEGRAM_ALLOWED_IDS").split(/[\s,]+/).filter((x) => /^(u_[0-9a-f]{20}|\d{5,15})$/.test(x));
export const isAllowed = (id: number) => allowedIds().some((x) => x === idCode(id) || x === String(id));

export async function tg<T = unknown>(method: string, body?: object): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}), cache: "no-store",
  });
  const j = await r.json();
  if (!j.ok) throw new Error(`Telegram ${method}: ${j.description}`);
  return j.result as T;
}

/** download a photo the user sent (Telegram keeps it up to 20MB) */
export async function download(fileId: string) {
  const f = await tg<{ file_path: string }>("getFile", { file_id: fileId });
  const r = await fetch(`https://api.telegram.org/file/bot${token()}/${f.file_path}`, { cache: "no-store" });
  if (!r.ok) throw new Error("לא הצלחתי להוריד את התמונה מטלגרם");
  return Buffer.from(await r.arrayBuffer());
}

/** the bot's menu: fixed commands, then one command per category, in the site's order */
export const syncCommands = (cats: Cats) =>
  tg("setMyCommands", { commands: [...FIXED_CMDS, ...Object.entries(cats)].map(([command, description]) => ({ command, description: description.slice(0, 256) })) });

/** @username for the site's Telegram button, cached for a day */
export async function botUsername(): Promise<string> {
  if (env("TELEGRAM_BOT_USERNAME")) return env("TELEGRAM_BOT_USERNAME");
  if (!botConfigured()) return "";
  try {
    const r = await fetch(`https://api.telegram.org/bot${token()}/getMe`, { cache: "force-cache", next: { revalidate: 86400 } });
    return (await r.json()).result?.username || "";
  } catch { return ""; }
}
