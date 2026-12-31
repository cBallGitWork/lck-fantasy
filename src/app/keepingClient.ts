import { ConvexReactClient, type Watch } from "convex/react";
import { convexToJson } from "convex/values";
import { getFunctionName } from "convex/server";
import { MS_PER_MINUTE } from "../../shared/time";

/** How long a page's answers are kept once it is left: long enough to look round the site and come back. */
export const KEPT_FOR_MS = 5 * MS_PER_MINUTE;

/** A page's reads while it is drawn out of sight (`KeepingClient.ahead`). */
export interface ReadsAhead {
  /** The client the page out of sight reads through. */
  client: ConvexReactClient;
  /** Whether every query asked so far has its answer, an error included. */
  answered: () => boolean;
  /** Lets the answers go, each kept as a left page's is, for the page to open with. */
  stop: () => void;
}

/**
 * Convex's client, keeping each answer for a while after the last page showing it is left. Convex drops one at once, so
 * every switch of page drew the loading bars until the server had answered again (Craig, 26 Dec 2026). A kept answer
 * still moves as the server's does, so a page opened again is never out of date.
 */
export class KeepingClient extends ConvexReactClient {
  private readonly kept = new Set<() => void>();
  /** Stops each page being read out of sight now. */
  private readonly aheads = new Set<() => void>();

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

  /**
   * Reads for a page drawn but never shown. Convex asks a query only once its page is on screen, so here each is asked as it
   * is first read, once, and `onAnswer` runs as an answer comes. They are the queries the page asks when it opens, no more.
   */
  ahead(onAnswer: () => void): ReadsAhead {
    const asked = new Map<string, { answered: () => boolean; leave: () => void }>();
    const watchQuery: ConvexReactClient["watchQuery"] = (query, ...argsAndOptions) => {
      const watch = this.watchQuery(query, ...argsAndOptions);
      const read = () => watch.localQueryResult();
      return {
        ...watch,
        localQueryResult: () => {
          const answer = read();
          const key = JSON.stringify([getFunctionName(query), convexToJson(argsAndOptions[0] ?? {})]);
          if (answer === undefined && !asked.has(key)) asked.set(key, { answered: () => hasAnswer(read), leave: watch.onUpdate(onAnswer) });
          return answer;
        },
      };
    };
    const leaveAll = () => {
      asked.forEach((query) => query.leave());
      asked.clear();
    };
    this.aheads.add(leaveAll);
    return {
      client: Object.create(this, { watchQuery: { value: watchQuery } }) as ConvexReactClient,
      answered: () => [...asked.values()].every((query) => query.answered()),
      stop: () => {
        this.aheads.delete(leaveAll);
        leaveAll();
      },
    };
  }

  /** Signed out, or in as someone else: nothing of the last account's stays. */
  override clearAuth() {
    for (const leaveAll of this.aheads) leaveAll();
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

/** Whether a read has its answer; a query that failed throws, which is one: the page says so when it opens. */
function hasAnswer(read: () => unknown): boolean {
  try {
    return read() !== undefined;
  } catch {
    return true;
  }
}
