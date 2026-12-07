"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
const noSub = () => () => {};
import type { Cats, Item } from "@/lib/types";
import { useHebBar } from "./useHebBar";
import { CalStrip } from "./CalStrip";
import { Shatter } from "./Shatter";
import { weekStart } from "@/lib/week";

// stored links are shown only if they are web addresses: a javascript: link would run code on click
const safe = (u?: string) => (/^https?:\/\//i.test(String(u || "")) ? u! : "#");
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

const I = {
  tg: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13 1.4 11.5c-1-.3-1-1 .2-1.5L20.6 2.8c.9-.3 1.6.2 1.3 1.5z" /></svg>,
  eye: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  // Waze and Google Maps marks from Simple Icons (CC0)
  waze: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z" /></svg>,
  maps: <svg viewBox="0 0 24 24" fill="#1a73e8" aria-hidden="true"><path d="M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z" /></svg>,
};

function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<]+)/g);
  return <>{parts.map((p, k) => (k % 2 ? <a key={k} href={p} target="_blank" rel="noopener">{host(p)}</a> : p))}</>;
}

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button className="copy" onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200); }}>{done ? "✓ הועתק" : "העתק"}</button>;
}

/* places: browse with arrows, dots or a swipe; it also turns by itself. A photo that fails is dropped;
   when none are left, Wikimedia Commons is searched once, and if that fails too the strip is hidden. */
