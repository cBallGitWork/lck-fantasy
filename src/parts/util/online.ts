import { useSyncExternalStore } from "react";

/** Calls `changed` whenever the browser goes offline or comes back. */
export const listen =(changed: () => void) => {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
};

/** Whether the browser has its connection; where nothing says it hasn't (a server, a test), it has. */
export const isOnline =() => typeof navigator === "undefined" || navigator.onLine !== false;

/** Whether the browser has its connection, as it changes: the offline line and the save keys read it (spec/12). */
export const useOnline = () => useSyncExternalStore(listen, isOnline, isOnline);
