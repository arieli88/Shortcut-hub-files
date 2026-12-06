import { cookies } from "next/headers";
import { COOKIE, checkPassword, newSession, passwordSet } from "@/lib/session";

// shortcut: failed tries are counted per server instance only; a strong password (16+ chars) is the real defence
const fails = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  if (!passwordSet()) return Response.json({ error: "ADMIN_PASSWORD לא הוגדר ב-Vercel (לפחות 12 תווים)" }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?";
  const f = fails.get(ip);
  if (f && f.n >= 5 && f.until > Date.now()) return Response.json({ error: "יותר מדי ניסיונות. נסה שוב בעוד 15 דקות" }, { status: 429 });
  const { password } = await req.json().catch(() => ({}));
  if (typeof password !== "string" || !(await checkPassword(password))) {
    fails.set(ip, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 15 * 60e3 });
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "סיסמה שגויה" }, { status: 401 });
  }
  fails.delete(ip);
  const s = await newSession();
  (await cookies()).set(COOKIE, s.value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: s.maxAge });
  return Response.json({ ok: true });
}
