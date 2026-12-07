/* The bot's screens: text + buttons only, no network, so it can be checked on its own (scripts/botui-check.mts).
   Button data (max 64 bytes): menus are one letter (M L N C S A R G H), per item "<act>:<id>" (o open, p images,
   g:<id>:<n> image n, i add image, w weekly poster, s stars, e edit, f:<id>:<field> edit one field, d delete, D confirmed),
   c:<slug>:<page> a category, a:<slug> add to it, n:<n> this week's poster n, q:<page>:<query> search results,
   W:<page> / I:<page> place pickers, L:<page> places. */
import { weekStart } from "./week";
import { FIXED_CMDS, type Cats, type Hub, type Item } from "./types";

export type Btn = { text: string; callback_data: string } | { text: string; url: string };
export type Screen = { text: string; markup?: object };

export const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
export const b = (text: string, callback_data: string): Btn => ({ text, callback_data });
export const rows = (x: Btn[], per = 1) => x.reduce<Btn[][]>((a, y, n) => (n % per ? a[a.length - 1].push(y) : a.push([y]), a), []);
/** mid: an optional button between ⬅️ and 🏠 */
export const back = (r: Btn[][] = [], to = "M", mid?: Btn) => ({ inline_keyboard: [...r, to === "M" ? [...(mid ? [mid] : []), b("🏠 תפריט", "M")] : [b("⬅️ חזרה", to), ...(mid ? [mid] : []), b("🏠 תפריט", "M")]] });
export const ALL = b("📋 הכל", "P:0");

export const START = "✅ <b>סיים לטעון. עכשיו תשלח</b>\nבחר מהכפתורים, או כתוב מילה לחיפוש.";
/** admin=false: a reader. Readers never see a button that writes (add, edit, rate, delete, upload, settings) */
export const menu = (site: string, admin = false) => ({
  inline_keyboard: [
    [b("📍 מקומות", "L"), b("📌 השבוע", "N"), b("📂 קטגוריות", "C")],
    [b("🔎 חיפוש", "S"), ...(admin ? [b("➕ הוספה", "A")] : []), b("🎲 הפתעה", "R")],
    [...(site ? [{ text: "🌐 האתר", url: site }] : []), ...(admin ? [b("⚙️ ניהול", "G")] : []), b("❓ עזרה", "H")],
  ],
});

