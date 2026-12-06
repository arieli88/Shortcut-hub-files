import { Frank_Ruhl_Libre, Assistant } from "next/font/google";
import { SplitHeadline } from "@/components/motion/SplitHeadline";
import { HorizontalRooms } from "@/components/motion/HorizontalRooms";
import { Sweep } from "./fx";
import { BuildingBlueprint } from "./blueprint";

const serif = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], weight: ["400", "900"] });
const sans = Assistant({ subsets: ["hebrew"], weight: ["400", "600"] });
export const metadata = { title: "סטודיו קו" };

const projects = [
  { n: "01", name: "בית על המצוק", place: "זכרון יעקב", year: "2025", seed: "cliffhouse" },
  { n: "02", name: "ספרייה בבטון", place: "באר שבע", year: "2024", seed: "library" },
  { n: "03", name: "חצר פנימית", place: "יפו", year: "2023", seed: "courtyard" },
  { n: "04", name: "מגדל המים", place: "גבעתיים", year: "2022", seed: "watertower" },
];

export default function Editorial() {
  return (
    <main className={`${sans.className} bg-[#F2EFE9] text-[#111]`}>
      <header className="flex items-center justify-between px-6 py-6 text-sm md:px-12">
        <span className={`${serif.className} text-2xl font-black`}>קו.</span>
        <nav className="flex gap-6">
          <a href="#work">עבודות</a>
          <a href="#contact">קשר</a>
        </nav>
      </header>

      <section className="px-6 pb-16 pt-10 md:px-12">
        {/* heading and blueprint side by side: the grid row height = the heading, the blueprint stretches to it */}
        <div className="grid grid-cols-[auto_1fr] items-stretch gap-4 md:gap-10">
          <h1 className={`${serif.className} text-[14vw] font-black leading-[.85] md:text-[11vw]`}>
            בונים
            <br />
            שקט
            <br />
            מבטון<span className="text-[#E4572E]">.</span>
          </h1>
          <BuildingBlueprint />
        </div>
        <p className="mt-10 max-w-md text-lg">סטודיו לאדריכלות. שלושה אנשים, עשרים שנה, ובניין אחד בכל פעם.</p>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-32 md:px-12">
        <p className={`${serif.className} text-4xl leading-snug md:text-5xl`}>
          אנחנו מתחילים מהאור, לא מהקירות. <Sweep>כל פרויקט נולד מהשאלה איפה השמש תהיה בארבע אחר הצהריים.</Sweep>
        </p>
      </section>

      <section id="work">
        <div className="px-6 pb-6 md:px-12">
          <SplitHeadline className={`${serif.className} text-6xl font-black`}>עבודות נבחרות</SplitHeadline>
        </div>
        <HorizontalRooms
          rooms={projects.map((p) => (
            <div key={p.n} className="grid h-full grid-rows-[auto_1fr_auto] gap-6 border-s border-[#111]/15 bg-[#F2EFE9] p-6 md:p-12">
              <span className={`${serif.className} text-8xl font-black text-[#E4572E]`}>{p.n}</span>
              <img src={`https://picsum.photos/seed/${p.seed}/1400/900`} alt={p.name} loading="lazy" className="h-full min-h-0 w-full object-cover" />
              <div className="flex items-baseline justify-between">
                <h3 className={`${serif.className} text-4xl`}>{p.name}</h3>
                <span>
                  {p.place} · {p.year}
                </span>
              </div>
            </div>
          ))}
        />
      </section>

      <section id="contact" className="px-6 py-40 md:px-12">
        <p className="text-sm">יש לכם מגרש ושאלה?</p>
        <a
          href="mailto:studio@example.com"
          className={`${serif.className} mt-4 block text-[10vw] font-black leading-none underline decoration-[#E4572E] decoration-4 underline-offset-8`}
        >
          כתבו לנו
        </a>
      </section>
    </main>
  );
}
