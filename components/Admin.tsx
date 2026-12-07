"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { FIXED_CMDS, RESERVED, SLUG_RE, type Cats, type Item } from "@/lib/types";
import { useHebBar } from "./useHebBar";
import { CalStrip } from "./CalStrip";
import { weekStart } from "@/lib/week";

type Data = {
  cats: Cats; items: Item[]; ready: boolean; github: boolean; repo: string; branch: string;
  media: { path: string; size: number }[];
  bot: { token: boolean; username: string; ids: string[]; secret: boolean };
};
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const isWeb = (u: string) => /^https?:\/\//i.test(u || "");
const stored = (s: string) => s.startsWith("media/");
const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + "MB" : Math.round(n / 1024) + "KB");

async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init);
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = "/login"; throw new Error("צריך להתחבר"); }
  if (!r.ok) throw new Error(j.error || "שגיאה");
  return j as T;
}
const put = (url: string, body: unknown) => api(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** phone photos can be bigger than Vercel's 4.5MB upload limit: shrink to a JPEG first, the server makes the WebP */
async function shrink(f: File): Promise<Blob> {
  if (f.size < 3.5e6) return f;
  const bmp = await createImageBitmap(f);
  const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b || f), "image/jpeg", 0.88));
}

export function Admin() {
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState("items");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<null | { title: string; text: string; label: string; yes: () => void }>(null);
  const [edit, setEdit] = useState<Item | "new" | null>(null);
  const askRef = useRef<HTMLDialogElement>(null);
  const bar = useHebBar();

  const say = useCallback((t: string) => { setToast(t); setTimeout(() => setToast(""), 2600); }, []);
  const load = useCallback(async () => { try { setD(await api<Data>("/api/admin/data")); } catch (e) { say((e as Error).message); } }, [say]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (ask) askRef.current?.showModal(); }, [ask]);

  /** run a change, then reload from GitHub */
  async function act(fn: () => Promise<unknown>, done: string) {
    setBusy(true);
    try { await fn(); say(done); await load(); return true; }
    catch (e) { say((e as Error).message); return false; }
    finally { setBusy(false); }
  }
  const raw = (p: string) => (d ? `https://raw.githubusercontent.com/${d.repo}/${d.branch}/${p}` : "");
  const src = (s: string) => (stored(s) ? raw(s) : s);

  if (!d) return <div className="wrap"><p className="note">טוען מ-GitHub…</p><div className={"toast" + (toast ? " on" : "")}>{toast}</div></div>;

  const allImgs = d.items.flatMap((i) => (i.imgs || []).map((s) => ({ i, s })));
  const web = allImgs.filter((x) => !stored(x.s));
  const usedBy = (p: string) => d.items.filter((i) => i.imgs?.includes(p) || i.week?.img === p);
  const storedBytes = d.media.reduce((a, m) => a + m.size, 0);

  return (
    <div className={busy ? "busy" : ""}>
      <header className="bar">
        <a className="logo" href="/">My<b>/</b>Hub</a>
        <span className="badge">ADMIN</span>
        <CalStrip b={bar} />
        <div className="sp" />
        <button className="btn sm" onClick={bar.toggleSkin} title="אוטומטי: B ביום, A בלילה">{bar.skin === "neon" ? "A · Neon" : "B · Paper"}</button>
        <button className="btn sm" onClick={bar.toggleTheme} aria-label="מצב כהה/בהיר">◐</button>
        <a className="btn sm" href="/">← <span className="lbl">לאתר</span></a>
        <button className="btn sm" onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/"; }} title="יציאה">⏻ <span className="lbl">יציאה</span></button>
      </header>

      <div className="wrap">
        {!d.github && <div className="warn"><b>GitHub לא מחובר.</b> מוצגים נתוני ההתחלה ושמירה לא תעבוד. צריך להגדיר <code>GITHUB_TOKEN</code> ב-Vercel (ההסבר בלשונית &quot;איפה הנתונים&quot;).</div>}
        {d.github && !d.ready && <div className="warn"><b>המאגר ב-GitHub ריק.</b> <button className="btn sm pri" onClick={() => act(() => api("/api/admin/init", { method: "POST" }), "נתוני ההתחלה נשמרו ב-GitHub")}>העלאת נתוני ההתחלה</button></div>}

        <div className="top">
          <h1>ניהול המאגר</h1>
          <div className="stats">
            {([[d.items.length, "פריטים"], [Object.keys(d.cats).length, "קטגוריות"], [d.media.length, "תמונות אצלך"], [web.length, "תמונות ברשת"]] as const).map(([n, l]) => <div className="stat" key={l}><b>{n}</b><span>{l}</span></div>)}
          </div>
        </div>

        <div className="tabs" role="tablist">
          {[["items", "פריטים"], ["cats", "קטגוריות ופקודות בוט"], ["media", "תמונות וקבצים"], ["bot", "בוט"], ["data", "איפה הנתונים"]].map(([k, l]) => (
            <button key={k} className="tab" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {tab === "items" && <Items d={d} src={src} onEdit={setEdit} onDel={(i) => setAsk({ title: `למחוק את "${i.title}"?`, text: "הפריט יימחק מהאתר ומהבוט. תמונות שהועלו אליו יימחקו לגמרי, כולל מההיסטוריה ב-GitHub.", label: "מחיקה",
          yes: () => act(() => api(`/api/admin/item?id=${i.id}`, { method: "DELETE" }), "הפריט נמחק") })} />}
        {tab === "cats" && <CatsTab d={d} save={(cats, msg) => act(async () => { const r = await put("/api/admin/cats", cats) as { bot: string }; say(`${msg} · ${r.bot}`); }, msg)}
          onDel={(k) => setAsk({ title: `למחוק את "${d.cats[k]}"?`, text: `גם הפקודה /${k} תוסר מהבוט. הקטגוריה ריקה, אז שום פריט לא נמחק.`, label: "מחיקה",
            yes: () => { const c = { ...d.cats }; delete c[k]; act(() => put("/api/admin/cats", c), "נמחקה, גם מהבוט"); } })} />}
        {tab === "media" && <Media d={d} raw={raw} usedBy={usedBy} web={web} storedBytes={storedBytes}
          onDelStored={(p) => setAsk({ title: "מחיקה מלאה של התמונה?", text: "הקובץ יימחק מ-GitHub כולל ההיסטוריה, וגם מהמטמון של jsDelivr. אי אפשר לשחזר.", label: "מחיקה מלאה",
            yes: () => act(() => api(`/api/admin/media?path=${encodeURIComponent(p)}`, { method: "DELETE" }), "נמחקה לגמרי") })}
          onDelWeb={(i, s) => setAsk({ title: "להסיר את הקישור?", text: "רק הקישור יוסר מהפריט. התמונה עצמה לא שלך.", label: "הסרה",
            yes: () => act(() => put("/api/admin/item", { ...i, imgs: (i.imgs || []).filter((x) => x !== s) }), "הקישור הוסר") })} />}
        {tab === "bot" && <BotTab d={d} act={act} />}
        {tab === "data" && <DataTab d={d} />}
      </div>

      {edit && <Editor d={d} item={edit === "new" ? null : edit} src={src} say={say} onClose={() => setEdit(null)}
        onSave={(item) => act(() => put("/api/admin/item", item), item.id ? "נשמר. האתר מתעדכן תוך כמה שניות" : "נוסף פריט חדש")}
        onDel={(i) => setAsk({ title: `למחוק את "${i.title}"?`, text: "הפריט יימחק לגמרי, כולל תמונות שהועלו אליו.", label: "מחיקה",
          yes: () => { setEdit(null); act(() => api(`/api/admin/item?id=${i.id}`, { method: "DELETE" }), "הפריט נמחק"); } })} />}

      <dialog ref={askRef} style={{ width: "min(420px,calc(100vw - 20px))" }} onClose={() => setAsk(null)}>
        {ask && <div className="db">
          <h3 style={{ font: "700 18px var(--fb)" }}>{ask.title}</h3><p className="note">{ask.text}</p>
          <div className="inline"><button className="btn danger" onClick={() => { askRef.current?.close(); ask.yes(); }}>{ask.label}</button><button className="btn" onClick={() => askRef.current?.close()}>ביטול</button></div>
        </div>}
      </dialog>
      <div className={"toast" + (toast ? " on" : "")} role="status">{toast}</div>
    </div>
  );
}

/* ---------- items ---------- */
function Items({ d, src, onEdit, onDel }: { d: Data; src: (s: string) => string; onEdit: (i: Item | "new") => void; onDel: (i: Item) => void }) {
  const [q, setQ] = useState("");
  const [c, setC] = useState("");
  const ql = q.trim().toLowerCase();
  const L = d.items.filter((i) => (!c || i.cat === c) && (!ql || [i.title, i.body, i.code, i.url, i.addr, i.tags.join(" ")].join(" ").toLowerCase().includes(ql)));
  const sub = (i: Item) => i.keys?.join(" + ") || i.code?.split("\n")[0] || (i.url && host(i.url)) || i.addr || i.body?.split("\n")[0] || "";
  return (
    <section>
      <div className="tools">
        <input className="field q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש לפי כותרת, קוד, תגית…" autoComplete="off" />
        <select className="field" value={c} onChange={(e) => setC(e.target.value)}>
          <option value="">כל הקטגוריות</option>
          {Object.entries(d.cats).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn pri" onClick={() => onEdit("new")}>+ פריט חדש</button>
      </div>
      <div className="list">
        <div className="row head"><span /><span>פריט</span><span className="ct">קטגוריה</span><span>תגיות</span><span /></div>
        {L.length ? L.map((i) => (
          <div className="row" key={i.id}>
            <div className="th">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.imgs?.[0] ? <img src={src(i.imgs[0])} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => e.currentTarget.remove()} /> : (d.cats[i.cat] || "📁").split(" ")[0]}
            </div>
            <div className="ti"><b>#{i.id} · {i.title}</b><span>{sub(i)}</span></div>
            <div className="ct note">{d.cats[i.cat] || i.cat}</div>
            <div className="tg">{i.tags.map((t) => <span key={t}>#{t}</span>)}</div>
            <div className="act"><button className="btn sm" onClick={() => onEdit(i)}>עריכה</button><button className="btn sm danger" onClick={() => onDel(i)} aria-label="מחיקה">🗑</button></div>
          </div>
        )) : <div className="empty">אין פריטים שמתאימים לחיפוש</div>}
      </div>
    </section>
  );
}

/* ---------- categories = the bot's slash commands ---------- */
function CatsTab({ d, save, onDel }: { d: Data; save: (c: Cats, msg: string) => void; onDel: (k: string) => void }) {
  const E = Object.entries(d.cats);
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const move = (k: string, dir: number) => { const n = E.findIndex((x) => x[0] === k); const e = [...E]; [e[n], e[n + dir]] = [e[n + dir], e[n]]; save(Object.fromEntries(e), "הסדר עודכן"); };
  function add() {
    const s = slug.trim().toLowerCase();
    if (!SLUG_RE.test(s)) return setErr("באנגלית קטנה, ספרות או _ בלבד, עד 32 תווים, מתחיל באות");
    if (RESERVED.has(s)) return setErr(`/${s} היא פקודה קבועה של הבוט`);
    if (d.cats[s]) return setErr("המזהה כבר קיים");
    if (!name.trim()) return setErr("חסר שם");
    setErr(""); setSlug(""); setName("");
    save({ ...d.cats, [s]: name.trim() }, `נוספה /${s}`);
  }
  return (
    <section className="grid2">
      <div>
        <div className="box"><h3>קטגוריות</h3>
          <p>כל קטגוריה היא גם פקודה בבוט. שינוי שם, סדר או קטגוריה חדשה מעדכנים את תפריט ה-/ בטלגרם.</p>
          <div style={{ marginTop: 10 }}>
            {E.map(([k, v], n) => {
              const c = d.items.filter((i) => i.cat === k).length;
              return (
                <div className="cat-row" key={k}>
                  <div className="mv"><button disabled={!n} onClick={() => move(k, -1)} aria-label="למעלה">▲</button><button disabled={n === E.length - 1} onClick={() => move(k, 1)} aria-label="למטה">▼</button></div>
                  <input className="field" defaultValue={v} aria-label="שם הקטגוריה" onBlur={(e) => { const t = e.target.value.trim(); if (t && t !== v) save({ ...d.cats, [k]: t }, "השם עודכן"); }} />
                  <span className="cmd">/{k}</span><span className="note n">{c} פריטים</span>
                  <button className="btn sm danger" disabled={c > 0} title={c ? "יש בה פריטים" : undefined} onClick={() => onDel(k)}>מחיקה</button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="box"><h3>קטגוריה חדשה</h3><p>המזהה הוא גם שם הפקודה: אותיות באנגלית קטנות, ספרות וקו תחתון, עד 32 תווים.</p>
          <div className="inline">
            <input className="field" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="games" dir="ltr" maxLength={32} />
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="🎲 משחקים" />
            <button className="btn pri" onClick={add}>הוספה</button>
          </div>
          {err && <p className="note bad" style={{ marginTop: 8 }}>{err}</p>}
        </div>
      </div>
      <div className="box"><h3>כך זה נראה בטלגרם</h3><p>מה שרואים כשמקלידים / בצ׳אט עם הבוט.</p>
        <div className="tgmenu" style={{ marginTop: 12 }}>
          <div className="h"><div className="av">M/H</div><div><b>{d.bot.username ? "@" + d.bot.username : "My/Hub"}</b><span>בוט</span></div></div>
          <ul>
            {FIXED_CMDS.map(([k, t]) => <li className="fixed" key={k}><code>/{k}</code><span>{t}</span></li>)}
            {E.map(([k, v]) => <li key={k}><code>/{k}</code><span>{v}</span></li>)}
          </ul>
          <div className="in"><i>/</i>הודעה</div>
        </div>
        <div className="sync">{d.bot.token ? `${FIXED_CMDS.length + E.length} פקודות. כל שמירה כאן מעדכנת את הבוט` : "הבוט עוד לא מחובר: התפריט יישלח אליו בחיבור"}</div>
      </div>
    </section>
  );
}

/* ---------- media: stored in GitHub (WebP) vs links to the web ---------- */
function Media({ d, raw, usedBy, web, storedBytes, onDelStored, onDelWeb }: {
  d: Data; raw: (p: string) => string; usedBy: (p: string) => Item[]; web: { i: Item; s: string }[]; storedBytes: number;
  onDelStored: (p: string) => void; onDelWeb: (i: Item, s: string) => void;
}) {
  const [f, setF] = useState<"all" | "mine" | "web">("all");
  return (
    <section>
      <div className="box"><h3>אחסון ב-GitHub</h3>
        <p>תמונה שמעלים נשמרת כ-WebP דחוס (עד 1600px) ב-<a href={`https://github.com/${d.repo}`} target="_blank" rel="noopener">{d.repo.split("/")[1]}</a>. קישור לתמונה מהאינטרנט לא נשמר אצלך, רק הכתובת שלה.</p>
        <div className="meter"><i style={{ width: Math.max(d.media.length ? 1 : 0, Math.min(100, (storedBytes / 1073741824) * 100)) + "%" }} /></div>
        <p className="note">{d.media.length} תמונות אצלך, {kb(storedBytes)} מתוך 1GB מומלץ · {web.length} תמונות הן קישורים ברשת.</p>
      </div>
      <div className="filters">
        {([["all", "הכול", d.media.length + web.length], ["mine", "אצלי (GitHub)", d.media.length], ["web", "ברשת", web.length]] as const).map(([k, l, n]) => (
          <button key={k} className="btn sm" aria-pressed={f === k} onClick={() => setF(k)}>{l} · {n}</button>
        ))}
      </div>
      <div className="media">
        {f !== "web" && d.media.map((m) => {
          const u = usedBy(m.path);
          return (
            <div className="mf" key={m.path}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={raw(m.path)} alt="" loading="lazy" />
              <div><b>{u.length ? u.map((i) => i.title).join(", ") : "לא בשימוש"}</b><span className="where mine">📦 אצלך · WebP · {kb(m.size)}</span>
                <button className="btn sm danger" onClick={() => onDelStored(m.path)}>מחיקה מלאה</button></div>
            </div>
          );
        })}
        {f !== "mine" && web.map(({ i, s }) => (
          <div className="mf" key={i.id + s}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.opacity = ".15"; }} />
            <div><b>{i.title}</b><span className="where">🔗 {host(s)}</span><button className="btn sm danger" onClick={() => onDelWeb(i, s)}>הסרת הקישור</button></div>
          </div>
        ))}
      </div>
      {f === "mine" && !d.media.length && <p className="empty">עוד אין תמונות אצלך. מה שתעלה בעריכת פריט יישמר כאן כ-WebP.</p>}
    </section>
  );
}

/* ---------- bot ---------- */
function BotTab({ d, act }: { d: Data; act: (fn: () => Promise<unknown>, done: string) => Promise<boolean> }) {
  const [hook, setHook] = useState<{ webhook: string | null; pending?: number; error?: string | null } | null>(null);
  const check = useCallback(() => api<typeof hook>("/api/admin/bot").then(setHook).catch(() => {}), []);
  useEffect(() => { if (d.bot.token) check(); }, [d.bot.token, check]);
  const ok = (b: boolean) => <span className={b ? "okd" : "bad"}>{b ? "✓" : "✕"}</span>;
  return (
    <section className="grid2">
      <div className="box"><h3>הבוט בטלגרם</h3>
        <p>הבוט הוא כתובת webhook בתוך האתר (<code dir="ltr">/api/bot</code>), בלי שרת נפרד. הוא קורא וכותב לאותם קבצים ב-GitHub.</p>
        <div className="env">
          <div>{ok(d.bot.token)}<code>TELEGRAM_BOT_TOKEN</code><span>{d.bot.username ? "@" + d.bot.username : ""}</span></div>
          <div>{ok(d.bot.secret)}<code>TELEGRAM_WEBHOOK_SECRET</code></div>
          <div>{ok(d.bot.ids.length > 0)}<code>TELEGRAM_ALLOWED_IDS</code><span>{d.bot.ids.length} מנהלים · כל השאר רק קוראים</span></div>
          <div>{ok(Boolean(hook?.webhook))}<code>webhook</code><span dir="ltr" style={{ fontSize: 12 }}>{hook?.webhook || "לא מחובר"}</span></div>
        </div>
        {hook?.error && <p className="note bad" style={{ marginTop: 8 }}>שגיאה אחרונה מטלגרם: {hook.error}</p>}
        <div className="inline">
          <button className="btn pri" disabled={!d.bot.token || !d.bot.secret} onClick={async () => { if (await act(() => api("/api/admin/bot", { method: "POST" }), "הבוט מחובר והתפריט נשלח")) check(); }}>
            {hook?.webhook ? "חיבור מחדש ועדכון התפריט" : "חיבור הבוט"}</button>
        </div>
      </div>
      <div className="box"><h3>מי מורשה</h3>
        <p>הבוט עונה רק למי שהקוד שלו ברשימה. הקוד הוא Telegram ID מוצפן (hash), כך שהמספרים לא גלויים. מי שלא ברשימה מקבל מהבוט את הקוד שלו, מוכן להדבקה.</p>
        <div className="env">{d.bot.ids.map((id) => <div key={id}><code>{id}</code></div>)}{!d.bot.ids.length && <p className="note">אין עדיין.</p>}</div>
        <p className="note" style={{ marginTop: 8 }}>הרשימה נשמרת ב-Vercel ולא ב-GitHub הציבורי: Settings ← Environment Variables ← <code dir="ltr">TELEGRAM_ALLOWED_IDS</code>, מספרים מופרדים בפסיק. אחרי שינוי צריך Redeploy.</p>
      </div>
    </section>
  );
}

/* ---------- where the data lives ---------- */
function DataTab({ d }: { d: Data }) {
  const E = Object.keys(d.cats);
  const folders = [...new Set(d.media.map((m) => m.path.split("/")[1]))];
  const tree = [
    `${d.repo.split("/")[1]}/`,
    "├─ data/",
    "│  ├─ categories.json      ← השמות והסדר, גם לבוט",
    ...E.map((k, n) => `│  ${n < E.length - 1 ? "├" : "└"}─ ${(k + ".json").padEnd(19)} ${d.items.filter((i) => i.cat === k).length} פריטים`),
    "└─ media/",
    ...(folders.length ? folders.map((f, n) => `   ${n < folders.length - 1 ? "├" : "└"}─ ${(f + "/").padEnd(20)} ${d.media.filter((m) => m.path.split("/")[1] === f).length} קבצי WebP`) : ["   └─ (ריק)"]),
  ].join("\n");
  const sample = d.items.find((i) => i.cat === "places") || d.items[0];
  function exportJson() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ cats: d.cats, items: d.items }, null, 1)], { type: "application/json" }));
    a.download = "myhub-export.json"; a.click(); URL.revokeObjectURL(a.href);
  }
  return (
    <section>
      <div className="box"><h3>איפה הנתונים יושבים</h3>
        <p>הכול ב-repo אחד ב-GitHub: הטקסט בקבצי JSON, קובץ לכל קטגוריה, והתמונות לידם. האתר והבוט רצים ב-Vercel וכותבים לאותו מקום. אין מסד נתונים ואין שרת נוסף.</p>
        <div className="flow">
          <div className="node"><b>האתר + דף הניהול</b><span>Next.js ב-Vercel</span></div><div className="arrow">↔</div>
          <div className="node db"><b>GitHub</b><span dir="ltr">{d.repo}</span></div><div className="arrow">↔</div>
          <div className="node"><b>הבוט</b><span>webhook באותו אתר</span></div>
        </div>
        <p className="note" style={{ marginTop: 10 }}>מצב: {d.github ? (d.ready ? "מחובר, הנתונים נקראים מ-GitHub" : "מחובר, המאגר עוד ריק") : "לא מחובר, מוצגים נתוני ההתחלה מהקוד"}</p>
      </div>
      <div className="grid2" style={{ marginTop: 14 }}>
        <div className="box"><h3>מבנה הקבצים</h3><div className="tree">{tree}</div>
          <p className="note" style={{ marginTop: 8 }}>האתר קורא את הקבצים פעם אחת ושומר עותק מוכן. כל שמירה כאן או בבוט מרעננת אותו.</p></div>
        <div className="box"><h3>פריט אחד בקובץ</h3><div className="tree">{sample ? JSON.stringify(sample, (k, v) => (typeof v === "string" && v.length > 60 ? v.slice(0, 57) + "…" : v), 2) : ""}</div></div>
      </div>
      <div className="box"><h3>מה קורה כששומרים</h3>
        <ol className="steps">
          <li>שומרים כאן (אחרי כניסה בסיסמה), או שולחים הודעה לבוט (רק מ-ID מורשה).</li>
          <li>השרת ב-Vercel כותב commit אחד לקבצים שהשתנו. תמונה חדשה הופכת ל-WebP ונשמרת ב-<code dir="ltr">media/</code>.</li>
          <li>העותק של האתר מתרענן, והשינוי מופיע תוך כמה שניות.</li>
          <li>מחיקה של תמונה שלך: השרת מחליף את כל ההיסטוריה ב-commit אחד נקי ומנקה את jsDelivr, כך שלא נשאר עותק.</li>
        </ol></div>
      <div className="box"><h3>מגבלות (הכול חינם)</h3>
        <div className="lim">
          <div><b>1GB</b><span>גודל מומלץ ל-repo</span></div>
          <div><b>4.5MB</b><span>תמונה אחת בהעלאה (מוקטנת לפני)</span></div>
          <div><b>5,000</b><span>פעולות GitHub בשעה</span></div>
          <div><b>~150KB</b><span>תמונה אחרי כיווץ ל-WebP</span></div>
        </div>
        <div className="inline"><button className="btn" onClick={exportJson}>ייצוא JSON (גיבוי)</button></div>
      </div>
    </section>
  );
}

