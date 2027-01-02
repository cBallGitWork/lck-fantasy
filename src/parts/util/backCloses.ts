import { useRouter, type RouterHistory } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** The step an open sheet put over its page. */
    sheet?: true;
  }
}

const onSheetStep = ({ location }: RouterHistory) => location.state.sheet === true;

/** Puts a step for the sheet over its page's own, unless it stands there already, and runs `onClose` once the browser's Back leaves it. Gives back the undo of the listening. */
export function closeOnBack(history: RouterHistory, onClose: () => void): () => void {
  if (!onSheetStep(history)) history.push(history.location.href, { sheet: true });
  return history.subscribe(({ action }) => {
    if (action.type !== "PUSH" && action.type !== "REPLACE" && !onSheetStep(history)) onClose();
  });
}

/** The sheet shut by its own keys: its step goes too, so the next Back leaves the page. */
export function dropSheetStep(history: RouterHistory) {
  if (onSheetStep(history)) history.back({ ignoreBlocker: true });
}

/**
 * The browser's Back closes a full-screen sheet and keeps the page under it. The sheet has a step of its own in the
 * history, as the page before may be another site's or a fresh load (the chooser, a sign-in), whose Back no blocker stops.
 */
export function useBackCloses(open: boolean, onClose: () => void) {
  const { history } = useRouter();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (open) return closeOnBack(history, () => close.current());
    // After this tick, so an effect run twice in dev steps back once.
    const drop = setTimeout(() => dropSheetStep(history));
    return () => clearTimeout(drop);
  }, [open, history]);
}
