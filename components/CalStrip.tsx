"use client";
import type { Bar } from "./useHebBar";

/** day | date | Hebrew date (אור ל… at night) | parasha | holiday */
export function CalStrip({ b }: { b: Bar }) {
  return (
    <div className="cal" aria-live="polite">
      <b>{b.day}</b><i>|</i><span className="gd">{b.greg}</span><i>|</i>
      <span className={b.heb ? (b.night ? "night" : "") : "wait"} title={b.night ? "מהשקיעה עד הזריחה התאריך העברי כבר של היום הבא" : undefined}>{b.heb || "תאריך עברי…"}</span>
      {b.parasha && <><i>|</i><span>{b.parasha}</span></>}
      {b.holidays.map((h) => <span key={h} style={{ display: "contents" }}><i>|</i><span className="hol">{h}</span></span>)}
    </div>
  );
}
