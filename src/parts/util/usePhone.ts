import { useSyncExternalStore } from "react";
import { measure } from "../../theme/tokens";

/** A window `width` wide or narrower, as every stylesheet's media query writes it: how to watch it, and whether it is. */
const windowUnder = (width: number) => {
  const query = `(max-width: ${width}px)`;
  return {
    watch: (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    is: () => window.matchMedia(query).matches,
  };
};
const phone = windowUnder(measure.phone);
const wrapped = windowUnder(measure.barWrap);
const snug = windowUnder(measure.transfersSnug);
const never = () => false;

/** Whether the window is a phone's, for what a phone draws another way and CSS can't say: a section shut to its band, Following's Requests as one row that opens. Never on the server. */
export const usePhone = () => useSyncExternalStore(phone.watch, phone.is, never);

/** Whether the window is narrower than the top bar's one row, where a page's right column has no room. Never on the server. */
export const useWrapped = () => useSyncExternalStore(wrapped.watch, wrapped.is, never);

/** Whether the window is a small desk's, where Transfers' foot has room for one swap fewer on its one line. Never on the server. */
export const useSnug = () => useSyncExternalStore(snug.watch, snug.is, never);