function Slides({ imgs, title, q, media }: { imgs: string[]; title: string; q: string; media: (s: string) => string }) {
  const [list, setList] = useState(() => imgs.map(media));
  const [on, setOn] = useState(0);
  const [hold, setHold] = useState(false);
  const [gone, setGone] = useState(false);
  const tried = useRef(false);
  const x0 = useRef<number | null>(null);
  const n = list.length;
  const go = (d: number) => setOn((k) => (k + d + n) % n);

  useEffect(() => {
    if (n < 2 || hold) return;
    const t = setInterval(() => { if (!document.hidden) setOn((k) => (k + 1) % n); }, 3800);
    return () => clearInterval(t);
  }, [n, hold]);

  async function drop(src: string) {
    // a stored image may not be on jsDelivr yet: try GitHub directly once before giving up on it
    if (src.includes("cdn.jsdelivr.net/gh/")) {
      const raw = src.replace(/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^@]+)@([^/]+)\//, "raw.githubusercontent.com/$1/$2/$3/");
      setList((l) => l.map((s) => (s === src ? raw : s)));
      return;
    }
    const left = list.filter((s) => s !== src);
    setList(left);
    setOn((k) => Math.min(k, Math.max(0, left.length - 1)));
    if (left.length || tried.current) { if (!left.length) setGone(true); return; }
    tried.current = true;
    try {
      const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=1&gsrsearch=${encodeURIComponent("filetype:bitmap " + q)}&prop=imageinfo&iiprop=url&iiurlwidth=800`;
      const p = Object.values(((await (await fetch(u)).json()).query?.pages || {}) as Record<string, { imageinfo?: { thumburl?: string }[] }>)[0];
      const found = p?.imageinfo?.[0]?.thumburl;
      if (found) setList([found]); else setGone(true);
    } catch { setGone(true); }
  }

  if (gone || !n) return null;
  return (
    <div className="slides" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
      onPointerDown={(e) => { x0.current = e.clientX; }}
      onPointerUp={(e) => { if (x0.current === null) return; const dx = e.clientX - x0.current; x0.current = null; if (Math.abs(dx) > 40) go(dx > 0 ? 1 : -1); }}>
      {list.map((s, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s} src={s} alt={k === on ? title : ""} loading="lazy" referrerPolicy="no-referrer" className={k === on ? "on" : ""} onError={() => drop(s)} draggable={false} />
      ))}
      {n > 1 && <>
        <button className="nav prev" onClick={() => go(-1)} aria-label="התמונה הקודמת">❯</button>
        <button className="nav next" onClick={() => go(1)} aria-label="התמונה הבאה">❮</button>
        <span className="count">{on + 1}/{n}</span>
        <div className="dots">{list.map((s, k) => <button key={s} className={k === on ? "on" : ""} onClick={() => setOn(k)} aria-label={`תמונה ${k + 1}`} />)}</div>
      </>}
    </div>
  );
}

/* "show": JS runs in a sandboxed frame that reports its own height, so the whole result is visible;
   the dialog scrolls only when that is taller than the screen. An Excel formula is explained instead. */
function ShowFrame({ code }: { code: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(120);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.source === ref.current?.contentWindow && typeof e.data?.hubH === "number") setH(Math.max(60, Math.ceil(e.data.hubH) + 4)); };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, []);
  const doc = `<!doctype html><html dir="rtl"><body style="font:18px Heebo,Arial,sans-serif;margin:16px;color:#111">${code.replace(/src=(["'])\/\//g, "src=$1https://")}
<script>const s=()=>parent.postMessage({hubH:document.documentElement.scrollHeight},'*');addEventListener('load',s);new ResizeObserver(s).observe(document.body);setTimeout(s,1500)<\/script></body></html>`;
  return <iframe ref={ref} sandbox="allow-scripts" title="תצוגה" srcDoc={doc} style={{ height: h }} />;
}

function Card({ i, n, cats, onShow, media, pin }: { i: Item; n: number; cats: Cats; onShow: (i: Item) => void; media: (s: string) => string; pin: boolean }) {
  const logo = i.logo || (i.url && i.cat === "movies" ? `https://www.google.com/s2/favicons?domain=${host(i.url)}&sz=64` : "");
  const [logoOk, setLogoOk] = useState(true);
  const imgs = pin ? [i.week!.img, ...(i.imgs || [])] : i.imgs || [];
  return (
    <article className={"card" + (pin ? " pinned" : "")} style={{ animationDelay: `${Math.min(n, 12) * 45}ms` }}>
      {pin && <span className="pin-b">📌 אירועי השבוע</span>}
      {imgs.length ? <Slides key={imgs[0]} imgs={imgs} title={i.title} q={i.q || i.title} media={media} /> : null}
      <div className="c-top"><span>{cats[i.cat] || ""}</span></div>
      <h3>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo && logoOk && <img className="logo-ic" src={safe(logo)} alt="" referrerPolicy="no-referrer" onError={() => setLogoOk(false)} />}
        {i.title}
      </h3>
      {i.body && <p><Linkified text={i.body} /></p>}
      {i.keys && <div className="keys">{i.keys.map((k, x) => <span key={x} style={{ display: "contents" }}>{x > 0 && <span>+</span>}<kbd>{k}</kbd></span>)}</div>}
      {i.code && <pre className="code"><Copy text={i.code} />{i.code}</pre>}
      {i.rank ? <div className="stars">{"★".repeat(i.rank)}{"☆".repeat(5 - i.rank)}</div> : null}
      {i.addr && <div className="addr">📍 {i.addr}</div>}
      {(i.addr || i.url || i.run || i.links) && (
        <div className="acts">
          {i.run && <button className="act" onClick={() => onShow(i)}>{I.eye}<span className="t">הצג</span></button>}
          {i.url && <a className="act go" href={safe(i.url)} target="_blank" rel="noopener">כניסה ↗</a>}
          {(i.links || []).map((u) => <a key={u} className="act" href={safe(u)} target="_blank" rel="noopener">{host(u)}</a>)}
          {i.addr && <>
            <a className="act waze" href={`https://waze.com/ul?q=${encodeURIComponent(i.addr)}&navigate=yes`} target="_blank" rel="noopener">{I.waze}<span className="t">Waze</span></a>
            <a className="act gmaps" href={safe(i.maps || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(i.addr))} target="_blank" rel="noopener">{I.maps}<span className="t">Maps</span></a>
          </>}
        </div>
      )}
      <div className="c-tags">{i.tags.map((t) => <span key={t}>#{t}</span>)}</div>
    </article>
  );
}

export function Hub({ cats, items, bot, cdn }: { cats: Cats; items: Item[]; bot: string; cdn: string }) {
  const [cat, setCat] = useState("all");
  const [onTags, setOnTags] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [show, setShow] = useState<Item | null>(null);
  const [toast, setToast] = useState("");
  const dlg = useRef<HTMLDialogElement>(null);
  const qRef = useRef<HTMLInputElement>(null);
  const repaint = useRef<() => void>(() => {});
  const bar = useHebBar(() => repaint.current());
  const media = (s: string) => (s.startsWith("media/") ? cdn + s : s);

  const allTags = useMemo(() => {
    const n = new Map<string, number>();
    items.filter((i) => cat === "all" || i.cat === cat).flatMap((i) => i.tags).forEach((t) => n.set(t, (n.get(t) || 0) + 1));
    return [...n].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [items, cat]);
  const pick = (k: string) => { setCat(k); setOnTags([]); };
  const ql = q.trim().toLowerCase();
  const list = items.filter((i) => (cat === "all" || i.cat === cat) && onTags.every((t) => i.tags.includes(t)) &&
    (!ql || [i.title, i.body, i.code, i.url, i.addr, i.desc, (i.links || []).join(" "), i.tags.join(" ")].join(" ").toLowerCase().includes(ql)));
  // set after mount so the server HTML and the first client render agree
  const week = useSyncExternalStore(noSub, weekStart, () => "");
  const pinned = (i: Item) => !!week && i.week?.from === week;
  list.sort((a, b) => Number(pinned(b)) - Number(pinned(a)));

  useEffect(() => { if (show) dlg.current?.showModal(); }, [show]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "/" && document.activeElement !== qRef.current) { e.preventDefault(); qRef.current?.focus(); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  const say = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2200); };

  function spotlight(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const c = (e.target as HTMLElement).closest<HTMLElement>(".card"); if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px");
    c.style.transform = `perspective(800px) rotateX(${(e.clientY - r.top - r.height / 2) / -25}deg) rotateY(${(e.clientX - r.left - r.width / 2) / 25}deg)`;
  }
  function unspot(e: React.PointerEvent) {
    const c = (e.target as HTMLElement).closest<HTMLElement>(".card");
    if (c && !c.contains(e.relatedTarget as Node)) c.style.transform = "";
  }

  return (
    <>
      <nav className="bar">
        <div className="logo">My<b>/</b>Hub</div>
        <CalStrip b={bar} />
        <div className="sp" />
        <a className="chip-btn bot" href={bot ? `https://t.me/${bot}` : "#"} target="_blank" rel="noopener" title="פתיחת הבוט בטלגרם"
          onClick={(e) => { if (!bot) { e.preventDefault(); say("הבוט עוד לא מחובר. מחברים אותו מדף הניהול."); } }}>{I.tg}<span className="lbl">{bot ? "@" + bot : "לבוט"}</span></a>
        <button className="chip-btn" onClick={bar.toggleSkin} title="החלפת סגנון (אוטומטי: B ביום, A בלילה)"><span className="lbl">סגנון: </span>{bar.skin === "neon" ? "A · Neon" : "B · Paper"}</button>
        <button className="chip-btn" onClick={bar.toggleTheme} aria-label="מצב כהה/בהיר">◐</button>
        <a className="chip-btn" href="/admin" title="כניסת מנהל">🔒 <span className="lbl">ניהול</span></a>
      </nav>

      <header className="hero">
        <Shatter repaint={repaint} />
        <div className="hero-in">
          <div className="kicker">Personal · Hub · 2026</div>
          <h1>כל מה<br />שאני צריך.</h1>
          <p>קיצורים, סקריפטים, קישורים, סרטים ומקומות. במקום אחד, מהאתר או מהטלגרם.</p>
        </div>
        <div className="hint">הזז את העכבר ↓ גלול</div>
      </header>

      <main>
        <div className="head">
          <h2>המאגר</h2>
          <label className="search"><span>⌕</span><input ref={qRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש בכל המאגר…" autoComplete="off" /><kbd>/</kbd></label>
          <div className="views">
            <button className="chip-btn" aria-pressed={view === "grid"} onClick={() => setView("grid")}>▦ כרטיסים</button>
            <button className="chip-btn" aria-pressed={view === "table"} onClick={() => setView("table")}>☰ טבלה</button>
            <a className="chip-btn" href="/designs" title="כל העיצובים שנבנו לאתר">🎨 עיצובים</a>
          </div>
        </div>
        <div className="cats">
          <button className="chip-btn" aria-pressed={cat === "all"} onClick={() => pick("all")}>הכול</button>
          {Object.entries(cats).map(([k, v]) => (
            <button key={k} className="chip-btn" aria-pressed={cat === k} onClick={() => pick(k)}>{v} <small>{items.filter((i) => i.cat === k).length}</small></button>
          ))}
        </div>
        <div className="tags">
          {allTags.map((t) => (
            <button key={t} className={"tag" + (onTags.includes(t) ? " on" : "")} onClick={() => setOnTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}>#{t}</button>
          ))}
        </div>

        {view === "grid" ? (
          <div className="grid" onPointerMove={spotlight} onPointerOut={unspot}>
            {list.length ? list.map((i, n) => <Card key={i.id} i={i} n={n} cats={cats} onShow={setShow} media={media} pin={pinned(i)} />) : <p style={{ color: "var(--mut)" }}>אין תוצאות</p>}
          </div>
        ) : (
          <table>
            <thead><tr><th>קטגוריה</th><th>כותרת</th><th>תוכן</th><th>תגיות</th></tr></thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td>{cats[i.cat] || ""}</td><td><b>{i.title}</b></td>
                  <td>{i.code ? <code>{i.code.split("\n")[0].slice(0, 80)}</code> : i.keys ? i.keys.join("+") : i.url ? <a href={safe(i.url)} target="_blank" rel="noopener">{host(i.url)}</a> : i.addr || i.body || ""}</td>
                  <td>{i.tags.map((t) => "#" + t).join(" ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>

      <dialog ref={dlg} onClose={() => setShow(null)} onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }}>
        {show && <>
          <div className="dl-h"><h4>{show.title}</h4><button className="chip-btn" onClick={() => dlg.current?.close()} aria-label="סגירה">✕</button></div>
          <div className="dl-b">
            {show.desc && <div className="note">{show.desc}</div>}
            {show.run === "html" && show.code ? <ShowFrame code={show.code} /> : (() => {
              const out = show.ex === "weekday" ? new Intl.DateTimeFormat("he-IL", { weekday: "long" }).format(new Date()) : bar.hebPlain;
              return <>
                {out && <div className="out"><small>היום התא יציג בערך:</small>{out}</div>}
                <pre className="code"><Copy text={show.code || ""} />{show.code}</pre>
              </>;
            })()}
          </div>
        </>}
      </dialog>
      <div className={"toast" + (toast ? " on" : "")} role="status">{toast}</div>
    </>
  );
}
