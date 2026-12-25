import { useSyncExternalStore } from "react";
import { measure } from "../../theme/tokens";

/** The phone's window, as every stylesheet's media query writes it (`measure.phone`). */
const PHONE = `(max-width: ${measure.phone}px)`;

const watch = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Whether the window is a phone's, for what a phone draws another way and CSS can't say: a section shut to its band, Following's Requests as one row that opens. Never on the server. */
export const usePhone = () =>
  useSyncExternalStore(
    watch,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
