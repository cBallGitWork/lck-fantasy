// A page error in the browser sent to the server, which stores it as an admin alert (#620): an error
// nothing caught, a promise nobody handled, and an error a page's error boundary caught. Each error is
// sent once a load, and one that can't be sent is only logged, never reported again.
import type { RootOptions } from "react-dom/client";

/** What the server is sent: the page's path and the error's text. */
export interface PageError {
  page: string;
  error: string;
}

/** Reports one error. */
export type Report = (error: unknown) => void;

/** An error's text: its stack where it has one, for the line it broke on, else its message. */
export const errorReport = (error: unknown) => (error instanceof Error ? (error.stack ?? `${error.name}: ${error.message}`) : String(error));

/** A report that sends each error once a load, from the page `path()` says it was on. */
export function pageErrorReporter(send: (report: PageError) => Promise<unknown>, path: () => string): Report {
  const sent = new Set<string>();
  return (thrown) => {
    const report = { page: path(), error: errorReport(thrown) };
    const key = `${report.page}\n${report.error}`;
    if (sent.has(key)) return;
    sent.add(key);
    send(report).catch((e: unknown) => console.error("A page error couldn't be reported.", e));
  };
}

/** Reports what the window catches: an error nothing caught, and a promise nobody handled. */
export function watchPageErrors(target: Pick<Window, "addEventListener">, report: Report) {
  target.addEventListener("error", (event) => report(event.error ?? event.message));
  target.addEventListener("unhandledrejection", (event) => report(event.reason));
}

/** React's root reports a render error, caught by an error boundary or not, and still logs it. */
export function rootErrorOptions(report: Report): Pick<RootOptions, "onCaughtError" | "onUncaughtError"> {
  const logAndReport = (error: unknown) => {
    console.error(error);
    report(error);
  };
  return { onCaughtError: logAndReport, onUncaughtError: logAndReport };
}
