import { env } from "@/lib/env";
/* Server only (uses GITHUB_TOKEN). The data repo (public): data/*.json for text, media/ for images.
   Writes go through the Git Data API so one save = one commit, and a full delete can
   replace the whole history with a single clean commit. */
const API = "https://api.github.com";
export const REPO = env("GITHUB_REPO") || "arieli88/Shortcut-hub-files";
// data lives on its own branch: the site code is on main, and Vercel builds only main (vercel.json)
export const BRANCH = env("GITHUB_BRANCH") || "data";
export const configured = () => Boolean(env("GITHUB_TOKEN"));

/** public URL of a stored file: jsDelivr for visitors */
export const cdnUrl = (path: string) => `https://cdn.jsdelivr.net/gh/${REPO}@${BRANCH}/${path}`;

async function gh(path: string, init: RequestInit & { next?: { tags?: string[]; revalidate?: number } } = {}) {
  const r = await fetch(API + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${env("GITHUB_TOKEN")}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
  });
  return r;
}
async function ok<T>(r: Response, what: string): Promise<T> {
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 403 && /not accessible by personal access token/i.test(t))
      throw new Error("לטוקן של GitHub אין הרשאת כתיבה. ב-GitHub: Settings ← Developer settings ← Fine-grained tokens ← הטוקן ← Repository permissions ← Contents: Read and write.");
    throw new Error(`GitHub ${what}: ${r.status} ${t.slice(0, 200)}`);
  }
  return r.json() as Promise<T>;
}

/** null when the file does not exist. fresh=false is cached until a save revalidates the "hub" tag. */
export async function readJson<T>(path: string, fresh: boolean): Promise<T | null> {
  const r = await gh(`/repos/${REPO}/contents/${path}?ref=${BRANCH}`, {
    headers: { Accept: "application/vnd.github.raw+json" },
    ...(fresh ? { cache: "no-store" } : { cache: "force-cache", next: { tags: ["hub"], revalidate: 86400 } }),
  });
  if (r.status === 404) return null;
  return ok<T>(r, "read " + path);
}

/** every file under media/ with its size, for the media tab */
export async function listMedia(): Promise<{ path: string; size: number }[]> {
  const r = await gh(`/repos/${REPO}/git/trees/${BRANCH}?recursive=1`, { cache: "no-store" });
  if (r.status === 404 || r.status === 409) return []; // empty repo
  const t = await ok<{ tree: { path: string; type: string; size?: number }[] }>(r, "tree");
  return t.tree.filter((x) => x.type === "blob" && x.path.startsWith("media/")).map((x) => ({ path: x.path, size: x.size || 0 }));
}

export type Change = { path: string; content: string | Buffer | null }; // null = delete

/** One commit with all changes. squash=true makes it the only commit: the history before it is gone. */
export async function commit(message: string, changes: Change[], squash = false) {
  const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`, { cache: "no-store" });
  let head: string | null = null, baseTree: string | undefined;
  if (ref.status !== 404) {
    head = (await ok<{ object: { sha: string } }>(ref, "ref")).object.sha;
    baseTree = (await ok<{ tree: { sha: string } }>(await gh(`/repos/${REPO}/git/commits/${head}`, { cache: "no-store" }), "commit")).tree.sha;
  } // no data branch yet: the first commit starts it with no parent, apart from the code on main
  const tree = await Promise.all(changes.map(async (c) => {
    if (c.content === null) return { path: c.path, mode: "100644", type: "blob", sha: null };
    const blob = await ok<{ sha: string }>(await gh(`/repos/${REPO}/git/blobs`, { method: "POST",
      body: JSON.stringify({ content: Buffer.from(c.content).toString("base64"), encoding: "base64" }) }), "blob");
    return { path: c.path, mode: "100644", type: "blob", sha: blob.sha };
  }));
  const t = await ok<{ sha: string }>(await gh(`/repos/${REPO}/git/trees`, { method: "POST", body: JSON.stringify({ ...(baseTree ? { base_tree: baseTree } : {}), tree }) }), "tree");
  const c = await ok<{ sha: string }>(await gh(`/repos/${REPO}/git/commits`, { method: "POST",
    body: JSON.stringify({ message, tree: t.sha, parents: squash || !head ? [] : [head] }) }), "commit");
  if (!head) await ok(await gh(`/repos/${REPO}/git/refs`, { method: "POST", body: JSON.stringify({ ref: `refs/heads/${BRANCH}`, sha: c.sha }) }), "create branch");
  else await ok(await gh(`/repos/${REPO}/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha, force: squash }) }), "update ref");
}

/** drop a file from jsDelivr's cache after a full delete */
export const purgeCdn = (path: string) => fetch(`https://purge.jsdelivr.net/gh/${REPO}@${BRANCH}/${path}`).catch(() => {});

/** the latest changes on the data branch, for the bot's status screen */
export async function recentCommits(n = 5): Promise<{ msg: string; date: string }[]> {
  const r = await gh(`/repos/${REPO}/commits?sha=${BRANCH}&per_page=${n}`, { cache: "no-store" });
  if (!r.ok) return [];
  return (await r.json() as { commit: { message: string; author: { date: string } } }[]).map((c) => ({ msg: c.commit.message.split("\n")[0], date: c.commit.author.date }));
}
