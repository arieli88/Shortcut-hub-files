import { ShatterImage } from "@/components/motion/ShatterImage";
import { PinnedRooms } from "@/components/motion/PinnedRooms";
import { HorizontalRooms } from "@/components/motion/HorizontalRooms";
import { ZoomThrough } from "@/components/motion/ZoomThrough";
import { SplitHeadline } from "@/components/motion/SplitHeadline";
import { ScrollLottie } from "@/components/motion/ScrollLottie";
import { ShaderBackdrop } from "@/components/motion/ShaderBackdrop";

const img = (id: number) => `https://picsum.photos/id/${id}/1600/1000`;
const Room = ({ n, bg }: { n: string; bg: string }) => (
  <div className="grid h-full place-items-center text-6xl font-bold text-white" style={{ background: bg }}>{n}</div>
);

export default function Page() {
  return (
    <main>
      <section className="relative">
        <ShatterImage src={img(1015)} alt="נוף הרים" trigger="scroll"><div className="grid h-full place-items-center bg-[#F7D9E3] text-5xl font-bold text-[#16213A]">מה שמתגלה מתחת</div></ShatterImage>
        <h1 className="pointer-events-none absolute inset-x-0 top-10 text-center text-5xl font-bold text-white">גוללים והתמונה מתנפצת</h1>
      </section>
      <section className="relative grid h-screen place-items-center overflow-hidden">
        <ShaderBackdrop colors={["#F2A65A", "#F7D9E3", "#B9C7F0"]} />
        <SplitHeadline className="relative z-10 max-w-3xl text-center text-6xl font-bold">כותרת שנחשפת שורה אחרי שורה כשהיא נכנסת למסך</SplitHeadline>
      </section>
      <PinnedRooms rooms={[<Room key="1" n="חדר 1" bg="#16213A" />, <Room key="2" n="חדר 2" bg="#E8590C" />, <Room key="3" n="חדר 3" bg="#0B8A6F" />]} />
      <HorizontalRooms rooms={[<Room key="a" n="א" bg="#3B5BDB" />, <Room key="b" n="ב" bg="#C2255C" />, <Room key="c" n="ג" bg="#D9A400" />]} />
      <ZoomThrough src={img(1040)} alt="טירה" frameText={<h2 className="text-5xl font-bold">היכנסו פנימה</h2>}>
        <h2 className="text-6xl font-bold text-white drop-shadow">החדר הבא</h2>
      </ZoomThrough>
      <section className="grid h-screen place-items-center">
        <ScrollLottie src="/lottie/pulse.json" scrub className="h-64 w-64" label="עיגול פועם" />
      </section>
    </main>
  );
}
