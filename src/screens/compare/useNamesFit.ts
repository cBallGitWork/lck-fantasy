import { useLayoutEffect, useRef, type RefObject } from "react";

/** The two names' sizes, largest first: each a `data-names` step in compare.css. At the last a name wraps, so nothing is ever cut. */
const STEPS = ["full", "long", "longer", "longest"] as const;

/**
 * Steps both of the head's names down together until each stands on one line in its place, as the approved picture does
 * (docs/design/approved/compare/page.html): measured, since a name's width is its letters', not their count. Again as the
 * window or either player (`pair`) changes, and once the display face has loaded. Returns the head's ref.
 */
export function useNamesFit(pair: string): RefObject<HTMLElement | null> {
  const head = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = head.current;
    if (!box) return;
    const names = [...box.querySelectorAll<HTMLElement>(".compare__name")];
    const fit = () => {
      for (const step of STEPS) {
        box.dataset.names = step;
        if (names.every((name) => name.scrollWidth <= name.clientWidth)) return;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [pair]);
  return head;
}
