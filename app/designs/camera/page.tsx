import { Heebo, Inter } from "next/font/google";
import DotGrid from "@/components/reactbits/DotGrid";
import { FrameScroll, type FrameSequence } from "@/components/motion/FrameScroll";
import sequence from "@/public/explode/camera-seq/sequence.json";
import helmet from "@/public/explode/helmet-seq/sequence.json";

const he = Heebo({ subsets: ["hebrew", "latin"], weight: ["300", "500", "800"] });
const lat = Inter({ subsets: ["latin"], weight: ["400", "600"] });
export const metadata = { title: "LUMEN · מצלמה" };

// glass card with a hairline gradient border (21st.dev style)
const card =
  "relative max-w-sm rounded-3xl bg-white/70 p-7 shadow-[0_30px_60px_-30px_rgba(30,36,48,.45)] backdrop-blur-xl " +
  "before:pointer-events-none before:absolute before:inset-0 before:rounded-3xl before:p-px before:[background:linear-gradient(140deg,rgba(255,255,255,.9),rgba(47,111,235,.35),rgba(255,255,255,.4))] " +
  "before:[mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] before:[mask-composite:exclude]";

const chapters = [
  { tag: "01 · OPTICS", title: "זכוכית שרואה רחב", body: "אלמנט קדמי מצופה ומגן אור בצורת פטלים, שחוסם אור צד בלי להיכנס לפריים בזווית רחבה." },
  { tag: "02 · CONTROL", title: "הכל מתחת לאגודל", body: "גלגל פיקוד, גלגל משנה ושני לחצני פונקציה. משנים חשיפה בלי להוריד את העין מהעינית." },
  { tag: "03 · BODY", title: "גוף שנבנה לשטח", body: "שלדת מגנזיום, אחיזת גומי מחוספסת ובית פנטפריזמה אטום לאבק ולטיפות." },
];

export default function Camera() {
  return (
    <main className={`${he.className} relative text-[#1E2430]`}>
      <style>{`@keyframes shine{to{background-position:-200% 0}}@media (prefers-reduced-motion:reduce){.shine{animation:none!important}}`}</style>
      {/* React Bits background: dots that light up around the cursor */}
      <div className="fixed inset-0 -z-20" style={{ background: "radial-gradient(ellipse at 40% 40%, #FFFFFF, #E6E9EE 75%)" }}>
        <DotGrid dotSize={3} gap={22} baseColor="#C9CED8" activeColor="#2F6FEB" proximity={130} opacity={0.9} />
      </div>
      {/* pre-rendered video of the real photo coming apart (96 frames), scrubbed by the page scroll */}
      <FrameScroll
        sequence={sequence as FrameSequence}
        base="/explode/camera-seq"
        alt="מצלמת DSLR מתמונה אמיתית שמתפרקת לחלקיה בזמן הגלילה: זכוכית קדמית, מגן אור, טבעות זום ופוקוס, בית פנטפריזמה, גלגלי שליטה, לחצני פונקציה, אחיזה וגוף"
        mode="background"
        range={[0.06, 0.7]}
        shift={0.14}
      />

      <section className="flex min-h-screen items-start px-6 pt-20 md:px-16 md:pt-28">
        <div className="max-w-md">
          <span className={`${lat.className} inline-flex items-center gap-2 rounded-full border border-[#1E2430]/10 bg-white/70 px-3 py-1 text-xs font-semibold tracking-widest text-[#5B6474] backdrop-blur`}>
            <span className="h-1.5 w-1.5 rounded-full bg-[#2F6FEB]" /> NEW · LUMEN D-1
          </span>
          <h1
            className="shine mt-5 bg-clip-text text-5xl font-extrabold leading-[1.05] text-transparent md:text-7xl"
            style={{
              backgroundImage: "linear-gradient(110deg,#1E2430 35%,#5B8CFF 50%,#1E2430 65%)",
              backgroundSize: "200% 100%",
              animation: "shine 4s linear infinite",
            }}
          >
            מה קורה בתוך מצלמה
          </h1>
          <p className="mt-5 text-lg font-light text-[#5B6474]">תמונה אמיתית, שמונה חלקים אמיתיים. גללו.</p>
        </div>
      </section>

      {chapters.map((c) => (
        <section key={c.tag} className="flex min-h-screen items-end px-6 pb-16 md:items-center md:px-16 md:pb-0">
          <div className={card}>
            <p className={`${lat.className} text-xs font-semibold tracking-[.3em] text-[#2F6FEB]`}>{c.tag}</p>
            <h2 className="mt-3 text-3xl font-extrabold">{c.title}</h2>
            <p className="mt-3 font-light leading-relaxed text-[#3B4352]">{c.body}</p>
          </div>
        </section>
      ))}

      {/* real 3D model, rendered with Remotion into frames, pinned and scrubbed */}
      <section className="relative bg-[#0b0d12] text-white">
        <FrameScroll sequence={helmet as FrameSequence} base="/explode/helmet-seq" alt="קסדת טייס וינטג׳ מתפרקת לחלקיה: עדשות, מסגרת משקפי טיסה, צינור חמצן, מעטפת עור, אביזרי פליז ומעמד עץ" mode="pin" theme="dark" ink="#E8ECF4">
          <div className="absolute bottom-10 end-6 max-w-sm md:bottom-14 md:end-16">
            <h2 className="text-4xl font-extrabold leading-tight md:text-6xl">
              ככה נראה{" "}
              <span className="bg-gradient-to-l from-[#9fc2ff] to-[#ffd9a8] bg-clip-text text-transparent">פירוק אמיתי</span>
            </h2>
            <p className="mt-3 text-base font-light text-white/60">קסדת טייס משנות ה-40, שישה רכיבים, מודל תלת-ממדי אמיתי.</p>
            <span className={`${lat.className} mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-widest text-white/70 backdrop-blur`}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#5B8CFF]" /> REAL 3D · 120 FRAMES
            </span>
          </div>
        </FrameScroll>
      </section>

      <section className="flex min-h-screen items-end px-6 pb-16 md:items-center md:px-16 md:pb-0">
        <div className={card}>
          <h2 className="text-3xl font-extrabold">LUMEN D-1</h2>
          <p className="mt-2 font-light text-[#3B4352]">24MP · 12 תמונות בשנייה · 1.1 ק״ג עם עדשה</p>
          <a href="#" className="group relative mt-6 inline-flex overflow-hidden rounded-full bg-[#1E2430] px-8 py-3 font-medium text-white">
            <span className="relative z-10">להזמנה · ₪8,900</span>
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          </a>
          <p className={`${lat.className} mt-6 text-[11px] text-[#5B6474]`}>Photo: Unsplash (Unsplash License) · Helmet model: Khronos glTF Sample Assets (CC0)</p>
        </div>
      </section>
    </main>
  );
}
