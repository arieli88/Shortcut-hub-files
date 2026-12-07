// Self-check for lib/botui.ts (no network): npx jiti scripts/botui-check.ts
import assert from "node:assert";
import seed from "../lib/seed.json";
import type { Hub } from "../lib/types";
import { ASK, applyEdit, asked, card, categories, category, editAsk, editMenu, menu, one, search, stars } from "../lib/botui";
import { weekStart } from "../lib/week";

const hub = seed as Hub;
const fermata = hub.items.find((i) => i.title === "פרמטה")!;

// the target of a question survives the round trip through Telegram (first line ends with #id ~field)
assert.deepEqual(asked(editAsk(fermata, "body").text.replace(/<[^>]+>/g, "")), { kind: "edit", key: String(fermata.id), field: "body" });
assert.deepEqual(asked(`${ASK.add}📍 מקומות בילוי #places`), { kind: "add", key: "places", field: "" });
assert.deepEqual(asked(`${ASK.week} פרמטה #45\nנעוץ באתר`), { kind: "week", key: "45", field: "" });
assert.equal(asked("סתם הודעה"), null);

// edits
assert.equal(applyEdit(fermata, "url", "not a link"), "קישור צריך להתחיל ב-https://");
assert.deepEqual((applyEdit(fermata, "tags", "#a b,a") as typeof fermata).tags, ["a", "b"]);
assert.equal((applyEdit(fermata, "addr", "-") as typeof fermata).addr, undefined);
assert.equal(typeof applyEdit(fermata, "title", "-"), "string");

// "מיגדלור" finds "המיגדלור"
assert.equal((one(hub, "מיגדלור") as typeof fermata).title, "המיגדלור");

// every button's data fits Telegram's 64 bytes, on every screen
const withPoster = { ...fermata, week: { img: "media/places/x.webp", from: weekStart() } };
const screens = [card(fermata, hub.cats), card(withPoster, hub.cats), categories(hub), category(hub, "places"), search(hub, "ה"), stars(fermata), editMenu(fermata), { markup: menu("https://x.app") }];
for (const s of screens) for (const row of (s.markup as { inline_keyboard: { callback_data?: string }[][] }).inline_keyboard)
  for (const btn of row) if (btn.callback_data) assert.ok(Buffer.byteLength(btn.callback_data) <= 64, btn.callback_data);
assert.match(card(withPoster, hub.cats).text, /פוסטר לשבוע/);
console.log("botui ok:", screens.length, "screens");

// paging: 45 items → 3 pages of 20, next/previous only where they lead somewhere, long queries still fit 64 bytes
import { paged, PER } from "../lib/botui";
const many = Array.from({ length: 45 }, (_, k) => ({ ...fermata, id: 1000 + k, title: "מקום " + k }));
const p0 = paged(many, 0, (i) => ({ text: i.title, callback_data: `o:${i.id}` }), (p) => `c:places:${p}`);
assert.equal(p0.flat().filter((x) => "callback_data" in x && x.callback_data.startsWith("o:")).length, PER);
assert.deepEqual(p0.at(-1)!.map((x) => x.text), ["הבא ⏩", "1/3"]);
const p2 = paged(many, 9, (i) => ({ text: i.title, callback_data: `o:${i.id}` }), (p) => `c:places:${p}`);
assert.deepEqual(p2.at(-1)!.map((x) => x.text), ["3/3", "⏪ הקודם"]);
const longQ = search({ ...hub, items: [...hub.items, ...many.map((i) => ({ ...i, title: "מקום ארוך מאוד מאוד מאוד מאוד מאוד מאוד " + i.id }))] }, "מקום ארוך מאוד מאוד מאוד מאוד מאוד מאוד");
for (const row of (longQ.markup as { inline_keyboard: { callback_data?: string }[][] }).inline_keyboard)
  for (const btn of row) if (btn.callback_data) assert.ok(Buffer.byteLength(btn.callback_data) <= 64, btn.callback_data);
console.log("paging ok");

// a reader never gets a button that writes; an admin does
const WRITE = /^(A|G|W|I|[iwsefdDa]:)/;
const datas = (s: { markup?: object }) => (s.markup as { inline_keyboard: { callback_data?: string }[][] }).inline_keyboard.flat().map((x) => x.callback_data || "");
for (const s of [card(withPoster, hub.cats), category(hub, "places"), { markup: menu("https://x.app") }]) assert.ok(!datas(s).some((d) => WRITE.test(d)), datas(s).join(","));
assert.ok(datas(card(fermata, hub.cats, [], true)).some((d) => d.startsWith("e:")));
assert.ok(datas({ markup: menu("", true) }).includes("A"));
console.log("roles ok");

// the "all places" list: every place with its address, paged, and the middle button on the places screen
{
  const { placeList, category: cat } = await import("../lib/botui");
  const many = { cats: { places: "📍" }, items: Array.from({ length: 45 }, (_, n) => ({ id: n + 1, cat: "places", title: "מקום " + n, addr: "רחוב " + n })) } as never;
  const p0 = placeList(many, 0), p1 = placeList(many, 1);
  if (!p0.text.includes("רחוב 0") || p0.text.includes("רחוב 40") || !p1.text.includes("רחוב 44") || p0.text.length > 4096) throw new Error("placeList");
  const last = (cat(many, "places").markup as { inline_keyboard: { text: string }[][] }).inline_keyboard.at(-1)!.map((x: { text: string }) => x.text);
  if (last.join("|") !== "⬅️ חזרה|📋 הכל|🏠 תפריט") throw new Error("middle button: " + last.join("|"));
  console.log("all places ok");
}
