import { env } from "@/lib/env";
/* Telegram webhook. Telegram signs every call with TELEGRAM_WEBHOOK_SECRET in a header;
   anything else is refused. Only IDs in TELEGRAM_ALLOWED_IDS get answers.
   No server state: a two-step action (tap a place, then send the photo) keeps its target in the bot's
   own question ("#45"), which Telegram sends back as reply_to_message. */
import { clean, getHub, isStored, nextId, orphaned, save, type Loaded } from "@/lib/store";
import { BRANCH, REPO, commit } from "@/lib/github";
import { toWebp } from "@/lib/media";
import { download, idCode, isAllowed, tg } from "@/lib/telegram";
import { weekStart } from "@/lib/week";
import { FIXED_CMDS, type Hub, type Item } from "@/lib/types";

type Msg = {
  chat: { id: number }; from?: { id: number }; text?: string; caption?: string;
  photo?: { file_id: string }[]; reply_to_message?: { text?: string };
};
type Btn = { text: string; callback_data: string };
type Out = { text: string; markup?: object; pics?: Item };

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

// the keyboard under the chat box
const B = { week: "📅 פוסטר שבועי", img: "🖼 הוספת תמונה", pics: "📷 תמונות של מקום", places: "📍 מקומות", search: "🔎 חיפוש", add: "➕ הוספה", cats: "📂 קטגוריות", help: "❓ עזרה" };
const KEYBOARD = { keyboard: [[B.week, B.img], [B.pics, B.places], [B.search, B.add], [B.cats, B.help]].map((r) => r.map((text) => ({ text }))), resize_keyboard: true, is_persistent: true };
// the bot's own questions; a reply to one carries the target id after #
const ASK = { week: "📅 שלח עכשיו את הפוסטר השבועי של", img: "🖼 שלח עכשיו תמונה חדשה של", search: "🔎 מה לחפש?" };
const force = (placeholder: string) => ({ force_reply: true, input_field_placeholder: placeholder });
const rows = (b: Btn[]) => b.reduce<Btn[][]>((a, x, n) => (n % 2 ? a[a.length - 1].push(x) : a.push([x]), a), []);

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
    "<b>תמונות למקומות</b>",
    "תמונה + כיתוב <code>פרמטה שבועי</code> · פוסטר השבוע, נעוץ באתר עד מוצאי שבת",
    "תמונה + כיתוב <code>מיגדלור</code> · עוד תמונה למקום",
    "<code>פרמטה תמונות</code> · כל התמונות של המקום",
    "",
    "או פשוט הכפתורים למטה.",
  ].join("\n");
}

/** places for the pickers: the "places" category if there is one, else anything with an address */
const places = (h: Hub) => (h.items.some((i) => i.cat === "places") ? h.items.filter((i) => i.cat === "places") : h.items.filter((i) => i.addr));
const picker = (h: Hub, act: string) => ({ inline_keyboard: rows(places(h).map((i) => ({ text: i.title, callback_data: `${act}:${i.id}` }))) });

