/** a secret from Vercel; the placeholder CHANGE_ME counts as not set (Vercel does not allow empty values) */
export const env = (k: string) => { const v = (process.env[k] || "").trim(); return v === "CHANGE_ME" ? "" : v; };
