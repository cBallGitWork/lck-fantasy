import "./Time.css";

/**
 * A time in the manager's own zone, with no label (`Sat 10:00pm`; Craig, 19 Nov 2026). In mono as a
 * figure; `sans` where its picture sets it in words' type (Home's deadlines, Following's `Ended`).
 */
export function Time({ local, sans }: { local: string; sans?: boolean }) {
  return <span className={sans ? "time" : "time num"}>{local}</span>;
}