/** the bot's questions. A reply to one comes back with this text, so the target rides at the end of its first line: "#45 ~body" */
export const ASK = {
  week: "📅 שלח עכשיו את הפוסטר השבועי של",
  img: "🖼 שלח עכשיו תמונה חדשה של",
  search: "🔎 מה לחפש?",
  add: "➕ שלח כותרת לפריט חדש ב",
  edit: "✏️ שלח",
};
export const force = (placeholder: string) => ({ force_reply: true, input_field_placeholder: placeholder });
export function asked(text = "") {
  const first = text.split("\n")[0];
  const m = first.match(/#(\w+)(?: ~(\w+))?\s*$/);
  const kind = (Object.keys(ASK) as (keyof typeof ASK)[]).find((k) => first.startsWith(ASK[k]));
  return kind ? { kind, key: m?.[1] || "", field: m?.[2] || "" } : null;
}

export const isPlace = (i: Item) => i.cat === "places" || !!i.addr;
export const posterNow = (i: Item) => i.week?.from === weekStart();
export const places = (h: Hub) => (h.items.some((i) => i.cat === "places") ? h.items.filter((i) => i.cat === "places") : h.items.filter((i) => i.addr));
const waze = (a: string) => `https://waze.com/ul?q=${encodeURIComponent(a)}&navigate=yes`;
const maps = (i: Item) => i.maps || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(i.addr!);

/** one item with everything you can do to it */
export function card(i: Item, cats: Cats, extra: Btn[][] = [], admin = false): Screen {
  const L = [`<b>${esc(i.title)}</b>`, `<i>${esc(cats[i.cat] || "")}</i>`];
  if (i.rank) L.push("★".repeat(i.rank) + "☆".repeat(5 - i.rank));
  if (posterNow(i)) L.push("📌 יש פוסטר לשבוע הזה");
  if (i.body) L.push("", esc(i.body.slice(0, 1200)));
  if (i.keys?.length) L.push("", i.keys.map((k) => `<code>${esc(k)}</code>`).join(" + "));
  if (i.code) L.push("", `<pre>${esc(i.code.slice(0, 2500))}</pre>`);
  if (i.addr) L.push("", "📍 " + esc(i.addr));
  if (i.url) L.push("🔗 " + esc(i.url));
  if (i.tags.length) L.push("", i.tags.map((t) => "#" + esc(t)).join(" "));

  const n = (i.imgs?.length || 0) + (posterNow(i) ? 1 : 0);
  const kb: Btn[][] = [];
  const go: Btn[] = [...(i.url ? [{ text: "🔗 כניסה", url: i.url }] : []), ...(i.addr ? [{ text: "🧭 Waze", url: waze(i.addr) }, { text: "🗺 Maps", url: maps(i) }] : [])];
  if (go.length) kb.push(go);
  const pics = n ? [b(`🖼 תמונות (${n})`, `p:${i.id}`)] : [];
  if (!admin) { if (pics.length) kb.push(pics); }
  else kb.push([...pics, b("➕ תמונה", `i:${i.id}`), ...(isPlace(i) ? [b("📅 פוסטר שבועי", `w:${i.id}`)] : [])]);
  if (admin) kb.push([...(isPlace(i) || i.cat === "movies" || i.rank ? [b("⭐ דירוג", `s:${i.id}`)] : []), b("✏️ עריכה", `e:${i.id}`), b("🗑 מחיקה", `d:${i.id}`)]);
  kb.push(...extra);
  return { text: L.join("\n"), markup: back(kb, `c:${i.cat}`) };
}

/** a long list in pages of PER buttons, with next/previous and "page x/y" */
export const PER = 20;
export function paged<T>(all: T[], page: number, btn: (x: T) => Btn, nav: (p: number) => string): Btn[][] {
  const pages = Math.max(1, Math.ceil(all.length / PER)), p = Math.min(Math.max(0, page || 0), pages - 1);
  const r = rows(all.slice(p * PER, p * PER + PER).map(btn), 2);
  if (pages > 1) r.push([...(p < pages - 1 ? [b("הבא ⏩", nav(p + 1))] : []), b(`${p + 1}/${pages}`, nav(p)), ...(p > 0 ? [b("⏪ הקודם", nav(p - 1))] : [])]);
  return r;
}
/** items as buttons that open their cards */
export const itemButtons = (items: Item[], page: number, nav: (p: number) => string) =>
  paged(items, page, (i) => b(`${posterNow(i) ? "📌 " : ""}${i.title}`.slice(0, 60), `o:${i.id}`), nav);
/** cut text to fit in a button's data after a prefix (64 bytes) */
const fit = (prefix: string, s: string) => { while (new TextEncoder().encode(prefix + s).length > 64) s = s.slice(0, -1); return prefix + s; };

export function category(h: Hub, k: string, page = 0, admin = false): Screen {
  const items = h.items.filter((i) => i.cat === k);
  return { text: `<b>${esc(h.cats[k])}</b> · ${items.length} פריטים${items.length ? "" : "\nאין עדיין פריטים."}`, markup: back([...itemButtons(items, page, (p) => `c:${k}:${p}`), ...(admin ? [[b("➕ הוספה כאן", `a:${k}`)]] : [])], "C", k === "places" ? ALL : undefined) };
}
export const categories = (h: Hub): Screen => ({
  text: "📂 איזו קטגוריה?",
  markup: back(rows(Object.entries(h.cats).map(([k, v]) => b(`${v} (${h.items.filter((i) => i.cat === k).length})`, `c:${k}`)), 2)),
});

export function search(h: Hub, q: string, page = 0): Screen {
  const s = q.toLowerCase();
  const hits = h.items.filter((i) => JSON.stringify(i).toLowerCase().includes(s));
  if (!hits.length) return { text: `לא נמצא כלום ל"${esc(q)}".`, markup: back([[b("🔎 חיפוש אחר", "S")]]) };
  return { text: `🔎 "${esc(q)}" · ${hits.length} תוצאות`, markup: back([...itemButtons(hits, page, (p) => fit(`q:${p}:`, q)), [b("🔎 חיפוש אחר", "S")]]) };
}

export const stars = (i: Item): Screen => ({
  text: `⭐ דירוג ל<b>${esc(i.title)}</b>`,
  markup: back([[1, 2, 3, 4, 5].map((n) => b("★".repeat(n), `s:${i.id}:${n}`)).reverse(), [b("בלי דירוג", `s:${i.id}:0`)]], `o:${i.id}`),
});

export const FIELDS: Record<string, string> = { title: "כותרת", body: "תוכן", url: "קישור", tags: "תגיות", addr: "כתובת", code: "קוד", keys: "קיצור מקלדת" };
export function editMenu(i: Item): Screen {
  const f = ["title", "body", "url", "tags", ...(isPlace(i) ? ["addr"] : []), ...(i.code || i.cat === "scripts" ? ["code"] : []), ...(i.keys || i.cat === "shortcuts" ? ["keys"] : [])];
  return { text: `✏️ מה לשנות ב<b>${esc(i.title)}</b>?`, markup: back(rows(f.map((k) => b(FIELDS[k], `f:${i.id}:${k}`)), 2), `o:${i.id}`) };
}
const current = (i: Item, f: string) => (f === "tags" ? i.tags.join(" ") : f === "keys" ? (i.keys || []).join(" + ") : String(i[f as keyof Item] ?? ""));
export function editAsk(i: Item, f: string): Screen {
  const now = current(i, f);
  const hint = f === "tags" ? "מילים עם רווח ביניהן" : f === "keys" ? "מקשים עם + ביניהם, למשל Ctrl + C" : f === "url" ? "קישור שמתחיל ב-https://" : "";
  return {
    text: `${ASK.edit} ${FIELDS[f]} חדש ל${esc(i.title)} #${i.id} ~${f}\n${hint ? hint + "\n" : ""}${now ? `עכשיו: <code>${esc(now.slice(0, 800))}</code>\n` : ""}${f === "title" ? "" : "שלח - כדי למחוק."}`,
    markup: force(FIELDS[f]),
  };
}
/** the item after a field edit, or an error to show */
export function applyEdit(i: Item, f: string, raw: string): Item | string {
  const v = raw.trim();
  if (!(f in FIELDS)) return "שדה לא מוכר.";
  if (f === "title") return v && v !== "-" ? { ...i, title: v } : "כותרת לא יכולה להיות ריקה.";
  if (v === "-") { const o = { ...i }; if (f === "tags") o.tags = []; else delete o[f as keyof Item]; return o; }
  if (f === "url" && !/^https?:\/\/\S+$/i.test(v)) return "קישור צריך להתחיל ב-https://";
  if (f === "tags") return { ...i, tags: [...new Set(v.split(/[\s,]+/).map((t) => t.replace(/^#/, "")).filter(Boolean))] };
  if (f === "keys") return { ...i, keys: v.split("+").map((k) => k.trim()).filter(Boolean) };
  return { ...i, [f]: v };
}

export const confirmDelete = (i: Item): Screen => ({
  text: `🗑 למחוק את <b>${esc(i.title)}</b>?\nזה מוחק גם את התמונות שהעלית אליו.`,
  markup: { inline_keyboard: [[b("✅ כן, למחוק", `D:${i.id}`), b("ביטול", `o:${i.id}`)]] },
});

export function help(h: Hub, admin = false): string {
  return [
    "<b>איך משתמשים</b>",
    `• /start פותח את התפריט. כל פריט נפתח ככרטיס עם כפתורים: ${admin ? "תמונות, דירוג, עריכה, מחיקה, ניווט" : "תמונות, ניווט, קישור"}.`,
    "• סתם מילה = חיפוש.",
    "• <code>פרמטה תמונות</code> = גלריית התמונות של מקום.",
    ...(admin ? [
      "",
      "<b>תמונות למקומות</b>",
      "• תמונה + כיתוב <code>פרמטה שבועי</code> = פוסטר השבוע, נעוץ באתר עד מוצאי שבת.",
      "• תמונה + כיתוב <code>מיגדלור</code> = עוד תמונה למקום.",
    ] : []),
    "",
    "<b>פקודות</b>",
    ...Object.entries(h.cats).map(([k, v]) => `/${k} · ${esc(v)}`),
    ...FIXED_CMDS.filter(([k]) => k !== "start" && (admin || (k !== "add" && k !== "delete"))).map(([k, d]) => `/${k} · ${esc(d)}`),
    "/myid · הקוד שלך, כדי לקבל הרשאת מנהל",
  ].join("\n");
}

/** "מיגדלור" finds "המיגדלור": exact name first, then a name that contains it */
export function find(h: Hub, name: string) {
  const n = (s: string) => s.replace(/["'׳״]/g, "").trim().toLowerCase();
  const q = n(name);
  if (!q) return [];
  const exact = h.items.filter((i) => n(i.title) === q || n(i.title) === "ה" + q);
  return exact.length ? exact : h.items.filter((i) => n(i.title).includes(q));
}
export function one(h: Hub, name: string): Item | string {
  const f = find(h, name);
  if (f.length === 1) return f[0];
  return f.length ? `יש כמה: ${f.map((i) => esc(i.title)).join(", ")}. כתוב שם מדויק יותר.` : `לא מצאתי פריט בשם "${esc(name)}".`;
}

/** gallery slides: an item's images (this week's poster first), or every poster of this week */
export type Slide = { src: string; cap: string; id: number };
export const itemSlides = (i: Item): Slide[] =>
  [...(posterNow(i) ? [i.week!.img] : []), ...(i.imgs || [])].map((src, k) => ({ src, id: i.id, cap: `${i.title}${posterNow(i) && k === 0 ? " · 📌 פוסטר השבוע" : ""}` }));
export const weekSlides = (h: Hub): Slide[] => h.items.filter(posterNow).map((i) => ({ src: i.week!.img, id: i.id, cap: `📌 ${i.title} · אירועי השבוע` }));

/** every place as text with its address, a page at a time (a Telegram message holds 4096 characters) */
export function placeList(h: Hub, page = 0): Screen {
  const all = places(h), per = 40, pages = Math.max(1, Math.ceil(all.length / per)), p = Math.min(Math.max(page, 0), pages - 1);
  const lines = all.slice(p * per, p * per + per).map((i) => `• <b>${esc(i.title)}</b>${i.addr ? " · " + esc(i.addr) : ""}`);
  const nav: Btn[] = [...(p < pages - 1 ? [b("הבא ⏩", `P:${p + 1}`)] : []), ...(pages > 1 ? [b(`${p + 1}/${pages}`, `P:${p}`)] : []), ...(p > 0 ? [b("⏪ הקודם", `P:${p - 1}`)] : [])];
  return { text: `📋 <b>כל המקומות</b> · ${all.length}\n\n${lines.join("\n") || "אין עדיין מקומות."}`, markup: back(nav.length ? [nav] : [], "L") };
}
