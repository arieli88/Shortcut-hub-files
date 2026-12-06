import sharp from "sharp";
import { admin } from "@/lib/session";
import { commit, configured } from "@/lib/github";
import { SLUG_RE } from "@/lib/types";

/** an image → WebP (max 1600px, quality 72) → media/<cat>/<date>-<random>.webp in one commit */
export const POST = admin(async (req: Request) => {
  if (!configured()) throw new Error("GITHUB_TOKEN לא הוגדר ב-Vercel");
  const form = await req.formData();
  const file = form.get("file");
  const cat = String(form.get("cat") || "misc");
  if (!(file instanceof File) || !file.type.startsWith("image/")) throw new Error("צריך קובץ תמונה");
  const out = await sharp(Buffer.from(await file.arrayBuffer())).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  const path = `media/${SLUG_RE.test(cat) ? cat : "misc"}/${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID().slice(0, 6)}.webp`;
  await commit(`image ${path}`, [{ path, content: out }]);
  return Response.json({ path, before: file.size, after: out.length });
});
