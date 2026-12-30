// @vitest-environment node
// A save made as the sign-in runs out (spec/12-pages.md:357-358; Craig, 9 Dec 2026): kept in the tab as Log in
// opens, then sent once the page is signed in again, the server saying whether the deadline has passed.
import { ConvexError } from "convex/values";
import { afterEach, describe, expect, test, vi } from "vitest";
import { pickTeamSaves as pickTeamSavesIn } from "../screens/pick-team/ServerPickTeam";
import { SAVE_REFUSED } from "../screens/pick-team/words";
import { transfersSaves as transfersSavesIn } from "../screens/transfers/ServerTransfers";
import { DONE, NOT_DONE, REFUSED_WHY, WORDS as TRANSFERS_WORDS } from "../screens/transfers/words";
import { SAVED_NEWS, type TabStorage } from "../parts";
import { keptStorage } from "../testing/storage";
import { dropSave, finishKeptSave, keepSave, sendOrKeep, type SaveHome, type Saves } from "./logInToSave";

afterEach(() => vi.restoreAllMocks());

const refusing = (rule: string) => async () => {
  throw new ConvexError({ rule });
};
const ARGS = { competition: "lck", year: 2027, gameweek: 4, captain: "Zeus" };
const LCK_PICK_TEAM: SaveHome = { region: "lck", page: "pickTeam" };
const LCK_TRANSFERS: SaveHome = { region: "lck", page: "transfers" };
/** Each page's saves, their refusals' times in Seoul. */
const pickTeamSaves = (saveTeam: Parameters<typeof pickTeamSavesIn>[0]) => pickTeamSavesIn(saveTeam, "Asia/Seoul");
const transfersSaves = (runs: Parameters<typeof transfersSavesIn>[0]) => transfersSavesIn(runs, "Asia/Seoul");
/** The first look since the tab came back signed in from Log in. */
const finishBack = <Kind extends string>(storage: TabStorage, home: SaveHome, saves: Saves<Kind>) => finishKeptSave(storage, home, saves, true);

describe("a save refused as the sign-in runs out", () => {
  test("is kept for after Log in, which opens, and says Log in saves it", async () => {
    const storage = keptStorage();
    const opened = vi.fn();
    const outcome = await sendOrKeep(storage, LCK_PICK_TEAM, pickTeamSaves(refusing("signedOut")), { kind: "save", args: ARGS }, opened);
    expect(outcome).toEqual({ refused: SAVE_REFUSED.signedOut });
    expect(opened).toHaveBeenCalledOnce();
    const sent: unknown[] = [];
    expect(await finishBack(storage, LCK_PICK_TEAM, pickTeamSaves(async (args) => sent.push(args)))).toBe(SAVED_NEWS);
    expect(sent).toEqual([ARGS]);
  });

  test("any other refusal keeps nothing and opens nothing", async () => {
    const storage = keptStorage();
    const opened = vi.fn();
    expect(await sendOrKeep(storage, LCK_PICK_TEAM, pickTeamSaves(refusing("deadlinePassed")), { kind: "save", args: ARGS }, opened)).toEqual({ refused: SAVE_REFUSED.deadlinePassed });
    expect(opened).not.toHaveBeenCalled();
    expect(await finishBack(storage, LCK_PICK_TEAM, pickTeamSaves(async () => null))).toBeNull();
  });
});

