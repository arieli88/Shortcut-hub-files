import { env } from "@/lib/env";
/* Admin login: one password, kept only in Vercel (ADMIN_PASSWORD).
   The cookie holds an expiry signed with a key derived from that password,
   so changing the password in Vercel logs every device out. */
import { cookies } from "next/headers";

export const COOKIE = "hub_admin";
const DAYS = 30;
const enc = new TextEncoder();
const b64 = (b: ArrayBuffer) => Buffer.from(b).toString("base64url");

/** shorter than 10 characters counts as unset: the login stays closed */
export const passwordSet = () => (env("ADMIN_PASSWORD") || "").length >= 10;
/** why the login is closed, without telling anything about the password itself ("" = open) */
export function passwordProblem() {
  const raw = (process.env.ADMIN_PASSWORD || "").trim();
  { const v = process.env.ADMIN_PASSWORD || ""; console.log("[pwdiag]", v.length, raw.length, (v.match(/[A-Za-z0-9]/g) || []).length, (v.match(/[^!-~]/g) || []).length); } // temporary: counts only
  if (!raw) return "ADMIN_PASSWORD לא קיים ב-Production של Vercel.";
  if (raw === "CHANGE_ME") return "ADMIN_PASSWORD עדיין CHANGE_ME: הערך החדש לא נשמר, או שלא נעשה Redeploy אחרי השמירה.";
  return passwordSet() ? "" : "ADMIN_PASSWORD קצר מ-10 תווים. צריך סיסמה של 10 תווים לפחות, ואז Redeploy.";
}

const key = () => crypto.subtle.importKey("raw", enc.encode("my-hub-session:" + env("ADMIN_PASSWORD")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const sign = async (v: string) => b64(await crypto.subtle.sign("HMAC", await key(), enc.encode(v)));

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function checkPassword(input: string) {
  if (!passwordSet()) return false;
  // compare hashes so the time taken does not depend on where the strings differ
  const h = async (s: string) => b64(await crypto.subtle.digest("SHA-256", enc.encode(s)));
  return same(await h(input), await h(env("ADMIN_PASSWORD")));
}

export async function newSession() {
  const exp = String(Date.now() + DAYS * 864e5);
  return { value: `${exp}.${await sign(exp)}`, maxAge: DAYS * 86400 };
}

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v || !passwordSet()) return false;
  const [exp, sig] = v.split(".");
  return Number(exp) > Date.now() && same(sig || "", await sign(exp));
}

/** wrap an admin route handler: 401 unless logged in */
export function admin<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A) => {
    if (!(await isAdmin())) return Response.json({ error: "צריך להתחבר" }, { status: 401 });
    try { return await fn(...a); }
    catch (e) { return Response.json({ error: e instanceof Error ? e.message : "שגיאה" }, { status: 400 }); }
  };
}
