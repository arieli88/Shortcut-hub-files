import { env } from "@/lib/env";
import { revalidatePath, revalidateTag } from "next/cache";
/* Telegram webhook. Telegram signs every call with TELEGRAM_WEBHOOK_SECRET in a header;
   anything else is refused. Anyone may read; only IDs in TELEGRAM_ALLOWED_IDS (admins) see and use write buttons.
   Screens live in lib/botui.ts; this file does the work (read, save, upload, send).
   No server state: a two-step action keeps its target in the bot's own question ("#45 ~body"),
   which Telegram sends back as reply_to_message. */
import { clean, getHub, isStored, nextId, orphaned, save, type Loaded } from "@/lib/store";
import { BRANCH, REPO, commit, configured, recentCommits } from "@/lib/github";
import { toWebp } from "@/lib/media";
import { download, idCode, isAllowed, syncCommands, tg } from "@/lib/telegram";
import { weekStart } from "@/lib/week";
import type { Hub, Item } from "@/lib/types";
import {
  ALL, ASK, START, applyEdit, asked, b, back, card, categories, category, confirmDelete, editAsk, editMenu, esc, force, help,
  itemButtons, itemSlides, menu, one, paged, placeList, places, rows, search, stars, weekSlides, type Btn, type Screen, type Slide,
} from "@/lib/botui";

type Msg = { chat: { id: number }; from?: { id: number }; text?: string; caption?: string; photo?: { file_id: string }[]; reply_to_message?: { text?: string } };
type Cb = { id: string; from: { id: number }; data?: string; message?: { message_id: number; chat: { id: number }; photo?: unknown[] } };
type Gal = { slides: Slide[]; n: number; nav: (k: number) => string; mid?: number };
type Out = Screen & { edit?: boolean; drop?: boolean; gal?: Gal }; // edit: replace the tapped message, drop: delete it

