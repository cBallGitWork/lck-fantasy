import { ConvexReactClient, type Watch } from "convex/react";
import { MS_PER_MINUTE } from "../../shared/time";

/** How long a page's answers are kept once it is left: long enough to look round the site and come back. */
export const KEPT_FOR_MS = 5 * MS_PER_MINUTE;

/**
 * Convex's client, keeping each answer for a while after the last page showing it is left. Convex drops one at once, so
 * every switch of page drew the loading bars until the server had answered again (Craig, 26 Dec 2026). A kept answer
 * still moves as the server's does, so a page opened again is never out of date.
 */
export class KeepingClient extends ConvexReactClient {
  private readonly kept = new Set<() => void>();

  override watchQuery: ConvexReactClient["watchQuery"] = (query, ...argsAndOptions) => {
    const watch = super.watchQuery(query, ...argsAndOptions);
    return {
      ...watch,
      onUpdate: (callback) => {
        const leave = watch.onUpdate(callback);
        return () => {
          this.keep(watch);
          leave();
        };
      },
    };
  };

  /** Signed out, or in as someone else: nothing of the last account's stays. */
  override clearAuth() {
    this.dropKept();
    super.clearAuth();
  }

  override close() {
    this.dropKept();
    return super.close();
  }

  private keep(watch: Watch<unknown>) {
    const drop = watch.onUpdate(() => {});
    const done = () => {
      clearTimeout(timer);
      this.kept.delete(done);
      drop();
    };
    const timer = setTimeout(done, KEPT_FOR_MS);
    this.kept.add(done);
  }

  private dropKept() {
    for (const done of [...this.kept]) done();
  }
}
