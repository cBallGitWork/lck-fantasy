// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { ListFilters } from "../../rift";
import { htmlOn, routerAt } from "../../testing/render";
import { given, Stepped } from "../../testing/steps";
import { TRANSFERS_PICTURE } from "./fixtures";
import { filtersFromSearch, filtersSearch, firstFilters, NO_FILTERS } from "./list";
import { opening } from "./opening";
import { ConfirmSheet } from "./ConfirmSheet";
import { PlayerList } from "./PlayerList";
import { Squad } from "./Squad";
import { TransfersPage, type TransfersPageProps } from "./TransfersPage";

// spec/12-pages.md, The pages: "A page's tab, filters and picks live in its web address" (Craig, 10 Dec 2026).

type Move = { to: string; search: (now: Record<string, unknown>) => Record<string, string>; replace?: boolean; resetScroll?: boolean };
const went = vi.hoisted((): Move[] => []);
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useNavigate: () => (go: Move) => went.push(go),
}));
beforeEach(() => void (went.length = 0));

const TEAMS =TRANSFERS_PICTURE.teams;
const OPENS = { ...NO_FILTERS, sort: "points" } as const;

/** Transfers on a router at `entries`' last address, as its screen opens it from `sell` and `buy`: its list's filters, and a change made to them. */
async function openAt(...entries: string[]) {
  const router = routerAt(...entries);
  await router.load();
  const search = router.state.location.search as Record<string, unknown>;
  const props: TransfersPageProps = { ...TRANSFERS_PICTURE, ...opening({ sell: search.sell, buy: search.buy }, TRANSFERS_PICTURE.squad) };
  let shown: ListFilters = NO_FILTERS;
  let change: (filters: ListFilters) => void = () => {};
  htmlOn(
    router,
    <Stepped
      draw={() => TransfersPage(props)}
      steps={[
        (page) => {
          ({ filters: shown, onFilters: change } = given(page, PlayerList));
        },
      ]}
    />,
  );
  return { router, shown, change };
}

describe("Transfers' filters in its address", () => {
  test("only what differs from how the list opens is written; All roles is written out where it opens on one", () => {
    expect(filtersSearch(OPENS, OPENS)).toEqual({});
    expect(filtersSearch({ ...OPENS, role: "mid", team: "T1", search: "ch", sort: "price" }, OPENS)).toEqual({ role: "mid", team: "T1", find: "ch", sort: "price" });
    expect(filtersSearch(OPENS, { ...OPENS, role: "mid" })).toEqual({ role: "all" });
  });

  test("read back: a number typed in the search comes back as text, and an unknown role, team or sort falls back", () => {
    expect(filtersFromSearch({ role: "jng", team: TEAMS[0], find: 12, sort: "owned" }, OPENS, TEAMS)).toEqual({ role: "jng", team: TEAMS[0], search: "12", sort: "owned" });
    expect(filtersFromSearch({ role: "wizard", team: "XYZ", sort: "form" }, { ...OPENS, role: "mid" }, TEAMS)).toEqual({ ...OPENS, role: "mid" });
    expect(filtersFromSearch({ role: "all" }, { ...OPENS, role: "mid" }, TEAMS).role).toBeNull();
  });

  test("Transfers opens from an address with filters on them, and comes back from another page to the same ones", async () => {
    const wanted = { role: "sup", team: TEAMS[0]!, search: "ke", sort: "price" } as const;
    expect((await openAt(`/transfers?role=sup&team=${TEAMS[0]}&find=ke&sort=price`)).shown).toEqual(wanted);
    const { router } = await openAt(`/transfers?role=sup&team=${TEAMS[0]}&find=ke&sort=price`, "/player/faker");
    router.history.back();
    await router.load();
    expect(router.state.location.pathname).toBe("/transfers");
    expect((await openAt(router.history.location.href)).shown).toEqual(wanted);
  });

  test("a change takes the address's place, `sell` and `buy` kept, and is what a reload opens", async () => {
    const chosen = { ...NO_FILTERS, search: "ke", sort: firstFilters(TRANSFERS_PICTURE.players, null).sort };
    (await openAt("/transfers?buy=chovy&team=T1")).change(chosen);
    expect(went).toHaveLength(1);
    expect(went[0]).toMatchObject({ to: "/transfers", replace: true, resetScroll: false });
    const search = went[0]!.search({ buy: "chovy", team: "T1" });
    expect(search).toEqual({ buy: "chovy", role: "all", find: "ke" });
    expect((await openAt(`/transfers?${new URLSearchParams(search)}`)).shown).toEqual(chosen);
  });

  test("a sale's move to the sold player's role goes in the address too, `buy` kept", async () => {
    const router = routerAt("/transfers?buy=chovy");
    await router.load();
    const props = { ...TRANSFERS_PICTURE, ...opening({ sell: undefined, buy: "chovy" }, TRANSFERS_PICTURE.squad) };
    htmlOn(router, <Stepped draw={() => TransfersPage(props)} steps={[(page) => given(page, Squad).onSell("coach")]} />);
    expect(went.map((go) => go.search({ buy: "chovy" }))).toEqual([{ buy: "chovy", role: "coach" }]);
  });

  test("after a confirm the list is on All roles, written out, so `buy` still in the address doesn't bring his role back", async () => {
    const router = routerAt("/transfers?buy=chovy");
    await router.load();
    const props = { ...TRANSFERS_PICTURE, picked: "chovy", reviewing: true };
    htmlOn(router, <Stepped draw={() => TransfersPage(props)} steps={[(page) => given(page, ConfirmSheet).onConfirm()]} />);
    await Promise.resolve();
    await Promise.resolve();
    expect(went.map((go) => go.search({ buy: "chovy" }))).toEqual([{ buy: "chovy", role: "all" }]);
  });

  test("`?buy=chovy` opens the list on his role and `?sell=coach` on Coach, with nothing written", async () => {
    expect((await openAt("/transfers?buy=chovy")).shown.role).toBe("mid");
    expect((await openAt("/transfers?sell=coach")).shown.role).toBe("coach");
    expect((await openAt("/transfers")).shown.role).toBeNull();
  });
});