/* ---------- editor ---------- */
const GROUPS: Record<string, string> = { keys: "קיצור מקלדת", code: "קוד", url: "קישור", links: "עוד קישורים", addr: "כתובת", rank: "דירוג", imgs: "תמונות", week: "פוסטר שבועי" };
const DEF: Record<string, string[]> = { shortcuts: ["keys"], scripts: ["code"], tools: ["code", "url"], links: ["url"], movies: ["url", "rank"], places: ["addr", "rank", "imgs", "week"], notes: [] };

function Editor({ d, item, src, say, onClose, onSave, onDel }: {
  d: Data; item: Item | null; src: (s: string) => string; say: (t: string) => void; onClose: () => void;
  onSave: (i: Item) => Promise<boolean>; onDel: (i: Item) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [v, setV] = useState<Item>(() => item ? { ...item } : { id: 0, cat: Object.keys(d.cats)[0], title: "", tags: [] });
  const [shown, setShown] = useState(() => new Set([...(DEF[v.cat] || []), ...Object.keys(GROUPS).filter((g) => {
    const x = v[g as keyof Item]; return Array.isArray(x) ? x.length : x;
  })]));
  const [tagIn, setTagIn] = useState("");
  const [imgUrl, setImgUrl] = useState("");
  const [up, setUp] = useState(0);
  useEffect(() => { ref.current?.showModal(); }, []);
  const set = <K extends keyof Item>(k: K, x: Item[K]) => setV((o) => ({ ...o, [k]: x }));
  const show = (g: string, on: boolean) => setShown((s) => { const n = new Set(s); if (on) n.add(g); else n.delete(g); return n; });

  async function upload(files: FileList | null, poster = false) {
    if (!files) return;
    for (const f of [...files].filter((x) => x.type.startsWith("image/"))) {
      setUp((n) => n + 1);
      try {
        const fd = new FormData(); fd.append("file", await shrink(f), f.name); fd.append("cat", v.cat);
        const r = await api<{ path: string; before: number; after: number }>("/api/admin/upload", { method: "POST", body: fd });
        setV((o) => (poster ? { ...o, week: { img: r.path, from: weekStart() } } : { ...o, imgs: [...(o.imgs || []), r.path] }));
        say(`נשמר כ-WebP: ${kb(f.size)} ← ${kb(r.after)}`);
      } catch (e) { say((e as Error).message); }
      finally { setUp((n) => n - 1); }
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!v.title.trim()) return say("חסרה כותרת");
    const links = [v.url, v.logo, v.maps, ...(v.links || [])].filter((u) => u && u.trim());
    if (links.some((u) => !isWeb(u!.trim()))) return say("כל קישור צריך להתחיל ב-https://");
    const tags = tagIn.trim() && !v.tags.includes(tagIn.trim().replace(/^#/, "")) ? [...v.tags, tagIn.trim().replace(/^#/, "")] : v.tags;
    const out: Item = { id: v.id, cat: v.cat, title: v.title, tags, body: v.body, ex: v.ex, q: v.q };
    if (shown.has("keys")) out.keys = v.keys;
    if (shown.has("code")) { out.code = v.code; out.run = v.run; if (v.run) out.desc = v.desc; }
    if (shown.has("url")) { out.url = v.url; out.logo = v.logo; }
    if (shown.has("links")) out.links = v.links;
    if (shown.has("addr")) { out.addr = v.addr; out.maps = v.maps; }
    if (shown.has("rank")) out.rank = v.rank;
    if (shown.has("imgs")) out.imgs = v.imgs;
    if (shown.has("week")) out.week = v.week;
    if (await onSave(out)) ref.current?.close();
  }

  const G = (g: string, legend: string, children: React.ReactNode) => shown.has(g) && (
    <fieldset><legend>{legend}</legend><button type="button" className="x" onClick={() => show(g, false)} title="הסרת השדה">✕</button>{children}</fieldset>
  );
  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="dh"><h2>{item ? `עריכת פריט #${item.id}` : "פריט חדש"}</h2><button type="button" className="btn sm" onClick={() => ref.current?.close()} aria-label="סגירה">✕</button></div>
        <div className="db">
          <div className="l">קטגוריה
            <div className="catpick" role="radiogroup" aria-label="קטגוריה">
              {Object.entries(d.cats).map(([k, n]) => (
                <button type="button" key={k} role="radio" aria-checked={k === v.cat} onClick={() => { set("cat", k); (DEF[k] || []).forEach((g) => show(g, true)); }}>{n}</button>
              ))}
            </div>
          </div>
          <label className="l">כותרת<input className="field" value={v.title} onChange={(e) => set("title", e.target.value)} required placeholder="למשל: צילום מסך חלקי" autoFocus /></label>
          <label className="l">תיאור<textarea className="field" value={v.body || ""} onChange={(e) => set("body", e.target.value)} placeholder="מה זה, מתי משתמשים, הערות. קישורים הופכים ללחיצים." /></label>
          <label className="l">תגיות
            <div className="chips">
              {v.tags.map((t) => <span key={t}>#{t}<button type="button" onClick={() => set("tags", v.tags.filter((x) => x !== t))} aria-label="הסרה">✕</button></span>)}
              <input value={tagIn} list="tagList" placeholder="מקלידים ו-Enter" onChange={(e) => setTagIn(e.target.value)}
                onKeyDown={(e) => { if (e.key !== "Enter" && e.key !== ",") return; e.preventDefault(); const t = tagIn.trim().replace(/^#/, ""); if (t && !v.tags.includes(t)) set("tags", [...v.tags, t]); setTagIn(""); }} />
            </div>
            <datalist id="tagList">{[...new Set(d.items.flatMap((x) => x.tags))].map((t) => <option key={t} value={t} />)}</datalist>
          </label>

          {G("keys", "קיצור מקלדת", <input className="field" dir="ltr" placeholder="Win + Shift + S" value={(v.keys || []).join(" + ")} onChange={(e) => set("keys", e.target.value.split("+").map((s) => s.trim()))} />)}
          {G("code", "קוד / פקודה", <>
            <textarea className="field code-in" spellCheck={false} placeholder="winget upgrade --all" value={v.code || ""} onChange={(e) => set("code", e.target.value)} />
            <label className="l">כפתור &quot;הצג&quot; באתר
              <select className="field" value={v.run || ""} onChange={(e) => set("run", (e.target.value || undefined) as Item["run"])}>
                <option value="">בלי</option><option value="html">JS / CDN: מריץ בחלון</option><option value="xl">נוסחת אקסל: מסביר מה מוצג</option>
              </select></label>
            {v.run && <label className="l">מה הוא אמור להציג<textarea className="field" value={v.desc || ""} onChange={(e) => set("desc", e.target.value)} /></label>}
          </>)}
          {G("url", "קישור", <>
            <input className="field" dir="ltr" placeholder="https://" value={v.url || ""} onChange={(e) => set("url", e.target.value)} />
            <label className="l">לוגו (לא חובה)<input className="field" dir="ltr" placeholder="https://…/logo.png" value={v.logo || ""} onChange={(e) => set("logo", e.target.value)} /></label>
          </>)}
          {G("links", "עוד קישורים", <textarea className="field code-in" placeholder="קישור בכל שורה" style={{ minHeight: 70 }} value={(v.links || []).join("\n")} onChange={(e) => set("links", e.target.value.split("\n"))} />)}
          {G("addr", "כתובת", <>
            <input className="field" placeholder="רחוב ומספר, עיר" value={v.addr || ""} onChange={(e) => set("addr", e.target.value)} />
            <input className="field" dir="ltr" placeholder="קישור Google Maps (לא חובה)" value={v.maps || ""} onChange={(e) => set("maps", e.target.value)} />
            <p className="note">באתר יופיעו כפתורי Waze ו-Maps לפי הכתובת.</p>
          </>)}
          {G("rank", "דירוג", <div className="stars-in">{[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} className={n <= (v.rank || 0) ? "on" : ""} onClick={() => set("rank", n === v.rank ? undefined : n)} aria-label={`${n} כוכבים`}>★</button>))}</div>)}
          {G("imgs", "תמונות", <>
            <div className="imgs">{(v.imgs || []).map((s) => (
              <div className="im" key={s}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src(s)} alt="" referrerPolicy="no-referrer" />
                <small>{stored(s) ? "אצלך · WebP" : "ברשת · " + host(s)}</small>
                <button type="button" onClick={() => set("imgs", (v.imgs || []).filter((x) => x !== s))} aria-label="הסרה">✕</button>
              </div>))}</div>
            <div className="inline" style={{ margin: 0 }}>
              <input className="field" dir="ltr" placeholder="קישור לתמונה מהאינטרנט" value={imgUrl} onChange={(e) => setImgUrl(e.target.value)} />
              <button type="button" className="btn" onClick={() => { if (!isWeb(imgUrl.trim())) return say("צריך קישור שמתחיל ב-https://"); set("imgs", [...(v.imgs || []), imgUrl.trim()]); setImgUrl(""); }}>הוספה</button>
            </div>
            <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}>
              {up ? `מעלה ${up}…` : "גוררים לכאן תמונה או לוחצים להעלאה. השרת מכווץ אותה ל-WebP ושומר ב-GitHub."}
              <input type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
            </label>
            <p className="note">תמונה שהועלתה ולא נשמרה בפריט מופיעה בלשונית התמונות כ&quot;לא בשימוש&quot;.</p>
          </>)}
          {G("week", "פוסטר שבועי", <>
            {v.week && <div className="imgs"><div className="im">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(v.week.img)} alt="" referrerPolicy="no-referrer" />
              <small>{v.week.from === weekStart() ? "📌 נעוץ השבוע" : "שבוע " + v.week.from + " · לא מוצג"}</small>
              <button type="button" onClick={() => set("week", undefined)} aria-label="הסרה">✕</button>
            </div></div>}
            <label className="drop">
              {up ? "מעלה…" : "פוסטר של אירועי השבוע. נעוץ למעלה מיום ראשון עד מוצאי שבת של השבוע הזה, ואז נעלם."}
              <input type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files, true); e.target.value = ""; }} />
            </label>
          </>)}
          {Object.keys(GROUPS).some((g) => !shown.has(g)) && (
            <div className="add-g">עוד שדות: {Object.keys(GROUPS).filter((g) => !shown.has(g)).map((g) => <button type="button" key={g} className="btn sm" onClick={() => show(g, true)}>+ {GROUPS[g]}</button>)}</div>
          )}
        </div>
        <div className="df">
          <button className="btn pri" disabled={up > 0}>שמירה</button><button type="button" className="btn" onClick={() => ref.current?.close()}>ביטול</button>
          <div className="sp" />{item && <button type="button" className="btn danger" onClick={() => onDel(item)}>מחיקה</button>}
        </div>
      </form>
    </dialog>
  );
}
