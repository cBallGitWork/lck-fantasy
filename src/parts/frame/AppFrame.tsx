import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { focusPage, openerOf, type Opener } from "./pageFocus";

/** Says a line through the page's one live region. Outside the app's frame (a part's test) it does nothing. */
const AnnounceContext = createContext<(line: string) => void>(() => {});

/** The page's announcer: `announce("Saved")` reads the line out once, politely (WCAG 4.1.3). */
export const useAnnounce = () => useContext(AnnounceContext);

/** Announces `line` each time it changes, never on the first draw: a live score as it moves. */
export function useAnnounceChange(line: string) {
  const announce = useAnnounce();
  const last = useRef(line);
  useEffect(() => {
    if (last.current === line) return;
    last.current = line;
    announce(line);
  }, [line, announce]);
}

/** Puts focus back once a page has loaded. Outside the app's frame it does nothing. */
const LoadedContext = createContext<() => void>(() => {});

/** For a page drawn only while its answer loads: the page that takes its place takes its focus too, else
 *  the keyboard is left at the top of the document (WCAG 2.4.3). */
export function useFocusOnceLoaded() {
  const loaded = useContext(LoadedContext);
  useEffect(() => loaded, [loaded]);
}

/** The one polite live region, unseen; a new `n` reads the same line again. */
export function LiveRegion({ line, n }: { line: string; n: number }) {
  return (
    <div className="unseen" role="status" aria-live="polite">
      <span key={n}>{line}</span>
    </div>
  );
}

/**
 * Round every route: the tab's title (`Pick Team · Flol`), focus moved on arriving at a page
 * (pageFocus.ts), and the live region every page announces through.
 */
export function AppFrame({ title, path, children }: { title: string; path: string; children: ReactNode }) {
  const [said, setSaid] = useState({ line: "", n: 0 });
  const announce = useCallback((line: string) => setSaid((s) => ({ line, n: s.n + 1 })), []);
  const opener = useRef<Opener | null>(null);
  const shown = useRef(path);
  const arrived = useRef<string | null>(null);
  // Only where arriving had moved focus, and only when the loading page took it away with it.
  const loaded = useCallback(() => {
    requestAnimationFrame(() => {
      if (arrived.current !== null && document.activeElement === document.body) focusPage(arrived.current, opener);
    });
  }, []);
  useEffect(() => {
    const remember = (e: MouseEvent) => {
      // The page shown, not the address: that is already the next page's while this one is held for it.
      const followed = openerOf(e.target, shown.current);
      if (followed) opener.current = followed;
    };
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, []);
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    // After the new page has drawn, and after a pop-up on it has taken focus.
    const frame = requestAnimationFrame(() => {
      arrived.current = path;
      focusPage(path, opener);
    });
    return () => cancelAnimationFrame(frame);
  }, [path]);
  return (
    <AnnounceContext value={announce}>
      <LoadedContext value={loaded}>
        <title>{title}</title>
        {children}
        <LiveRegion {...said} />
      </LoadedContext>
    </AnnounceContext>
  );
}
