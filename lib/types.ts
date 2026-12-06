export type Item = {
  id: number;
  cat: string;
  title: string;
  tags: string[];
  body?: string;
  keys?: string[];
  code?: string;
  run?: "html" | "xl";
  desc?: string;
  ex?: string;
  url?: string;
  logo?: string;
  links?: string[];
  addr?: string;
  maps?: string;
  q?: string;
  rank?: number;
  imgs?: string[]; // "media/…webp" = stored in the data repo, "https://…" = an image on the web
  week?: { img: string; from: string }; // this week's events poster; pinned on top while `from` = weekStart() (lib/week.ts)
};
/** slug → display name; key order is the order on the site and in the bot menu */
export type Cats = Record<string, string>;
export type Hub = { cats: Cats; items: Item[] };

/** fixed bot commands; a category slug may not reuse one */
export const FIXED_CMDS: [string, string][] = [
  ["start", "פתיחה ועזרה"],
  ["add", "הוספת פריט: /add קטגוריה כותרת | תוכן | קישור"],
  ["search", "חיפוש בכל המאגר"],
  ["delete", "מחיקת פריט לפי מספר"],
  ["help", "רשימת הפקודות"],
];
export const SLUG_RE = /^[a-z][a-z0-9_]{0,31}$/;
export const RESERVED = new Set([...FIXED_CMDS.map((c) => c[0]), "settings", "edit"]);