/** "מיגדלור" finds "המיגדלור": exact name first, then a name that contains it */
function find(h: Hub, name: string) {
  const n = (s: string) => s.replace(/["'׳״]/g, "").trim().toLowerCase();
  const q = n(name);
  if (!q) return [];
  const exact = h.items.filter((i) => n(i.title) === q || n(i.title) === "ה" + q);
  return exact.length ? exact : h.items.filter((i) => n(i.title).includes(q));
}
const one = (h: Hub, name: string): Item | string => {
  const f = find(h, name);
  if (f.length === 1) return f[0];
  return f.length ? `יש כמה: ${f.map((i) => esc(i.title)).join(", ")}. כתוב שם מדויק יותר.` : `לא מצאתי מקום בשם "${esc(name)}".`;
};

/** a photo: from a button question (#id in it) or from the caption ("<place> שבועי" / "<place>") */
async function photo(msg: Msg, hub: Loaded): Promise<string> {
  const asked = msg.reply_to_message?.text || "";
  const id = asked.match(/#(\d+)/)?.[1];
  let item: Item | string, weekly: boolean;
  if (id && (asked.startsWith(ASK.week) || asked.startsWith(ASK.img))) {
    item = hub.items.find((i) => i.id === Number(id)) || "הפריט כבר לא קיים.";
    weekly = asked.startsWith(ASK.week);
  } else {
    const cap = (msg.caption || "").replace(/^\/add(@\S+)?\s*/i, "").trim();
    if (!cap) return "למי התמונה? שלח אותה שוב עם כיתוב: שם המקום, או <code>שם שבועי</code> לפוסטר השבוע. או לחץ על כפתור.";
    weekly = /\s+שבועי$/.test(cap);
    item = one(hub, cap.replace(/\s+שבועי$/, ""));
  }
  if (typeof item === "string") return item;

  const { path, content } = await toWebp(await download(msg.photo!.at(-1)!.file_id), item.cat);
  await commit(`bot: image ${path}`, [{ path, content }]);
  const upd: Item = weekly ? { ...item, week: { img: path, from: weekStart() } } : { ...item, imgs: [...(item.imgs || []), path] };
  const next = { cats: hub.cats, items: hub.items.map((i) => (i.id === item.id ? upd : i)) };
  await save(hub, next, `bot: ${weekly ? "weekly poster" : "image"} #${item.id}: ${item.title}`, orphaned(hub, next));
  return weekly ? `📌 הפוסטר של <b>${esc(item.title)}</b> נעוץ באתר עד מוצאי שבת.` : `נוספה תמונה ל<b>${esc(item.title)}</b> ✓ (${(item.imgs?.length || 0) + 1} תמונות)`;
}

/** every image of an item as albums of up to 10; images that Telegram cannot fetch come back as links */
async function sendPics(chat: number, i: Item) {
  const url = (s: string) => (isStored(s) ? `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${s}` : s);
  const all = [...(i.week?.from === weekStart() ? [i.week.img] : []), ...(i.imgs || [])].map(url);
  if (!all.length) return tg("sendMessage", { chat_id: chat, text: `אין תמונות ל${i.title}.` });
  const bad: string[] = [];
  for (let n = 0; n < all.length; n += 10) {
    const part = all.slice(n, n + 10);
    try {
      if (part.length === 1) await tg("sendPhoto", { chat_id: chat, photo: part[0], caption: n ? undefined : i.title });
      else await tg("sendMediaGroup", { chat_id: chat, media: part.map((u, k) => ({ type: "photo", media: u, ...(n + k ? {} : { caption: i.title }) })) });
    } catch {
      for (const u of part) await tg("sendPhoto", { chat_id: chat, photo: u }).catch(() => bad.push(u));
    }
  }
  if (bad.length) await tg("sendMessage", { chat_id: chat, text: "לא נטענו:\n" + bad.join("\n"), link_preview_options: { is_disabled: true } });
}

const addMenu = { inline_keyboard: [[{ text: B.week, callback_data: "W" }, { text: "🖼 תמונה למקום", callback_data: "I" }]] };
const ADD_TEXT = `מה להוסיף?
• פוסטר שבועי או תמונה למקום: בכפתורים כאן.
• פריט טקסט: <code>/add קטגוריה כותרת | תוכן | קישור</code>`;

async function answer(msg: Msg, hub: Loaded): Promise<Out> {
  if (msg.photo) return { text: await photo(msg, hub) };
  let text = (msg.text || "").trim();
  const asked = msg.reply_to_message?.text || "";
  if (asked.startsWith(ASK.search)) text = "/search " + text;

  switch (text) {
    case B.week: return { text: "של איזה מקום הפוסטר?", markup: picker(hub, "w") };
    case B.img: return { text: "לאיזה מקום להוסיף תמונה?", markup: picker(hub, "i") };
    case B.pics: return { text: "התמונות של איזה מקום?", markup: picker(hub, "p") };
    case B.places: text = "/places"; break;
    case B.search: return { text: ASK.search, markup: force("מילה לחיפוש") };
    case B.add: return { text: ADD_TEXT, markup: addMenu };
    case B.cats: return { text: "איזו קטגוריה?", markup: { inline_keyboard: rows(Object.entries(hub.cats).map(([k, v]) => ({ text: v, callback_data: `c:${k}` }))) } };
    case B.help: text = "/help"; break;
  }
  // "<place> תמונות"
  const pics = text.match(/^(.+?)\s+תמונות$/);
  if (pics && !text.startsWith("/")) { const i = one(hub, pics[1]); if (typeof i !== "string") return { text: "", pics: i }; }
  // plain text without / is a search
  if (!text.startsWith("/")) text = "/search " + text;
  const [cmd0, ...rest] = text.split(/\s+/);
  const cmd = cmd0.replace(/^\//, "").replace(/@.*$/, "").toLowerCase();
  const arg = rest.join(" ").trim();

  if (cmd === "start") return { text: `✅ <b>סיים לטעון. עכשיו תשלח</b>\nפקודה, כפתור למטה, או סתם מילה לחיפוש.\n\n` + help(hub), markup: KEYBOARD };
  if (cmd === "help") return { text: help(hub), markup: KEYBOARD };
  if (cmd in hub.cats) return { text: `<b>${esc(hub.cats[cmd])}</b>\n\n` + list(hub.items.filter((i) => i.cat === cmd), "אין עדיין פריטים.") };
  if (cmd === "search") {
    if (!arg) return { text: ASK.search, markup: force("מילה לחיפוש") };
    const q = arg.toLowerCase();
    return { text: list(hub.items.filter((i) => JSON.stringify(i).toLowerCase().includes(q)), "לא נמצא כלום.") };
  }
  if (cmd === "add") {
    if (!arg) return { text: ADD_TEXT, markup: addMenu };
    // /add <slug> title | body | url
    const m = arg.match(/^(\S+)\s+([\s\S]+)$/);
    if (!m || !(m[1] in hub.cats)) return { text: `<code>/add קטגוריה כותרת | תוכן | קישור</code>\nקטגוריות: ${Object.keys(hub.cats).join(", ")}` };
    const [title, body, url] = m[2].split("|").map((s) => s.trim());
    const item = clean({ id: nextId(hub), cat: m[1], title, body, url, tags: [] }, hub.cats);
    await save(hub, { cats: hub.cats, items: [item, ...hub.items] }, `bot: add #${item.id}: ${item.title}`);
    return { text: `נוסף ✓\n${line(item)}` };
  }
  if (cmd === "delete") {
    const id = Number(arg);
    const item = hub.items.find((i) => i.id === id);
    if (!item) return { text: "איזה מספר? <code>/delete 12</code> (המספר מופיע ליד כל פריט)" };
    const next = { cats: hub.cats, items: hub.items.filter((i) => i !== item) };
    await save(hub, next, `bot: delete #${id}`, orphaned(hub, next));
    return { text: `נמחק ✓ ${esc(item.title)}` };
  }
  return { text: "לא מכיר את הפקודה. /help", markup: KEYBOARD };
}

/** a tap on an inline button: "w:45" weekly poster, "i:45" add image, "p:45" send images, "c:slug" list, "W"/"I" pickers */
async function tap(data: string, hub: Loaded): Promise<Out> {
  if (data === "W") return { text: "של איזה מקום הפוסטר?", markup: picker(hub, "w") };
  if (data === "I") return { text: "לאיזה מקום להוסיף תמונה?", markup: picker(hub, "i") };
  const [act, key] = data.split(":");
  if (act === "c" && key in hub.cats) return { text: `<b>${esc(hub.cats[key])}</b>\n\n` + list(hub.items.filter((i) => i.cat === key), "אין עדיין פריטים.") };
  const i = hub.items.find((x) => x.id === Number(key));
  if (!i) return { text: "הפריט כבר לא קיים." };
  if (act === "w") return { text: `${ASK.week} ${esc(i.title)} #${i.id}`, markup: force("שלח תמונה") };
  if (act === "i") return { text: `${ASK.img} ${esc(i.title)} #${i.id}`, markup: force("שלח תמונה") };
  return { text: "", pics: i };
}

export async function POST(req: Request) {
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => ({}));
  const cb: { id: string; from: { id: number }; data?: string; message?: { chat: { id: number } } } | undefined = update.callback_query;
  const msg: Msg | undefined = update.message;
  const from = cb?.from || msg?.from;
  const chat = cb?.message?.chat.id || msg?.chat.id;
  if (!from || !chat || !(cb?.data || msg?.text || msg?.photo)) return Response.json({ ok: true });
  if (cb) tg("answerCallbackQuery", { callback_query_id: cb.id }).catch(() => {});

  let out: Out;
  if (!isAllowed(from.id)) out = { text: `אין הרשאה.\nכדי לקבל גישה, מוסיפים את הקוד הזה ל-TELEGRAM_ALLOWED_IDS ב-Vercel:\n<code>${idCode(from.id)}</code>` };
  else {
    // show activity at once: the first message after a quiet spell also wakes the function (a second or two)
    tg("sendChatAction", { chat_id: chat, action: msg?.photo ? "upload_photo" : "typing" }).catch(() => {});
    try {
      const hub = await getHub(true);
      out = cb ? await tap(cb.data!, hub) : await answer(msg!, hub);
      if (out.pics) await sendPics(chat, out.pics);
    } catch (e) { out = { text: "שגיאה: " + esc(e instanceof Error ? e.message : String(e)) }; }
  }
  // answer Telegram with 200 even if sending fails, so it does not retry the same update forever
  if (out.text) await tg("sendMessage", { chat_id: chat, text: out.text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: out.markup }).catch(() => {});
  return Response.json({ ok: true });
}
