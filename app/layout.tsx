import type { Metadata, Viewport } from "next";
import { Heebo, JetBrains_Mono, Rubik } from "next/font/google";

const fd = Rubik({ subsets: ["hebrew", "latin"], weight: ["600", "800", "900"], variable: "--fd" });
const fb = Heebo({ subsets: ["hebrew", "latin"], weight: ["400", "500", "700"], variable: "--fb" });
const fm = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--fm" });

export const metadata: Metadata = { title: "My/Hub", description: "קיצורים, סקריפטים, קישורים, סרטים ומקומות" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" data-theme="dark" data-skin="neon" className={`${fd.variable} ${fb.variable} ${fm.variable}`} suppressHydrationWarning>
      {/* the saved light/dark choice before the first paint, so the page does not flash */}
      <head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}` }} /></head>
      <body>{children}</body>
    </html>
  );
}
