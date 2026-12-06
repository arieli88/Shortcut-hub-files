import { Heebo, Inter } from "next/font/google";
import { WatchExploded } from "./fx";

const he = Heebo({ subsets: ["hebrew", "latin"], weight: ["300", "500", "800"] });
const lat = Inter({ subsets: ["latin"], weight: ["400", "600"] });
export const metadata = { title: "TEMPO · שעון חכם" };

const specs = [
  ["סוללה", "7 ימים"],
  ["מסך", "AMOLED 1.4״, 2000 nits"],
  ["חיישנים", "דופק, חמצן בדם, טמפרטורה"],
  ["עמידות", "5ATM, זכוכית ספיר"],
];

export default function Product() {
  return (
    <main className={`${he.className} bg-[#E4E7EC] text-[#1E2430]`}>
      <section className="grid min-h-screen place-items-center px-6 text-center">
        <div>
          <p className={`${lat.className} text-sm font-semibold tracking-[.4em] text-[#5B6474]`}>TEMPO · SERIES 2</p>
          <h1 className="mt-4 text-6xl font-extrabold md:text-8xl">מה יש בפנים</h1>
          <p className="mx-auto mt-4 max-w-md text-lg font-light text-[#5B6474]">גללו, והשעון יתפרק לאחד-עשר החלקים שבנו אותו.</p>
          <p className="mt-10 text-2xl" aria-hidden>↓</p>
        </div>
      </section>

      <WatchExploded />

      <section className="mx-auto max-w-3xl px-6 py-32">
        <h2 className="text-4xl font-extrabold">מפרט</h2>
        <dl className="mt-8 divide-y divide-[#1E2430]/15 border-y border-[#1E2430]/15">
          {specs.map(([k, v]) => (
            <div key={k} className="flex justify-between py-5 text-lg">
              <dt className="font-light text-[#5B6474]">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="px-6 pb-32 text-center">
        <a href="#" className="inline-block rounded-full bg-[#1E2430] px-10 py-4 text-lg font-medium text-white">
          להזמנה · ₪1,290
        </a>
      </section>
    </main>
  );
}
