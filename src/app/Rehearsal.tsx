import { RouterContextProvider, useRouter, type AnyRouteMatch, type AnyRouter, type ParsedLocation } from "@tanstack/react-router";
import { ConvexProvider, useConvex } from "convex/react";
import { Component, startTransition, Suspense, use, useEffect, useState, type ReactNode } from "react";
import { SentToContext, type PlainPage } from "../parts";
import { ScriptContext, type Hold } from "./hold";
import { KeepingClient, type ReadsAhead } from "./keepingClient";

/** One page being read out of sight. */
interface Reading {
  router: AnyRouter;
  reads: ReadsAhead;
  /** Draws it once more, with what has come. */
  again: () => void;
  ready: (sentTo?: PlainPage) => void;
}

/**
 * Reads the next page out of sight while the one you are on stays up (`Hold`): it draws `children`, the page, at the next
 * address, so what the page needs is learnt from the page itself, none listed twice. React puts nothing on screen of a tree
 * that is still waiting, and this one always is, so the page's effects never run: no timer, no focus, no second live query.
 */
export function Rehearsal({ hold, children }: { hold: Hold; children: ReactNode }) {
  const router = useRouter();
  // None without a server.
  const client: unknown = useConvex();
  const [reading, setReading] = useState<Reading | null>(null);
  useEffect(() => {
    if (!(client instanceof KeepingClient)) return;
    return hold.readBy((location, ready) => {
      // Behind anything pressed meanwhile: the page you are on is still in use.
      const again = () => startTransition(() => setReading((now) => now && { ...now }));
      const reads = client.ahead(again);
      startTransition(() => setReading({ router: routerAt(router, location), reads, again, ready }));
      return () => {
        reads.stop();
        // Not the next one's, where another link has been followed since.
        setReading((now) => (now?.ready === ready ? null : now));
      };
    });
  }, [client, hold, router]);
  if (!reading) return null;
  return (
    <Suspense fallback={null}>
      <OutOfSight {...reading}>{children}</OutOfSight>
    </Suspense>
  );
}

/** One go at drawing the page. React starts each from nothing, so what it notes is this go's alone. */
function OutOfSight({ router, reads, again, ready, children }: Reading & { children: ReactNode }) {
  const script = scriptCheck(again);
  // After the draw: it ends the reading, which a draw may not do.
  const say = (sentTo?: PlainPage) => queueMicrotask(() => ready(sentTo));
  return (
    <>
      <RouterContextProvider router={router}>
        <ConvexProvider client={reads.client}>
          <SentToContext value={say}>
            <CatchFailed>
              <ScriptContext value={script.toCome}>{children}</ScriptContext>
            </CatchFailed>
          </SentToContext>
        </ConvexProvider>
      </RouterContextProvider>
      <Runs
        run={() => {
          if (script.isHere() && reads.answered()) say();
          return use(NEVER);
        }}
      />
    </>
  );
}

/** Notes whether the page's own script was here to draw it; one that wasn't draws it `again` once it is, or once it has failed. */
function scriptCheck(again: () => void) {
  let here = true;
  const toCome = (script: Promise<void>) => {
    here = false;
    void script.then(again);
  };
  return { toCome, isHere: () => here };
}

/** Never settles: what keeps the page out of sight. */
const NEVER = new Promise<never>(() => {});

/** Runs `run` in its turn of the draw, after what stands before it. */
function Runs({ run }: { run: () => unknown }) {
  run();
  return null;
}

/** A page that fails out of sight is ready: it fails again as it opens, where its error is shown and sent. */
class CatchFailed extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The app's router as it will stand once at `location`, for a page to read its address and draw its links from. */
function routerAt(router: AnyRouter, location: ParsedLocation): AnyRouter {
  const still = <T,>(value: T) => ({ get: () => value, subscribe: () => ({ unsubscribe: () => {} }) });
  const matches = router.matchRoutes(location).map((match: AnyRouteMatch): AnyRouteMatch => ({ ...match, status: "success" }));
  const byRoute = new Map(matches.map((match) => [match.routeId as string, still<AnyRouteMatch | undefined>(match)]));
  const none = still<AnyRouteMatch | undefined>(undefined);
  const stores = {
    status: still("idle"),
    location: still(location),
    resolvedLocation: still(location),
    ids: still(matches.map((match) => match.routeId as string)),
    matches: still(matches),
    byRoute,
    getMatchStore: (routeId: string) => byRoute.get(routeId) ?? none,
    __store: still({ status: "idle", isLoading: false, matches, location, resolvedLocation: location }),
  };
  return Object.create(router, { stores: { value: stores } }) as AnyRouter;
}
