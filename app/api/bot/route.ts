import { env } from "@/lib/env";
/* Telegram webhook. Telegram signs every call with TELEGRAM_WEBHOOK_SECRET in a header;
   anything else is refused. Only IDs in TELEGRAM_ALLOWED_IDS get answers. */
import { clean, getHub, nextId, orphaned, save, type Loaded } from "@/lib/store";
import { idCode, isAllowed, tg } from "@/lib/telegram";
import { FIXED_CMDS, type Hub, type Item } from "@/lib/types";

type Msg = { chat: { id: number }; from?: { id: number }; text?: string };
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

function line(i: Item) {
  const what = i.keys?.join(" + ") || i.code?.split("\n")[0] || i.url || i.addr || i.body?.split("\n")[0] || "";
  return `<b>${i.id}</b> · ${esc(i.title)}${what ? `\n<code>${esc(what.slice(0, 120))}</code>` : ""}`;
}
function list(items: Item[], empty: string) {
  if (!items.length) return empty;
  let out = "";
  for (const i of items) {
    const l = line(i) + "\n\n";
    if (out.length + l.length > 3800) return out + `…ועוד ${items.length - out.split("\n\n").length + 1}`;
    out += l;
  }
  return out;
}
function help(h: Hub) {
  return [
    "<b>My/Hub</b>",
    ...Object.entries(h.cats).map(([k, v]) => `/${k} · ${esc(v)}`),
    "",
    ...FIXED_CMDS.filter(([k]) => k !== "start").map(([k, d]) => `/${k} · ${esc(d)}`),
    "",
    "דוגמה: <code>/add links Squoosh | כיווץ תמונות | https://squoosh.app</code>",
  ].join("\n");
}

async function answer(text: string, hub: Loaded): Promise<string> {
  // plain text without / is a search
  if (!text.trim().startsWith("/")) text = "/search " + text;
  const [cmd0, ...rest] = text.trim().split(/\s+/);
  const cmd = cmd0.replace(/^\//, "").replace(/@.*$/, "").toLowerCase();
  const arg = rest.join(" ").trim();

  if (cmd === "start") return `✅ <b>סיים לטעון. עכשיו תשלח</b>
פקודה מהתפריט, או סתם מילה לחיפוש.

` + help(hub);
  if (cmd === "help") return help(hub);
  if (cmd in hub.cats) return `<b>${esc(hub.cats[cmd])}</b>\n\n` + list(hub.items.filter((i) => i.cat === cmd), "אין עדיין פריטים.");
  if (cmd === "search") {
    if (!arg) return "מה לחפש? <code>/search wifi</code>";
    const q = arg.toLowerCase();
    return list(hub.items.filter((i) => JSON.stringify(i).toLowerCase().includes(q)), "לא נמצא כלום.");
  }
  if (cmd === "add") {
    // /add <slug> title | body | url
    const m = arg.match(/^(\S+)\s+([\s\S]+)$/);
    if (!m || !(m[1] in hub.cats)) return `<code>/add קטגוריה כותרת | תוכן | קישור</code>\nקטגוריות: ${Object.keys(hub.cats).join(", ")}`;
    const [title, body, url] = m[2].split("|").map((s) => s.trim());
    const item = clean({ id: nextId(hub), cat: m[1], title, body, url, tags: [] }, hub.cats);
    await save(hub, { cats: hub.cats, items: [item, ...hub.items] }, `bot: add #${item.id}: ${item.title}`);
    return `נוסף ✓\n${line(item)}`;
  }
  if (cmd === "delete") {
    const id = Number(arg);
    const item = hub.items.find((i) => i.id === id);
    if (!item) return "איזה מספר? <code>/delete 12</code> (המספר מופיע ליד כל פריט)";
    const next = { cats: hub.cats, items: hub.items.filter((i) => i !== item) };
    await save(hub, next, `bot: delete #${id}`, orphaned(hub, next));
    return `נמחק ✓ ${esc(item.title)}`;
  }
  return "לא מכיר את הפקודה. /help";
}

export async function POST(req: Request) {
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => ({}));
  const msg: Msg | undefined = update.message;
  if (!msg?.text || !msg.from) return Response.json({ ok: true });

  let text: string;
  if (!isAllowed(msg.from.id)) text = `אין הרשאה.
כדי לקבל גישה, מוסיפים את הקוד הזה ל-TELEGRAM_ALLOWED_IDS ב-Vercel:
<code>${idCode(msg.from.id)}</code>`;
  else {
    // show "typing…" at once: the first message after a quiet spell also wakes the function (a second or two)
    tg("sendChatAction", { chat_id: msg.chat.id, action: "typing" }).catch(() => {});
    try { text = await answer(msg.text, await getHub(true)); }
    catch (e) { text = "שגיאה: " + esc(e instanceof Error ? e.message : String(e)); }
  }
  // answer Telegram with 200 even if sending fails, so it does not retry the same update forever
  await tg("sendMessage", { chat_id: msg.chat.id, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }).catch(() => {});
  return Response.json({ ok: true });
}
