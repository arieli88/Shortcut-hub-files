import { env } from "@/lib/env";
/* Server only. Telegram Bot API calls. */
import { FIXED_CMDS, type Cats } from "./types";

const token = () => env("TELEGRAM_BOT_TOKEN") || "";
export const botConfigured = () => Boolean(token());
/** numeric Telegram IDs allowed to use the bot, comma separated in TELEGRAM_ALLOWED_IDS */
export const allowedIds = () => (env("TELEGRAM_ALLOWED_IDS") || "").split(/[\s,]+/).filter((x) => /^\d{5,15}$/.test(x));

export async function tg<T = unknown>(method: string, body?: object): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}), cache: "no-store",
  });
  const j = await r.json();
  if (!j.ok) throw new Error(`Telegram ${method}: ${j.description}`);
  return j.result as T;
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
