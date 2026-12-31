import { useEffect, useState } from "react";

/** Your row's class in a league's table (Standings.tsx). */
export const MINE = "leagues__mine";

/** Your row, brought to the middle of the window, and the keyboard put on its link. */
function showMine() {
  const row = document.querySelector(`.${MINE}`);
  row?.scrollIntoView({ block: "center" });
  row?.querySelector("a")?.focus({ preventScroll: true });
}

/** Find me pressed, until the table with your row is drawn: on the page already open, or once the page it turns to has come. */
export function useFinding() {
  const [finding, setFinding] = useState(false);
  return { finding, find: () => setFinding(true), onFound: () => setFinding(false) };
}

/** For the table: while `finding`, it shows your row as soon as it is drawn, then says so. */
export function useFindMe(finding: boolean, onFound: (() => void) | undefined) {
  useEffect(() => {
    if (!finding) return;
    showMine();
    onFound?.();
  }, [finding, onFound]);
}