describe("back from Log in, the kept save", () => {
  test("goes through once: a second look finds nothing to send", async () => {
    const storage = keptStorage();
    keepSave(storage, LCK_TRANSFERS, { kind: "confirm", args: ARGS });
    const confirm = vi.fn(async () => null);
    const saves = transfersSaves({ confirm, undo: vi.fn(), play: vi.fn() });
    expect(await finishBack(storage, LCK_TRANSFERS, saves)).toBe(TRANSFERS_WORDS.confirmed);
    expect(await finishBack(storage, LCK_TRANSFERS, saves)).toBeNull();
    expect(confirm).toHaveBeenCalledOnce();
  });

  test("is sent as what it was: an Undo as an Undo, a buff as a buff, each said done", async () => {
    for (const kind of ["undo", "play"] as const) {
      const storage = keptStorage();
      keepSave(storage, LCK_TRANSFERS, { kind, args: ARGS });
      const runs = { confirm: vi.fn(), undo: vi.fn(async () => null), play: vi.fn(async () => null) };
      expect(await finishBack(storage, LCK_TRANSFERS, transfersSaves(runs))).toBe(DONE[kind]);
      expect(runs[kind]).toHaveBeenCalledWith(ARGS);
      expect(runs.confirm).not.toHaveBeenCalled();
    }
  });

  test("with the deadline passed meanwhile, the server refuses it and the page says so", async () => {
    const storage = keptStorage();
    keepSave(storage, LCK_PICK_TEAM, { kind: "save", args: ARGS });
    expect(await finishBack(storage, LCK_PICK_TEAM, pickTeamSaves(refusing("deadlinePassed")))).toBe(SAVE_REFUSED.deadlinePassed);
    keepSave(storage, LCK_TRANSFERS, { kind: "confirm", args: ARGS });
    const saves = transfersSaves({ confirm: refusing("deadlinePassed"), undo: vi.fn(), play: vi.fn() });
    expect(await finishBack(storage, LCK_TRANSFERS, saves)).toBe(`${NOT_DONE.confirm} ${REFUSED_WHY.deadlinePassed}`);
  });

  test("belongs to its own page: Transfers never sends Pick Team's", async () => {
    const storage = keptStorage();
    keepSave(storage, LCK_PICK_TEAM, { kind: "save", args: ARGS });
    const confirm = vi.fn();
    expect(await finishBack(storage, LCK_TRANSFERS, transfersSaves({ confirm, undo: vi.fn(), play: vi.fn() }))).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  test("belongs to its own region: the LEC's Transfers never sends the LCK's, which waits for the LCK's page", async () => {
    const storage = keptStorage();
    keepSave(storage, LCK_TRANSFERS, { kind: "confirm", args: ARGS });
    const confirm = vi.fn(async () => null);
    const saves = transfersSaves({ confirm, undo: vi.fn(), play: vi.fn() });
    expect(await finishBack(storage, { region: "lec", page: "transfers" }, saves)).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
    expect(await finishBack(storage, LCK_TRANSFERS, saves)).toBe(TRANSFERS_WORDS.confirmed);
  });

  test("closing Log in drops it", async () => {
    const storage = keptStorage();
    keepSave(storage, LCK_PICK_TEAM, { kind: "save", args: ARGS });
    dropSave(storage, LCK_PICK_TEAM);
    const saveTeam = vi.fn();
    expect(await finishBack(storage, LCK_PICK_TEAM, pickTeamSaves(saveTeam))).toBeNull();
    expect(saveTeam).not.toHaveBeenCalled();
  });

  test("met anywhere but back from Log in is dropped, never sent: a page left in-app with Log in open, then opened again", async () => {
    const storage = keptStorage();
    keepSave(storage, LCK_PICK_TEAM, { kind: "save", args: ARGS });
    const saveTeam = vi.fn();
    expect(await finishKeptSave(storage, LCK_PICK_TEAM, pickTeamSaves(saveTeam), false)).toBeNull();
    expect(await finishBack(storage, LCK_PICK_TEAM, pickTeamSaves(saveTeam))).toBeNull();
    expect(saveTeam).not.toHaveBeenCalled();
  });

  test("one that can't be read is logged and dropped, never sent", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const storage = keptStorage({ "flol.keptSave.lck.pickTeam": "{not json" });
    const saveTeam = vi.fn();
    expect(await finishBack(storage, LCK_PICK_TEAM, pickTeamSaves(saveTeam))).toBeNull();
    expect(saveTeam).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalled();
    expect(storage.getItem("flol.keptSave.lck.pickTeam")).toBeNull();
  });
});
