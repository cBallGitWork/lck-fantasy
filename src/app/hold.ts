import type { ParsedLocation } from "@tanstack/react-router";
import { createContext } from "react";
import type { PlainPage } from "../parts";

/** The longest a page is held while the next one's answers come; past it the next opens on its loading layout. */
export const HOLD_MS = 3000;

/** Told of the script a page being read out of sight still waits for. */
export const ScriptContext = createContext<((script: Promise<void>) => void) | null>(null);

/** Starts reading the page at `location` out of sight, and says when it can draw, with the page it sends the browser on to if it does (`Redirect`); gives back how to stop. */
type Rehearse = (location: ParsedLocation, ready: (sentTo?: PlainPage) => void) => () => void;

/**
 * Holds the page you are on until the next can draw (Craig, 31 Dec 2026). The router keeps a page up, live and usable, while
 * the next route's loader runs, so every route's loader waits here. What a page asks the server only the page knows, so
 * `Rehearsal` reads it out of sight; with none there (no server, or a first visit) nothing is held.
 */
export class Hold {
  private rehearse: Rehearse | null = null;

  /** Takes the one that reads pages out of sight; gives back how to let it go. */
  readBy(rehearse: Rehearse): () => void {
    this.rehearse = rehearse;
    return () => {
      if (this.rehearse === rehearse) this.rehearse = null;
    };
  }

  /** Settles once the page at `location` can draw, with where it sends the browser on to if it does; else once `HOLD_MS` is up, or `left`: another link was followed. */
  untilReady(location: ParsedLocation, left: AbortSignal): Promise<PlainPage | undefined> {
    const rehearse = this.rehearse;
    if (!rehearse || left.aborted) return Promise.resolve(undefined);
    return new Promise((resolve) => {
      let ended = false;
      const end = (sentTo?: PlainPage) => {
        if (ended) return;
        ended = true;
        clearTimeout(limit);
        left.removeEventListener("abort", leave);
        stop();
        resolve(sentTo);
      };
      const leave = () => end();
      const limit = setTimeout(leave, HOLD_MS);
      left.addEventListener("abort", leave);
      const stop = rehearse(location, end);
    });
  }
}
