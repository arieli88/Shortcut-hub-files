/* Server only. Any image → WebP (max 1600px, quality 72) at media/<cat>/<date>-<random>.webp */
import sharp from "sharp";
import { SLUG_RE } from "./types";

export async function toWebp(buf: Buffer, cat: string) {
  const content = await sharp(buf).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  const path = `media/${SLUG_RE.test(cat) ? cat : "misc"}/${new Date().toISOString().slice(0, 10)}-${crypto.randomUUID().slice(0, 6)}.webp`;
  return { path, content };
}
