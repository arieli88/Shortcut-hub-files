"use client";
/* The date strip (day | date | Hebrew date | parasha | holiday) and the day/night look.
   Night = Tel Aviv sunset to sunrise: the Hebrew date reads "אור ל…" (the coming day) and the look is A (neon, dark).
   Day: B (paper, light). Hebcal answers are cached in localStorage, one fetch per endpoint per day. */
import { useCallback, useEffect, useRef, useState } from "react";

const TLV = 293397;
const noMarks = (s: string) => s.replace(/[֑-ׇ]/g, "");
const ymd = (d: Date) => d.toLocaleDateString("en-CA");

async function hebcal<T>(key: string, url: string): Promise<T> {
  const k = `hc:${key}`;
  try { const c = localStorage.getItem(k); if (c) return JSON.parse(c); } catch {}
  const j = await (await fetch(url)).json();
  try { localStorage.setItem(k, JSON.stringify(j)); } catch {}
  return j;
}

export type Bar = { day: string; greg: string; heb: string; night: boolean; parasha: string; holidays: string[]; skin: string; theme: string; hebPlain: string };

const savedTheme = () => { try { const t = localStorage.getItem("theme"); return t === "dark" || t === "light" ? t : ""; } catch { return ""; } };

export function useHebBar(onLook?: () => void) {
  const [b, setB] = useState<Bar>({ day: "", greg: "", heb: "", night: false, parasha: "", holidays: [], skin: "neon", theme: "dark", hebPlain: "" });
  const manual = useRef(false);
  const sun = useRef<[Date, Date] | null>(null);
  const look = useRef(onLook);
  look.current = onLook;

  const setLook = useCallback((skin: string, theme: string) => {
    const H = document.documentElement;
    H.dataset.skin = skin; H.dataset.theme = theme;
    setB((x) => ({ ...x, skin, theme }));
    look.current?.();
  }, []);

  useEffect(() => {
    let alive = true;
    const set = (p: Partial<Bar>) => alive && setB((x) => ({ ...x, ...p }));

    async function tick() {
      const now = new Date(), today = ymd(now);
      if (!sun.current || ymd(sun.current[0]) !== today) {
        try {
          const z = await hebcal<{ times: { sunrise: string; sunset: string } }>(`zman:${today}`, `https://www.hebcal.com/zmanim?cfg=json&geonameid=${TLV}&date=${today}`);
          sun.current = [new Date(z.times.sunrise), new Date(z.times.sunset)];
        } catch {}
      }
      const [rise, set_] = sun.current || [new Date(now).setHours(6, 0, 0, 0), new Date(now).setHours(18, 0, 0, 0)].map((t) => new Date(t)) as [Date, Date];
      const night = now < rise || now >= set_;
      const afterSunset = now >= set_;
      // the Hebrew day that the night belongs to: after sunset it is tomorrow's
      const target = new Date(now); if (afterSunset) target.setDate(target.getDate() + 1);
      const tYmd = ymd(target);
      const wd = (d: Date) => new Intl.DateTimeFormat("he-IL", { weekday: "long" }).format(d);
      set({ day: night ? `אור ל${wd(target)}` : wd(now), greg: now.toLocaleDateString("he-IL"), night });

      hebcal<{ heDateParts: { d: string; m: string; y: string } }>(`conv:${tYmd}`, `https://www.hebcal.com/converter?cfg=json&g2h=1&strict=1&date=${tYmd}`)
        .then((j) => { const p = j.heDateParts, s = `${p.d} ${p.m} ${p.y}`; set({ heb: night ? `אור ל${s}` : s, hebPlain: s.replace(/[״׳"']/g, "") }); })
        .catch(() => set({ heb: new Intl.DateTimeFormat("he-IL-u-ca-hebrew", { day: "numeric", month: "long" }).format(target) }));

      // holidays on today's date (Hebcal puts candle nights and eves on the evening's date), plus tomorrow's at night
      const tom = new Date(now); tom.setDate(tom.getDate() + 1);
      hebcal<{ items: { date: string; category: string; hebrew: string; title_orig: string }[] }>(`hol:${today}`,
        `https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&mod=on&nx=on&i=on&lg=he&start=${today}&end=${ymd(tom)}`)
        .then((j) => set({ holidays: [...new Set(j.items.filter((x) => (x.category === "holiday" || x.category === "roshchodesh") &&
          (x.date === today || (afterSunset && x.date === ymd(tom) && !/Candle/.test(x.title_orig)))).map((x) => noMarks(x.hebrew)))] }))
        .catch(() => {});

      hebcal<{ items: { category: string; title: string }[] }>(`shab:${today}`, `https://www.hebcal.com/shabbat?cfg=json&geonameid=${TLV}&M=on&lg=he`)
        .then((j) => { const p = j.items.find((x) => x.category === "parashat"); set({ parasha: p ? noMarks(p.title) : "" }); })
        .catch(() => {});

      if (!manual.current) { const want = night ? "neon" : "paper", theme = savedTheme() || (night ? "dark" : "light"); const H = document.documentElement.dataset; if (H.skin !== want || H.theme !== theme) setLook(want, theme); }
    }
    tick();
    const t = setInterval(tick, 60000);
    // drop old Hebcal answers
    try { Object.keys(localStorage).filter((k) => k.startsWith("hc:") && !k.includes(ymd(new Date())) && !k.includes(ymd(new Date(Date.now() + 864e5)))).forEach((k) => localStorage.removeItem(k)); } catch {}
    return () => { alive = false; clearInterval(t); };
  }, [setLook]);

  const toggleSkin = () => { manual.current = true; setLook(b.skin === "neon" ? "paper" : "neon", b.theme); };
  const toggleTheme = () => { const t = b.theme === "dark" ? "light" : "dark"; try { localStorage.setItem("theme", t); } catch {} setLook(b.skin, t); };
  return { ...b, toggleSkin, toggleTheme };
}

