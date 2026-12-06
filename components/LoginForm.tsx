"use client";
import { useState } from "react";

export function LoginForm({ ready }: { ready: boolean }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: new FormData(e.currentTarget).get("password") }) });
    if (r.ok) location.href = "/admin";
    else { setErr((await r.json().catch(() => ({}))).error || "שגיאה"); setBusy(false); }
  }
  return (
    <div className="gate">
      <form onSubmit={submit} className={busy ? "busy" : ""}>
        <div className="logo" style={{ fontSize: 26 }}>My<b>/</b>Hub</div>
        <h2 style={{ font: "800 26px var(--fd)" }}>כניסה לניהול</h2>
        {ready ? <>
          <input className="field" type="password" name="password" autoComplete="current-password" placeholder="סיסמה" required autoFocus />
          <button className="btn pri" style={{ justifyContent: "center" }}>כניסה</button>
        </> : <p className="warn">הכניסה סגורה: <code>ADMIN_PASSWORD</code> לא הוגדר ב-Vercel, או שהוא קצר מ-12 תווים.</p>}
        <div className="err" role="alert">{err}</div>
        <a className="note" href="/">← חזרה לאתר</a>
      </form>
    </div>
  );
}
