import { admin } from "@/lib/session";
import { commit, configured } from "@/lib/github";
import { toWebp } from "@/lib/media";

/** an image → WebP → media/<cat>/… in one commit */
export const POST = admin(async (req: Request) => {
  if (!configured()) throw new Error("GITHUB_TOKEN לא הוגדר ב-Vercel");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) throw new Error("צריך קובץ תמונה");
  const { path, content } = await toWebp(Buffer.from(await file.arrayBuffer()), String(form.get("cat") || "misc"));
  await commit(`image ${path}`, [{ path, content }]);
  return Response.json({ path, before: file.size, after: content.length });
});
