import { admin } from "@/lib/session";
import { getHub, save } from "@/lib/store";
import { configured } from "@/lib/github";

/** first run: write the starting data to the empty repo */
export const POST = admin(async () => {
  if (!configured()) throw new Error("GITHUB_TOKEN לא הוגדר ב-Vercel");
  const hub = await getHub(true);
  if (hub.ready) throw new Error("במאגר כבר יש נתונים");
  await save(hub, hub, "starting data");
  return Response.json({ ok: true });
});
