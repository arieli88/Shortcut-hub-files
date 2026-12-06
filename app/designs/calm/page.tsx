import { Assistant } from "next/font/google";
import { SplitHeadline } from "@/components/motion/SplitHeadline";
import { Sky, ReadBar } from "./fx";

const font = Assistant({ subsets: ["hebrew", "latin"], weight: ["300", "400", "700"] });
const card = "rounded-3xl bg-[#F7F7F8]/85 shadow-[0_20px_60px_-20px_rgba(30,30,36,.25)] backdrop-blur-md";

export const metadata = { title: "מרפאת שקט" };

export default function Calm() {
  return (
    <main className={`${font.className} relative text-[#1E1E24]`}>
      <Sky />
      <section className="grid min-h-screen place-items-center px-6">
        <div className={`${card} w-full max-w-md p-10 text-center`}>
          <p className="text-2xl tracking-[.3em]">שק<span className="relative">ט<span className="absolute -top-1 start-[-6px] h-2 w-2 rounded-full bg-[#F2A65A]" /></span></p>
          <h1 className="mt-6 text-3xl font-bold">לחזור לנשום בלי כאב</h1>
          <p className="mt-3 font-light text-[#6B6B76]">פיזיותרפיה שקטה, בקצב שלכם. בלי תורים ארוכים ובלי לחץ.</p>
          <div className="mt-6 flex justify-center"><ReadBar /></div>
          <a href="#book" className="mt-8 block rounded-xl bg-[#1E1E24] py-3 font-bold text-white">קביעת תור</a>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-32">
        <SplitHeadline className="text-4xl font-light leading-tight md:text-5xl">הגוף יודע להחלים. אנחנו רק עוזרים לו לזכור איך.</SplitHeadline>
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-32">
        <div className={`${card} divide-y divide-[#1E1E24]/10 px-8`}>
          {[
            ["כאבי גב ושכמות", "טיפול ידני ותרגול עדין, 45 דקות"],
            ["שיקום אחרי ניתוח", "תוכנית אישית, ליווי עד החזרה לשגרה"],
            ["נשימה והרפיה", "קבוצות קטנות, ערב בשבוע"],
          ].map(([t, d]) => (
            <div key={t} className="flex flex-wrap items-baseline justify-between gap-2 py-6">
              <h3 className="text-xl font-bold">{t}</h3>
              <p className="font-light text-[#6B6B76]">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="book" className="grid min-h-[80vh] place-items-center px-6 pb-24">
        <div className={`${card} max-w-md p-10 text-center`}>
          <SplitHeadline as="h2" className="text-3xl font-bold">מתי נוח לכם להגיע?</SplitHeadline>
          <p className="mt-3 font-light text-[#6B6B76]">ימים א׳ עד ה׳, 8:00 עד 19:00. רחוב הזית 4, קומת קרקע.</p>
          <a href="tel:000" className="mt-8 inline-block rounded-xl bg-[#F2A65A] px-8 py-3 font-bold text-[#1E1E24]">התקשרו אלינו</a>
        </div>
      </section>
    </main>
  );
}
