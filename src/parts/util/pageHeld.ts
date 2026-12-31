// Whether something on the page must not be covered: a sheet that is open, or a change not saved (spec/12, The playoffs
// pop-up). Each holder says so while it lasts; what opens by itself waits until nobody does.
import { useEffect, useRef } from "react";

const holders = new Set<symbol>();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

/** Holds the page while `on`. */
export function useHoldPage(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const holder = Symbol("page held");
    holders.add(holder);
    tell();
    return () => {
      holders.delete(holder);
      tell();
    };
  }, [on]);
}

/** Runs `open` once nothing holds the page, while it is `wanted`: now, or as the last holder lets go. In an effect, so a
 *  sheet drawn with the page has already said it is there. */
export function useWhenPageFree(wanted: boolean, open: () => void) {
  const latest = useRef(open);
  useEffect(() => {
    latest.current = open;
  });
  useEffect(() => {
    if (!wanted) return;
    const tryOpen = () => {
      if (holders.size === 0) latest.current();
    };
    tryOpen();
    listeners.add(tryOpen);
    return () => void listeners.delete(tryOpen);
  }, [wanted]);
}
