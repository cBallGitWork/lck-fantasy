import { useSyncExternalStore } from "react";

/** The part of Convex's client that says whether it is connected: a mutation sent while it isn't waits and lands later. */
export type ServerLink = {
  connectionState: () => { isWebSocketConnected: boolean; hasEverConnected: boolean };
  subscribeToConnectionState: (changed: () => void) => () => void;
};

/** The app's Convex client, once it has one; without one (made-up data, a server, a test) only the browser's flag counts. */
let server: ServerLink | null = null;
let stopServer = () => {};
const watchers = new Set<() => void>();
const tellWatchers = () => {
  for (const changed of watchers) changed();
};

/** Reads `link`'s connection as well as the browser's flag, so Wi-Fi with no internet is offline too; `null` stops reading it. */
export function watchServer(link: ServerLink | null) {
  stopServer();
  server = link;
  stopServer = link?.subscribeToConnectionState(tellWatchers) ?? (() => {});
  tellWatchers();
}

/** Calls `changed` whenever the browser goes offline or comes back, or the server's connection drops or returns. */
export const listen = (changed: () => void) => {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  watchers.add(changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
    watchers.delete(changed);
  };
};

/** Whether the server's connection is up: down only once it has connected and lost it, so the first load isn't offline. */
const serverUp = () => {
  if (server === null) return true;
  const state = server.connectionState();
  return state.isWebSocketConnected || !state.hasEverConnected;
};

/** Whether the browser has its connection and the server's is up; where nothing says it hasn't (a server, a test), it has. */
export const isOnline = () => (typeof navigator === "undefined" || navigator.onLine !== false) && serverUp();

/** Whether the connection is up, as it changes: the offline line and every key that sends a change read it (spec/12). */
export const useOnline = () => useSyncExternalStore(listen, isOnline, isOnline);

/** Whether a key is off: when it has a reason to be, or it `sends` a change and the connection is down (spec/12). */
export function useOffWhileOffline(disabledReason: string | undefined, sends: boolean | undefined) {
  const online = useOnline();
  return disabledReason !== undefined || (sends === true && !online);
}