const site = () => (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
const home = (admin: boolean): Out => ({ text: START, markup: menu(site(), admin), edit: true });
const ONLY_ADMIN: Out = { text: "🔒 זה רק למנהל. כאן אפשר לקרוא ולחפש.", markup: back() };
// what a reader may tap: menus, lists, cards, galleries, search, surprise, help
const READ = /^(M|X|L|N|C|S|H|R|[cqnopgLP])(:|$)/;
const withNote = (note: string, s: Screen): Out => ({ ...s, text: `${note}\n\n${s.text}` });

/** save one changed item and return its card */
async function put(hub: Loaded, item: Item, message: string, note: string): Promise<Out> {
  const next: Hub = { cats: hub.cats, items: hub.items.map((i) => (i.id === item.id ? item : i)) };
  await save(hub, next, message, orphaned(hub, next));
  return withNote(note, card(item, hub.cats, [], true));
}

const pickPlace = (hub: Hub, act: string, q: string, page = 0): Out =>
  ({ text: q, markup: back(paged(places(hub), page, (i) => b("📍 " + i.title, `${act}:${i.id}`), (p) => `${act.toUpperCase()}:${p}`)), edit: true });
const addMenu = (hub: Hub): Out => ({
  text: "➕ מה להוסיף?\nפריט חדש: בחר קטגוריה. תמונה או פוסטר: בכפתורים למטה.",
  markup: back([...rows(Object.entries(hub.cats).map(([k, v]) => b(v, `a:${k}`)), 2), [b("📅 פוסטר שבועי", "W"), b("🖼 תמונה למקום", "I")]]),
  edit: true,
});

async function status(hub: Loaded, note = ""): Promise<Out> {
  const gh = configured();
  const log = gh && hub.ready ? await recentCommits(5) : [];
  const when = (d: string) => new Date(d).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  const stored = new Set(hub.items.flatMap((i) => [...(i.imgs || []), ...(i.week ? [i.week.img] : [])]).filter(isStored)).size;
  const text = [
    ...(note ? [note, ""] : []),
    "⚙️ <b>ניהול</b>",
    `GitHub: ${gh ? "✅ מחובר" : "❌ חסר GITHUB_TOKEN ב-Vercel"}`,
    `נתונים: ${hub.ready ? "✅ נשמרים בענף data" : "⚠️ עוד לא הועלו, מוצגים נתוני ההתחלה"}`,
    `פריטים: ${hub.items.length} · תמונות שהעלית: ${stored} · פוסטרים השבוע: ${weekSlides(hub).length}`,
    ...(log.length ? ["", "<b>שינויים אחרונים</b>", ...log.map((c) => `${when(c.date)} · ${esc(c.msg)}`)] : []),
  ].join("\n");
  const r: Btn[][] = [[b("🔄 רענון תפריט הפקודות", "G1"), b("🌐 רענון האתר", "G3")]];
  if (gh && !hub.ready) r.push([b("📤 העלאת נתוני ההתחלה", "G2")]);
  if (site()) r.push([{ text: "🔐 ניהול באתר", url: site() + "/admin" }]);
  return { text, markup: back(r), edit: true };
}

/** a photo: from a button question (#id in it) or from the caption ("<name> שבועי" / "<name>") */
async function photo(msg: Msg, hub: Loaded): Promise<Out> {
  const a = asked(msg.reply_to_message?.text);
  let item: Item | string, weekly: boolean;
  if (a && (a.kind === "week" || a.kind === "img")) {
    item = hub.items.find((i) => i.id === Number(a.key)) || "הפריט כבר לא קיים.";
    weekly = a.kind === "week";
  } else {
    const cap = (msg.caption || "").replace(/^\/add(@\S+)?\s*/i, "").trim();
    if (!cap) return { text: "למי התמונה? שלח אותה שוב עם כיתוב: שם המקום, או <code>שם שבועי</code> לפוסטר השבוע. או דרך הכפתורים:", markup: back([[b("🖼 תמונה למקום", "I"), b("📅 פוסטר שבועי", "W")]]) };
    weekly = /\s+שבועי$/.test(cap);
    item = one(hub, cap.replace(/\s+שבועי$/, ""));
  }
  if (typeof item === "string") return { text: item, markup: back() };
  const { path, content } = await toWebp(await download(msg.photo!.at(-1)!.file_id), item.cat);
  await commit(`bot: image ${path}`, [{ path, content }]);
  const upd: Item = weekly ? { ...item, week: { img: path, from: weekStart() } } : { ...item, imgs: [...(item.imgs || []), path] };
  return put(hub, upd, `bot: ${weekly ? "weekly poster" : "image"} #${item.id}: ${item.title}`, weekly ? "📌 הפוסטר נעוץ באתר עד מוצאי שבת." : "🖼 התמונה נוספה ✓");
}

async function answer(msg: Msg, hub: Loaded, admin: boolean): Promise<Out> {
  const text = (msg.text || "").trim();
  // a command always wins over a pending question: /start in reply to "send a title" must not become an item
  const a = text.startsWith("/") ? null : asked(msg.reply_to_message?.text);
  if (!admin && (msg.photo || (a && a.kind !== "search") || /^\/(add|delete)\b/i.test(text))) return ONLY_ADMIN;
  if (msg.photo) return photo(msg, hub);
  if (a?.kind === "search") return search(hub, text);
  if (a?.kind === "week" || a?.kind === "img") return { text: "צריך לשלוח תמונה, לא טקסט. לחץ שוב על הכפתור ושלח תמונה.", markup: back() };
  if (a?.kind === "add") {
    if (!(a.key in hub.cats)) return { text: "הקטגוריה כבר לא קיימת.", markup: back() };
    const item = clean({ id: nextId(hub), cat: a.key, title: text, tags: [] }, hub.cats);
    await save(hub, { cats: hub.cats, items: [item, ...hub.items] }, `bot: add #${item.id}: ${item.title}`);
    return withNote("✅ נוסף. עכשיו אפשר להוסיף פרטים בכפתורים:", card(item, hub.cats, [], true));
  }
  if (a?.kind === "edit") {
    const i = hub.items.find((x) => x.id === Number(a.key));
    if (!i) return { text: "הפריט כבר לא קיים.", markup: back() };
    const r = applyEdit(i, a.field, text);
    if (typeof r === "string") return { text: r, markup: back([[b("✏️ לנסות שוב", `f:${i.id}:${a.field}`)]], `o:${i.id}`) };
    return put(hub, clean(r, hub.cats), `bot: edit #${i.id} ${a.field}`, "✏️ עודכן ✓");
  }

  // "<name> תמונות"
  const pics = text.match(/^([^/].*?)\s+תמונות$/);
  if (pics) { const i = one(hub, pics[1]); if (typeof i !== "string") return { text: "", gal: { slides: itemSlides(i), n: 0, nav: (k) => `g:${i.id}:${k}` } }; }
  if (!text.startsWith("/")) return search(hub, text);

  const [cmd0, ...rest] = text.split(/\s+/);
  const cmd = cmd0.slice(1).replace(/@.*$/, "").toLowerCase();
  const arg = rest.join(" ").trim();
  if (cmd === "start") return { text: START, markup: menu(site(), admin) };
  if (cmd === "help") return { text: help(hub, admin), markup: back() };
  if (cmd === "myid") return { text: `הקוד שלך: <code>${idCode(msg.from!.id)}</code>\n${admin ? "אתה מנהל ✓" : "כדי לקבל הרשאת מנהל, המנהל מוסיף את הקוד ל-TELEGRAM_ALLOWED_IDS ב-Vercel."}`, markup: back() };
  if (cmd in hub.cats) return category(hub, cmd, 0, admin);
  if (cmd === "search") return arg ? search(hub, arg) : { text: ASK.search, markup: force("מילה לחיפוש") };
  if (cmd === "add") {
    if (!arg) return { ...addMenu(hub), edit: false };
    // /add <slug> title | body | url
    const m = arg.match(/^(\S+)\s+([\s\S]+)$/);
    if (!m || !(m[1] in hub.cats)) return { text: `<code>/add קטגוריה כותרת | תוכן | קישור</code>\nקטגוריות: ${Object.keys(hub.cats).join(", ")}` };
    const [title, body, url] = m[2].split("|").map((s) => s.trim());
    const item = clean({ id: nextId(hub), cat: m[1], title, body, url, tags: [] }, hub.cats);
    await save(hub, { cats: hub.cats, items: [item, ...hub.items] }, `bot: add #${item.id}: ${item.title}`);
    return withNote("✅ נוסף", card(item, hub.cats, [], true));
  }
  if (cmd === "delete") {
    const i = hub.items.find((x) => x.id === Number(arg));
    return i ? confirmDelete(i) : { text: "איזה מספר? <code>/delete 12</code>. או פשוט פתח את הפריט ולחץ 🗑.", markup: back() };
  }
  return { text: "לא מכיר את הפקודה.\n\n" + START, markup: menu(site(), admin) };
}

async function tap(data: string, hub: Loaded, mid: number | undefined, admin: boolean): Promise<Out> {
  const E = (s: Screen): Out => ({ ...s, edit: true });
  if (!admin && !READ.test(data)) return E(ONLY_ADMIN);
  switch (data) {
    case "M": case "X": return home(admin);
    case "L": return "places" in hub.cats ? E(category(hub, "places", 0, admin)) : E({ text: "📍 מקומות", markup: back(itemButtons(places(hub), 0, (p) => `L:${p}`), "M", ALL) });
    case "N": {
      const slides = weekSlides(hub);
      if (!slides.length) return E({ text: "📌 אין פוסטרים לשבוע הזה.\nפוסטר שתעלה יופיע כאן ונעוץ באתר עד מוצאי שבת.", markup: back([[b("📅 העלאת פוסטר", "W")]]) });
      return { text: "", gal: { slides, n: 0, nav: (k) => `n:${k}` }, drop: true };
    }
    case "C": return E(categories(hub));
    case "S": return { text: ASK.search, markup: force("מילה לחיפוש") };
    case "A": return addMenu(hub);
    case "R": {
      const p = places(hub), good = p.filter((i) => (i.rank || 0) >= 4);
      const pool = good.length ? good : p.length ? p : hub.items;
      if (!pool.length) return E({ text: "אין עדיין מקומות.", markup: back() });
      return E(withNote("🎲 אולי הערב:", card(pool[Math.floor(Math.random() * pool.length)], hub.cats, [[b("🎲 עוד אחד", "R")]], admin)));
    }
    case "G": return status(hub);
    case "G1": await syncCommands(hub.cats); return status(hub, "🔄 תפריט הפקודות עודכן ✓");
    case "G2":
      if (hub.ready) return status(hub, "כבר יש נתונים בענף data.");
      await save(hub, { cats: hub.cats, items: hub.items }, "bot: first upload of the starting data");
      return status(await getHub(true), "📤 נתוני ההתחלה הועלו ✓");
    // after a change made straight in GitHub: drop the cached data and pages, and resend the category commands
    case "G3": revalidateTag("hub", { expire: 0 }); revalidatePath("/"); await syncCommands(hub.cats); return status(hub, "🌐 האתר והתפריט רועננו ✓");
    case "H": return E({ text: help(hub, admin), markup: back() });
    case "W": return pickPlace(hub, "w", "📅 של איזה מקום הפוסטר?");
    case "I": return pickPlace(hub, "i", "🖼 לאיזה מקום להוסיף תמונה?");
  }

  const [act, key, k] = data.split(":");
  if (act === "c") return key in hub.cats ? E(category(hub, key, Number(k) || 0, admin)) : E({ text: "אין קטגוריה כזו.", markup: back() });
  if (act === "q") return E(search(hub, data.split(":").slice(2).join(":"), Number(key) || 0));
  if (act === "W") return pickPlace(hub, "w", "📅 של איזה מקום הפוסטר?", Number(key));
  if (act === "I") return pickPlace(hub, "i", "🖼 לאיזה מקום להוסיף תמונה?", Number(key));
  if (act === "L") return E({ text: "📍 מקומות", markup: back(itemButtons(places(hub), Number(key), (p) => `L:${p}`), "M", ALL) });
  if (act === "P") return E(placeList(hub, Number(key) || 0));
  if (act === "a") return key in hub.cats ? { text: `${ASK.add}${esc(hub.cats[key])} #${key}`, markup: force("כותרת") } : E({ text: "אין קטגוריה כזו.", markup: back() });
  if (act === "n") return { text: "", gal: { slides: weekSlides(hub), n: Number(key) || 0, nav: (x) => `n:${x}`, mid } };

  const i = hub.items.find((x) => x.id === Number(key));
  if (!i) return E({ text: "הפריט כבר לא קיים.", markup: back() });
  switch (act) {
    case "o": return E(card(i, hub.cats, [], admin));
    case "p": return { text: "", gal: { slides: itemSlides(i), n: 0, nav: (x) => `g:${i.id}:${x}` }, drop: true };
    case "g": return { text: "", gal: { slides: itemSlides(i), n: Number(k) || 0, nav: (x) => `g:${i.id}:${x}`, mid } };
    case "i": return { text: `${ASK.img} ${esc(i.title)} #${i.id}`, markup: force("שלח תמונה") };
    case "w": return { text: `${ASK.week} ${esc(i.title)} #${i.id}\nנעוץ באתר מהיום עד מוצאי שבת.`, markup: force("שלח תמונה") };
    case "s": {
      if (k === undefined) return E(stars(i));
      const n = Number(k);
      return { ...(await put(hub, clean({ ...i, rank: n || undefined }, hub.cats), `bot: rank #${i.id} ${n}`, n ? `⭐ דירוג ${n} נשמר ✓` : "הדירוג הוסר ✓")), edit: true };
    }
    case "e": return E(editMenu(i));
    case "f": return editAsk(i, k);
    case "d": return E(confirmDelete(i));
    case "D": {
      const next: Hub = { cats: hub.cats, items: hub.items.filter((x) => x !== i) };
      await save(hub, next, `bot: delete #${i.id}`, orphaned(hub, next));
      return E(withNote(`🗑 ${esc(i.title)} נמחק ✓`, category(next, i.cat, 0, true)));
    }
  }
  return home(admin);
}

/** a gallery as one photo message: next/previous swap the image in place. `mid` set = edit that message */
async function gallery(chat: number, g: Gal) {
  const all = g.slides;
  if (!all.length) return tg("sendMessage", { chat_id: chat, text: "אין תמונות.", reply_markup: back() });
  const url = (s: string) => (isStored(s) ? `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${s}` : s);
  const at = (k: number) => ((k % all.length) + all.length) % all.length;
  const view = (k: number) => ({
    caption: `${all[k].cap} · ${k + 1}/${all.length}`,
    reply_markup: { inline_keyboard: [...(all.length > 1 ? [[b("הבאה ⏩", g.nav(at(k + 1))), b("⏪ הקודמת", g.nav(at(k - 1)))]] : []), [b("⬅️ לכרטיס", `o:${all[k].id}`), b("🏠 תפריט", "M")]] },
  });
  const n = at(g.n);
  if (g.mid) return tg("editMessageMedia", { chat_id: chat, message_id: g.mid, media: { type: "photo", media: url(all[n].src), caption: view(n).caption }, reply_markup: view(n).reply_markup })
    .catch(() => tg("editMessageCaption", { chat_id: chat, message_id: g.mid, ...view(n), caption: view(n).caption + "\nהתמונה לא נטענה: " + all[n].src }));
  for (let k = 0; k < all.length; k++) {
    try { return await tg("sendPhoto", { chat_id: chat, photo: url(all[at(n + k)].src), ...view(at(n + k)) }); } catch { /* Telegram could not fetch it: try the next one */ }
  }
  return tg("sendMessage", { chat_id: chat, text: "אף תמונה לא נטענה.", reply_markup: back() });
}

export async function POST(req: Request) {
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => ({}));
  const cb: Cb | undefined = update.callback_query;
  const msg: Msg | undefined = update.message;
  const from = cb?.from || msg?.from;
  const chat = cb?.message?.chat.id || msg?.chat.id;
  if (!from || !chat || !(cb?.data || msg?.text || msg?.photo)) return Response.json({ ok: true });
  if (cb) tg("answerCallbackQuery", { callback_query_id: cb.id }).catch(() => {});

  let out: Out;
  // everyone may read (the data is public on the site anyway); only TELEGRAM_ALLOWED_IDS may write
  const admin = isAllowed(from.id);
  {
    // show activity at once: the first message after a quiet spell also wakes the function (a second or two)
    tg("sendChatAction", { chat_id: chat, action: msg?.photo ? "upload_photo" : "typing" }).catch(() => {});
    try {
      const hub = await getHub(true);
      out = cb ? await tap(cb.data!, hub, cb.message?.message_id, admin) : await answer(msg!, hub, admin);
    } catch (e) { out = { text: "שגיאה: " + esc(e instanceof Error ? e.message : String(e)), markup: back() }; }
  }
  const tapped = cb?.message;
  // a photo message cannot become text: replace it instead of editing
  if (tapped && (out.drop || (out.edit && out.text && tapped.photo))) await tg("deleteMessage", { chat_id: chat, message_id: tapped.message_id }).catch(() => {});
  if (out.gal) await gallery(chat, out.gal).catch(() => {});
  // answer Telegram with 200 even if sending fails, so it does not retry the same update forever
  if (out.text) {
    const body = { chat_id: chat, text: out.text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: out.markup };
    if (out.edit && tapped && !tapped.photo) await tg("editMessageText", { ...body, message_id: tapped.message_id }).catch(() => {}); // fails harmlessly if nothing changed
    else await tg("sendMessage", body).catch(() => {});
  }
  return Response.json({ ok: true });
}
