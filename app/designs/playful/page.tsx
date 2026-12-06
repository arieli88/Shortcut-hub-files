import { getImageProps } from "next/image";
import { Secular_One, Space_Grotesk } from "next/font/google";
import { ShatterImage } from "@/components/motion/ShatterImage";
import { PinnedRooms } from "@/components/motion/PinnedRooms";
import { Marquee, StickerDrop } from "./fx";

const he = Secular_One({ subsets: ["hebrew", "latin"], weight: "400" });
const mono = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"] });
export const metadata = { title: "פלאפל רוקט" };

// Optimized, responsive source for the shatter canvas (Next picks size + AVIF/WebP)
const poster = getImageProps({ src: "https://picsum.photos/seed/streetfood/1600/1000", alt: "", width: 1600, height: 1000, sizes: "(min-width: 768px) 90vw, 100vw", quality: 70 }).props;

const menu = [
  { name: "הקלאסי", desc: "פיתה, 7 כדורים, טחינה, חריף", price: "28", bg: "#FF3D00", ink: "#FFE600" },
  { name: "הטיל", desc: "לאפה, 10 כדורים, חציל, עמבה", price: "36", bg: "#0047FF", ink: "#FFFFFF" },
  { name: "הירוק", desc: "קערה, כדורי כוסברה, סלט ענק", price: "32", bg: "#111111", ink: "#FFE600" },
];

const sticker = "sticker grid h-36 w-36 place-items-center rounded-full border-4 border-black p-4 text-center text-xl shadow-[6px_6px_0_#000]";

export default function Playful() {
  return (
    <main className={`${he.className} bg-[#FFE600] text-[#111]`}>
      <section className="px-4 pb-10 pt-8 md:px-10">
        <div className="flex items-center justify-between">
          <span className={`${mono.className} text-sm font-bold`}>EST. 2019 · TLV</span>
          <a href="#menu" className="border-4 border-black bg-white px-4 py-1 shadow-[4px_4px_0_#000]">תפריט</a>
        </div>
        <h1 className="mt-6 text-[22vw] leading-[.8] md:text-[16vw]">פלאפל<br /><span className="text-[#FF3D00]">רוקט</span></h1>
        <div className="relative mt-8 border-4 border-black shadow-[10px_10px_0_#000]">
          <ShatterImage src={poster.src} srcSet={poster.srcSet} sizes={poster.sizes} alt="פודטראק בערב" trigger="click" priority className="h-[60vh] w-full cursor-pointer">
            <div className="grid h-full place-items-center bg-[#FF3D00] text-center text-5xl text-[#FFE600]">בום! עכשיו לתפריט ↓</div>
          </ShatterImage>
          <span className="pointer-events-none absolute -top-6 start-6 rotate-[-8deg] border-4 border-black bg-white px-4 py-2 text-2xl shadow-[4px_4px_0_#000]">לחצו עליי!</span>
        </div>
      </section>

      <Marquee items={["פלאפל חם", "טחינה גולמית", "חריף שורף", "פתוח עד 2 בלילה", "משלוחים לכל העיר"]} />

      <section id="menu">
        <PinnedRooms
          rooms={menu.map((m) => (
            <div key={m.name} className="grid h-full place-items-center p-6 text-center" style={{ background: m.bg, color: m.ink }}>
              <div>
                <p className="text-[18vw] leading-none md:text-[12vw]">{m.name}</p>
                <p className="mt-4 text-2xl">{m.desc}</p>
                <p className={`${mono.className} mt-6 text-6xl font-bold`}>₪{m.price}</p>
              </div>
            </div>
          ))}
        />
      </section>

      <section className="px-6 py-32 text-center">
        <h2 className="mb-16 text-6xl">למה אצלנו?</h2>
        <StickerDrop>
          <div className={`${sticker} bg-white`}>שמן מתחלף כל יום</div>
          <div className={`${sticker} bg-[#FF3D00] text-[#FFE600]`}>חומוס מגרגירים</div>
          <div className={`${sticker} bg-[#0047FF] text-white`}>טבעוני 100%</div>
          <div className={`${sticker} bg-white`}>פתוח עד 2</div>
        </StickerDrop>
      </section>

      <footer className="border-t-4 border-black bg-[#111] px-6 py-16 text-center text-[#FFE600]">
        <p className="text-4xl">רחוב הרצל 99, תל אביב</p>
        <p className={`${mono.className} mt-2`}>SUN–THU 11:00–02:00</p>
      </footer>
    </main>
  );
}
