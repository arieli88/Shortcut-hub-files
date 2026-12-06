import { admin } from "@/lib/session";
import { getHub, save } from "@/lib/store";
import { botConfigured, syncCommands } from "@/lib/telegram";
import { RESERVED, SLUG_RE, type Cats } from "@/lib/types";

/** replace the category list (names, order, new ones). A category with items cannot be removed. */
export const PUT = admin(async (req: Request) => {
  const prev = await getHub(true);
  const cats: Cats = {};
  for (const [k, v] of Object.entries((await req.json()) as Cats)) {
    if (!SLUG_RE.test(k)) throw new Error(`/${k}: אותיות באנגלית קטנות, ספרות או _ בלבד`);
    if (RESERVED.has(k)) throw new Error(`/${k} היא פקודה קבועה של הבוט`);
    if (typeof v !== "string" || !v.trim()) throw new Error(`חסר שם ל-/${k}`);
    cats[k] = v.trim().slice(0, 60);
  }
  const lost = Object.keys(prev.cats).find((k) => !(k in cats) && prev.items.some((i) => i.cat === k));
  if (lost) throw new Error(`ב-/${lost} יש פריטים`);
  await save(prev, { cats, items: prev.items }, "categories");
  let bot = "הבוט עוד לא מחובר";
  if (botConfigured()) { await syncCommands(cats); bot = "תפריט הבוט עודכן"; }
  return Response.json({ cats, bot });
});
