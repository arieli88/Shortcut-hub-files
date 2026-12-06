import { env } from "@/lib/env";
import { admin } from "@/lib/session";
import { getHub } from "@/lib/store";
import { botConfigured, syncCommands, tg } from "@/lib/telegram";

/** connect the bot: point Telegram at /api/bot (with the secret) and send the command menu */
export const POST = admin(async (req: Request) => {
  if (!botConfigured()) throw new Error("TELEGRAM_BOT_TOKEN לא הוגדר ב-Vercel");
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || !/^[A-Za-z0-9_-]{16,256}$/.test(secret)) throw new Error("TELEGRAM_WEBHOOK_SECRET חסר או קצר (16+ תווים: אותיות, ספרות, _ או -)");
  const url = new URL("/api/bot", req.url).toString();
  if (!url.startsWith("https://")) throw new Error("טלגרם צריך כתובת https. מחברים אחרי העלאה ל-Vercel");
  await tg("setWebhook", { url, secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
  await syncCommands((await getHub(true)).cats);
  return Response.json({ url });
});

export const GET = admin(async () => {
  if (!botConfigured()) return Response.json({ webhook: null });
  const w = await tg<{ url: string; pending_update_count: number; last_error_message?: string }>("getWebhookInfo");
  return Response.json({ webhook: w.url || null, pending: w.pending_update_count, error: w.last_error_message || null });
});
