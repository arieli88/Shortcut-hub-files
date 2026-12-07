/* Server only. Reads and writes the hub: data/categories.json + one data/<slug>.json per category. */
import { revalidatePath, revalidateTag } from "next/cache";
import seed from "./seed.json";
import { commit, configured, readJson, purgeCdn, type Change } from "./github";
import type { Cats, Hub, Item } from "./types";

export type Loaded = Hub & { ready: boolean }; // ready=false: the repo has no data yet, showing the seed

export async function getHub(fresh = false): Promise<Loaded> {
  if (!configured()) return { ...(seed as Hub), ready: false };
  const cats = await readJson<Cats>("data/categories.json", fresh);
  if (!cats) return { ...(seed as Hub), ready: false };
  const lists = await Promise.all(Object.keys(cats).map((k) => readJson<Item[]>(`data/${k}.json`, fresh)));
  return { cats, items: lists.flatMap((l) => l || []), ready: true };
}

const json = (v: unknown) => JSON.stringify(v, null, 1) + "\n";
export const isStored = (src: string) => src.startsWith("media/");

/** Write what changed between two states as one commit. Deleted stored images go too (with history if squash). */
export async function save(prev: Loaded, next: Hub, message: string, drop: string[] = []) {
  if (!configured()) throw new Error("GITHUB_TOKEN לא הוגדר ב-Vercel: אי אפשר לשמור");
  const changes: Change[] = [];
  if (!prev.ready || json(prev.cats) !== json(next.cats)) changes.push({ path: "data/categories.json", content: json(next.cats) });
  const byCat = (h: Hub, k: string) => h.items.filter((i) => i.cat === k);
  for (const k of new Set([...Object.keys(prev.cats), ...Object.keys(next.cats)])) {
    if (!(k in next.cats)) { if (prev.ready) changes.push({ path: `data/${k}.json`, content: null }); continue; }
    const a = json(byCat(prev, k)), b = json(byCat(next, k));
    if (!prev.ready || a !== b) changes.push({ path: `data/${k}.json`, content: b });
  }
  for (const p of drop) changes.push({ path: p, content: null });
  if (!changes.length) return;
  await commit(message, changes, drop.length > 0);
  drop.forEach(purgeCdn);
  revalidateTag("hub", { expire: 0 });
  revalidatePath("/"); // the home page too, so the next visit already shows the change
}

/** stored images that no item uses any more after this change */
export function orphaned(prev: Hub, next: Hub) {
  const all = (h: Hub) => h.items.flatMap((i) => [...(i.imgs || []), ...(i.week ? [i.week.img] : [])]);
  const used = new Set(all(next));
  return [...new Set(all(prev))].filter((s) => isStored(s) && !used.has(s));
}

export const nextId = (h: Hub) => Math.max(0, ...h.items.map((i) => i.id)) + 1;

/** keep only known fields with sane values: the bot and the admin both write through here */
export function clean(i: Partial<Item>, cats: Cats): Item {
  const web = (u?: string) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : undefined);
  const s = (v?: string) => (typeof v === "string" && v.trim() ? v : undefined);
  const arr = (v?: string[]) => (Array.isArray(v) ? v.map(String).map((x) => x.trim()).filter(Boolean) : []);
  if (!i.title?.trim()) throw new Error("חסרה כותרת");
  if (!i.cat || !(i.cat in cats)) throw new Error("קטגוריה לא קיימת");
  const out: Item = { id: Number(i.id), cat: i.cat, title: i.title.trim(), tags: arr(i.tags) };
  const set = <K extends keyof Item>(k: K, v: Item[K] | undefined) => { if (v !== undefined && !(Array.isArray(v) && !v.length)) out[k] = v; };
  set("body", s(i.body)?.trim());
  set("keys", arr(i.keys));
  set("code", s(i.code));
  set("run", i.run === "html" || i.run === "xl" ? i.run : undefined);
  set("desc", s(i.desc)?.trim());
  set("ex", s(i.ex));
  set("url", web(i.url));
  set("logo", web(i.logo));
  set("links", arr(i.links).filter((u) => web(u)));
  set("addr", s(i.addr)?.trim());
  set("maps", web(i.maps));
  set("q", s(i.q));
  set("rank", Number.isInteger(i.rank) && i.rank! >= 1 && i.rank! <= 5 ? i.rank : undefined);
  const img = (u?: string) => web(u) || (typeof u === "string" && /^media\/[\w./-]+\.webp$/.test(u) ? u : undefined);
  set("imgs", arr(i.imgs).filter((u) => img(u)));
  const w = i.week;
  if (w && img(w.img) && /^\d{4}-\d{2}-\d{2}$/.test(String(w.from))) out.week = { img: img(w.img)!, from: w.from };
  return out;
}
