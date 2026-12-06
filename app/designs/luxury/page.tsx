import { getImageProps } from "next/image";
import { Bellefair, Cormorant } from "next/font/google";
import { ShatterImage } from "@/components/motion/ShatterImage";
import { LightSweep, SlowZoom, FadeOnScroll } from "./fx";

const he = Bellefair({ subsets: ["hebrew", "latin"], weight: "400" });
const lat = Cormorant({ subsets: ["latin"], weight: ["300", "500"] });
export const metadata = { title: "בית זהב" };

const hero = getImageProps({ src: "https://picsum.photos/seed/goldlight/1600/1000", alt: "", width: 1600, height: 1000, sizes: "100vw", quality: 70 }).props;

const pieces = [
  { name: "טבעת אור", price: "₪ 4,800", seed: "goldring" },
  { name: "שרשרת זמן", price: "₪ 6,200", seed: "necklace" },
  { name: "עגילי בוקר", price: "₪ 2,900", seed: "earrings" },
];

export default function Luxury() {
  return (
    <main className={`${he.className} bg-[#0B0B0D] text-[#EDE6DA]`}>
      <section className="relative">
        <ShatterImage src={hero.src} srcSet={hero.srcSet} sizes={hero.sizes} alt="תכשיט זהב באור חם" trigger="scroll" priority edge="rgba(201,169,110,.85)">
          <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_50%_40%,#2A2116,#0B0B0D_70%)] text-center">
            <div>
              <p className={`${lat.className} text-sm tracking-[.5em] text-[#C9A96E]`}>COLLECTION 2026</p>
              <p className="mt-4 text-5xl md:text-7xl">הקולקציה החדשה</p>
            </div>
          </div>
        </ShatterImage>
        <FadeOnScroll className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-screen flex-col items-center justify-end pb-[12vh] text-center">
          <h1 className="text-6xl drop-shadow-[0_2px_20px_rgba(0,0,0,.6)] md:text-8xl">בית זהב</h1>
          <p className={`${lat.className} mt-3 text-lg tracking-[.4em] text-[#C9A96E]`}>SINCE 1982</p>
        </FadeOnScroll>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-40 text-center">
        <LightSweep className="text-5xl leading-tight md:text-7xl">לכל רגע שראוי לזכור</LightSweep>
        <p className="mx-auto mt-8 max-w-md text-lg text-[#EDE6DA]/70">כל תכשיט נעשה ביד, בסדנה אחת בירושלים, מזהב ממוחזר.</p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 pb-40 md:grid-cols-3">
        {pieces.map((p, i) => (
          <article key={p.seed} className={i === 1 ? "md:mt-24" : ""}>
            <SlowZoom src={`https://picsum.photos/seed/${p.seed}/900/1100`} alt={p.name} />
            <div className="mt-4 flex items-baseline justify-between border-t border-[#C9A96E]/30 pt-4">
              <h3 className="text-2xl">{p.name}</h3>
              <span className={`${lat.className} text-[#C9A96E]`}>{p.price}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="border-t border-[#C9A96E]/20 px-6 py-32 text-center">
        <p className="text-4xl">פגישה פרטית בסדנה</p>
        <a
          href="#"
          className="mt-8 inline-block border border-[#C9A96E] px-10 py-4 text-[#C9A96E] transition-colors hover:bg-[#C9A96E] hover:text-[#0B0B0D]"
        >
          לתיאום
        </a>
      </section>
    </main>
  );
}
