/* every design made for the site: the 11 HTML mockups (public/mockups) and the Next.js style pages from the "cinematic-web" chat */
const mockups = [
  ["design-v1.html", "v1 · Shatter Dashboard", "הכיוון שנבחר. האתר הזה בנוי ממנו"],
  ["v2-tide.html", "v2 · Tide", "טכנולוגי"],
  ["v3-editorial.html", "v3 · Editorial", "מגזין"],
  ["v4-terminal.html", "v4 · HUB-OS", "רטרו, מסוף"],
  ["v5-brutal.html", "v5 · Brutal", "שובב"],
  ["v6-orbit.html", "v6 · Orbit", "יוקרה"],
  ["v7-pill.html", "v7 · Pill", "MotionSites"],
  ["v8-taste/index.html", "v8 · Product", "taste-skill"],
  ["v9-emil.html", "v9 · Craft", "Emil Kowalski"],
  ["v10-departures.html", "v10 · Departures", "Impeccable"],
  ["v11-reel.html", "v11 · Reel", "Remotion"],
];
const families = [
  { href: "calm", name: "רוגע ואוויר", biz: "מרפאת שקט · פיזיותרפיה", fx: "שמיים שמשתנים מזריחה לשקיעה בגלילה", bg: "#F7D9E3", ink: "#1E1E24", accent: "#B4532A" },
  { href: "editorial", name: "עריכתי", biz: "סטודיו קו · אדריכלות", fx: "גלריית חדרים אופקית", bg: "#F2EFE9", ink: "#111111", accent: "#C2410C" },
  { href: "luxury", name: "יוקרה כהה", biz: "בית זהב · תכשיטים", fx: "תמונה מתנפצת לרסיסי זהב", bg: "#0B0B0D", ink: "#EDE6DA", accent: "#C9A96E" },
  { href: "playful", name: "ברוטליסטי ושובב", biz: "פלאפל רוקט · פודטראק", fx: "לוחצים והפוסטר נשבר", bg: "#FFE600", ink: "#111111", accent: "#C62D00" },
  { href: "product", name: "תעשייתי · מוצר", biz: "TEMPO · שעון חכם", fx: "השעון מתפרק לחלקיו בגלילה", bg: "#E4E7EC", ink: "#1E2430", accent: "#2F6FEB" },
  { href: "camera", name: "תעשייתי · רקע", biz: "LUMEN · מצלמה", fx: "מצלמה ברקע שמתפרקת לאורך הדף", bg: "#DDE1E7", ink: "#1E2430", accent: "#2F6FEB" },
  { href: "tech", name: "טכנולוגי", biz: "נוירון · סטארטאפ AI", fx: "שדה WebGL וכותרת שמתפענחת", bg: "#05060A", ink: "#E6FFF6", accent: "#3DFFB2" },
  { href: "rtl-demo", name: "מעבדה", biz: "כל הרכיבים בעמוד אחד", fx: "לבדיקת אפקטים", bg: "#FFFFFF", ink: "#111111", accent: "#555555" },
];

export default function Designs() {
  return (
    <main className="min-h-screen bg-white text-[#111]">
      <header className="flex flex-wrap items-end justify-between gap-4 px-6 pb-8 pt-14 md:px-12">
        <div>
          <p className="text-sm tracking-widest text-neutral-500">My/Hub · עיצובים</p>
          <h1 className="mt-2 text-5xl font-bold md:text-6xl">כל העיצובים</h1>
          <p className="mt-3 max-w-xl text-lg text-neutral-600">גרסאות HTML של האתר, ועמודי סגנון מהצ׳אט &quot;סקילים עיצוב אתרים מתקדמים&quot;.</p>
        </div>
        <a href="/" className="rounded-full border border-neutral-300 px-5 py-2 hover:border-neutral-900">← חזרה ל-Hub</a>
      </header>

      <section className="px-6 md:px-12">
        <h2 className="mb-4 flex items-baseline gap-3 text-2xl font-bold">גרסאות HTML של האתר <a className="text-sm font-normal underline text-neutral-600" href="/mockups/index.html">הגלריה המקורית</a></h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mockups.map(([f, n, d]) => (
            <li key={f}>
              <a href={`/mockups/${f}`} className="block rounded-2xl border border-neutral-200 p-5 transition-colors hover:border-neutral-900">
                <b className="block text-xl">{n}</b><span className="text-neutral-600">{d}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="mb-4 px-6 text-2xl font-bold md:px-12">עמודי סגנון (cinematic-web)</h2>
        <ol>
          {families.map((f, i) => (
            <li key={f.href}>
              <a href={`/designs/${f.href}`} className="flex flex-wrap items-baseline gap-x-8 gap-y-1 px-6 py-9 transition-[padding] duration-300 hover:ps-10 md:px-12" style={{ background: f.bg, color: f.ink }}>
                <span className="font-mono text-sm opacity-60">0{i + 1}</span>
                <span className="text-4xl font-bold md:text-5xl">{f.name}</span>
                <span className="text-lg opacity-80">{f.biz}</span>
                <span className="ms-auto text-base" style={{ color: f.accent }}>{f.fx} ←</span>
              </a>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
