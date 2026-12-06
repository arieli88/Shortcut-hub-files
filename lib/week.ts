/** Sunday of the current week in Israel, as YYYY-MM-DD. A weekly poster counts while its `from` equals this:
    from Sunday 00:00 until Saturday night (midnight into Sunday), Israel time. Safe on server and client. */
export function weekStart(d = new Date()) {
  const il = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
  il.setDate(il.getDate() - il.getDay());
  return `${il.getFullYear()}-${String(il.getMonth() + 1).padStart(2, "0")}-${String(il.getDate()).padStart(2, "0")}`;
}
