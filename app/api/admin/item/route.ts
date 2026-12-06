import { admin } from "@/lib/session";
import { clean, getHub, nextId, orphaned, save } from "@/lib/store";

/** add or update one item: body = the item (id 0 = new) */
export const PUT = admin(async (req: Request) => {
  const prev = await getHub(true);
  const raw = await req.json();
  const isNew = !raw.id;
  const item = clean({ ...raw, id: isNew ? nextId(prev) : raw.id }, prev.cats);
  if (!isNew && !prev.items.some((i) => i.id === item.id)) throw new Error("הפריט לא נמצא");
  const next = { cats: prev.cats, items: isNew ? [item, ...prev.items] : prev.items.map((i) => (i.id === item.id ? item : i)) };
  await save(prev, next, `${isNew ? "add" : "edit"} #${item.id}: ${item.title}`, orphaned(prev, next));
  return Response.json({ item });
});

/** delete one item and the images it stored */
export const DELETE = admin(async (req: Request) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  const prev = await getHub(true);
  const next = { cats: prev.cats, items: prev.items.filter((i) => i.id !== id) };
  if (next.items.length === prev.items.length) throw new Error("הפריט לא נמצא");
  await save(prev, next, `delete #${id}`, orphaned(prev, next));
  return Response.json({ ok: true });
});
