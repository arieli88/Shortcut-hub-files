import "./designs.css";
import { Assistant } from "next/font/google";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

// the showcase pages from the "cinematic-web" chat use Tailwind and smooth scrolling; the hub itself does not
const font = Assistant({ subsets: ["hebrew", "latin"], weight: ["400", "700"], display: "swap" });
export const metadata = { title: "עיצובים · My/Hub" };

export default function DesignsLayout({ children }: { children: React.ReactNode }) {
  return <div className={font.className}><SmoothScroll>{children}</SmoothScroll></div>;
}
