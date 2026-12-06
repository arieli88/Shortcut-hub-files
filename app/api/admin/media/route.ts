import { admin } from "@/lib/session";
import { getHub, isStored, save } from "@/lib/store";

/** full delete of a stored image: removed from every item, from the repo, from its history and from jsDelivr */
export const DELETE = admin(async (req: Request) => {
  const path = new URL(req.url).searchParams.get("path") || "";
  if (!isStored(path) || path.includes("..")) throw new Error("נתיב לא תקין");
  const prev = await getHub(true);
  const next = { cats: prev.cats, items: prev.items.map((i) => (i.imgs?.includes(path) || i.week?.img === path ? { ...i, imgs: (i.imgs || []).filter((s) => s !== path) } : i)) };
  next.items.forEach((i) => { if (!i.imgs?.length) delete i.imgs; if (i.week?.img === path) delete i.week; });
  await save(prev, next, `delete image ${path}`, [path]);
  return Response.json({ ok: true });
});
