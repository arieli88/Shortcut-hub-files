import { Rubik, JetBrains_Mono } from "next/font/google";
import { ShaderBackdrop } from "@/components/motion/ShaderBackdrop";
import { PinnedRooms } from "@/components/motion/PinnedRooms";
import { Scramble, Counter } from "./fx";

const he = Rubik({ subsets: ["hebrew", "latin"], weight: ["400", "700"] });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400"] });
export const metadata = { title: "נוירון" };

const grid = { backgroundImage: "linear-gradient(#1B1F2A 1px,transparent 1px),linear-gradient(90deg,#1B1F2A 1px,transparent 1px)", backgroundSize: "64px 64px" };

const features = [
  { tag: "01 / INGEST", title: "מתחבר לכל מקור", body: "CRM, מיילים, שיחות. בלי קוד ובלי פרויקט הטמעה." },
  { tag: "02 / UNDERSTAND", title: "מבין כוונה, לא מילים", body: "המודל מזהה מה הלקוח באמת צריך, גם כשהוא לא אומר את זה." },
  { tag: "03 / ACT", title: "פועל בזמן אמת", body: "תשובה, הסלמה או הצעה, תוך פחות משנייה." },
];

export default function Tech() {
  return (
    <main className={`${he.className} bg-[#05060A] text-[#E6FFF6]`}>
      <section className="relative grid min-h-screen place-items-center overflow-hidden px-6">
        <ShaderBackdrop colors={["#05060A", "#0E2A24", "#3DFFB2"]} className="absolute inset-0 opacity-70" />
        <div className="absolute inset-0" style={grid} aria-hidden />
        <div className="relative w-full max-w-4xl text-center">
          <p className={`${mono.className} text-sm text-[#3DFFB2]`}>NEURON · v2.0 // LIVE</p>
          <Scramble text="המודל שמבין את הלקוחות שלך" className="mt-6 text-5xl font-bold leading-tight md:text-7xl" />
          <p className="mx-auto mt-6 max-w-xl text-lg text-[#E6FFF6]/70">שירות לקוחות שעונה כמו העובד הכי טוב שלך, בכל שעה, בכל שפה.</p>
          <a href="#start" className={`${mono.className} mt-10 inline-block border border-[#3DFFB2] px-8 py-3 text-[#3DFFB2] transition-colors hover:bg-[#3DFFB2] hover:text-[#05060A]`}>
            <span dir="ltr">{"> "}START_FREE</span>
          </a>
        </div>
      </section>

      <section className="grid gap-px border-y border-[#1B1F2A] bg-[#1B1F2A] md:grid-cols-3">
        {[
          { n: 2400000, s: "", l: "שיחות בחודש" },
          { n: 94, s: "%", l: "נפתרות בלי נציג" },
          { n: 380, s: "ms", l: "זמן תגובה ממוצע" },
        ].map((x) => (
          <div key={x.l} className="bg-[#05060A] px-8 py-16">
            <p className={`${mono.className} text-5xl text-[#3DFFB2]`}>
              <Counter to={x.n} suffix={x.s} />
            </p>
            <p className="mt-2 text-[#E6FFF6]/60">{x.l}</p>
          </div>
        ))}
      </section>

      <PinnedRooms
        rooms={features.map((f, i) => (
          <div key={f.tag} className="grid h-full place-items-center px-6" style={{ ...grid, background: i % 2 ? "#0A0F14" : "#05060A" }}>
            <div className="max-w-2xl">
              <p className={`${mono.className} text-[#3DFFB2]`}>{f.tag}</p>
              <h2 className="mt-4 text-5xl font-bold md:text-7xl">{f.title}</h2>
              <p className="mt-6 text-xl text-[#E6FFF6]/70">{f.body}</p>
            </div>
          </div>
        ))}
      />

      <section id="start" className="px-6 py-40 text-center" style={grid}>
        <h2 className="text-5xl font-bold">14 יום חינם. בלי כרטיס אשראי.</h2>
        <p className={`${mono.className} mt-4 text-[#3DFFB2]`}>$ npx neuron init</p>
      </section>
    </main>
  );
}
