// The Corrections and Stats file tabs, each job from the page's own keys to the row it stores (#1015, #1016; AC-895 to
// AC-903). In the edge runtime, as convex-test runs the server there.
import { convexTest } from "convex-test";
import { ConvexError } from "convex/values";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { asAdmin } from "../../../convex/admin/access.setup";
import type { Forfeits } from "../../../convex/admin/forfeits";
import type { PlayerMoves } from "../../../convex/admin/playerMoves";
import type { FoundLeague, FoundTeam } from "../../../convex/admin/teamNames";
import { entryOf, make, newEntry, passDeadlines, world } from "../../../convex/leagues/store.setup";
import schema from "../../../convex/schema";
import { modules } from "../../../convex/test.setup";
import { LCK } from "../../../convex/world/season.fixture";
import { storeTeam } from "../../../convex/world/teams.fixture";
import { REGION } from "../../../shared/region";
import { MS_PER_HOUR } from "../../../shared/time";
import { Field, Select } from "../../parts";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import type { Read } from "./AdminPage";
import { AskSheet, jobError } from "./ask";
import { CorrectionsTab, ForfeitJob, Found, LeagueNameJob, MoveJob, Search, TeamNameJob } from "./CorrectionsTab";
import type { Jobs } from "./jobs";
import { StatsFileTab } from "./StatsFileTab";
import { JOBS, WORDS } from "./words";

afterEach(() => vi.unstubAllEnvs());

const ZONE = "Europe/London";
/** Thu 21 Jan 2027, 5pm KST: 8am in London, the admin's own zone. */
const START = Date.UTC(2027, 0, 21, 8);
const COMPETITION = { competition: LCK.competition };
const DRIVE_ID = "1hnpbrUpBMS1TZI7IovfpKeZfWJH1Aptm";
const unasked = () => Promise.reject(new Error("unasked"));

/** Picks `value` in the list named `label`. */
const pick = (label: string, value: string): Step => (page) => given(page, Select, (list) => list.label === label).onChange(value);
/** Presses the job's own key, which asks. */
const pressKey: Step = (page) => given(page, "button").onClick!({} as never);
const yes: Step = (page) => given(page, AskSheet).onYes();

/** What a call the page made came to: a page's call is made as it is drawn, and settles after. */
function calls<A extends unknown[], R>(call: (...args: A) => Promise<R>) {
  const made: Promise<R>[] = [];
  return {
    made,
    on: (...args: A) => {
      const one = call(...args);
      made.push(one);
      return one;
    },
  };
}
const drawn = (draw: () => ReactNode, steps: Step[]) => text(<Stepped draw={draw} steps={steps} />);

describe("a forfeit, from the page to the stored series", () => {
  const FORFEITS: Forfeits = {
    season: "LCK 2027",
    series: [
      { matchId: "m1", teams: ["T1", "GEN"], startsAt: START, bestOf: 5 },
      { matchId: "m2", teams: ["T1", "GEN"], startsAt: START + 24 * MS_PER_HOUR },
    ],
    more: false,
  };
  const job = (forfeits: Read<Forfeits>, onForfeit: Jobs["onForfeit"] = unasked) => () => ForfeitJob({ forfeits, onForfeit, zone: ZONE });

  test("the series is picked by its teams and date, and its sheet says what will change before anything is sent", () => {
    const steps = [pick(JOBS.series, "m1"), pick(JOBS.winner, "GEN"), pressKey];
    const out = drawn(job(FORFEITS), steps);
    expectInOrder(out, ["T1 v GEN, Thu 21 Jan 8:00am", "T1 v GEN, Fri 22 Jan 8:00am", "Forfeit T1 v GEN?", "GEN win 3-0 with no games played, in the series due Thu 21 Jan 8:00am.", "You can't undo this."]);
  });

  test("the key waits for a series, a winner and a score, which a series of no known length asks for", () => {
    const key = (steps: Step[]) => html(<Stepped draw={job(FORFEITS)} steps={steps} />).includes('disabled=""');
    expect(key([])).toBe(true);
    expect(key([pick(JOBS.series, "m1")])).toBe(true);
    expect(key([pick(JOBS.series, "m2"), pick(JOBS.winner, "T1")])).toBe(true);
    expect(key([pick(JOBS.series, "m2"), pick(JOBS.winner, "T1"), pick(JOBS.score, "2")])).toBe(false);
  });

  test("its yes stores the winner's sweep at the scheduled start", async () => {
    const t = convexTest(schema, modules);
    const season = await t.mutation(internal.world.season.loadSeason, {});
    const [t1, gen] = await t.run(async (ctx) => {
      await ctx.db.insert("scheduledSeries", { season, matchId: "m1", teams: ["T1", "GEN"], startsAt: Date.UTC(2027, 5, 1), bestOf: 3, games: [], state: "toCome", started: [] });
      return [await storeTeam(ctx, "T1"), await storeTeam(ctx, "GEN")];
    });
    const admin = asAdmin(t);
    const forfeits = await admin.query(api.admin.forfeits.forfeits, COMPETITION);
    const { on, made } = calls<Parameters<Jobs["onForfeit"]>, unknown>((forfeit) => admin.mutation(api.admin.forfeits.enterForfeit, { ...COMPETITION, ...forfeit }));
    drawn(job(forfeits, on), [pick(JOBS.series, "m1"), pick(JOBS.winner, "GEN"), pressKey, yes]);
    await Promise.all(made);
    const stored = await t.run((ctx) => ctx.db.query("series").collect());
    expect(stored).toMatchObject([{ teams: [gen, t1], score: [2, 0], forfeitAt: Date.UTC(2027, 5, 1) }]);
    expect((await admin.query(api.admin.forfeits.forfeits, COMPETITION)).series).toEqual([]);
  });

  test("nothing to forfeit, no season and a failed read each say so", () => {
    expect(drawn(job({ season: "LCK 2027", series: [], more: false }), [])).toContain(JOBS.noSeries);
    expect(drawn(job({ season: null, series: [], more: false }), [])).toContain(WORDS.noSeason);
    expect(drawn(job(new Error("Server down")), [])).toContain("Server down");
  });
});

describe("a player move, from the page to the stored price", () => {
  test("picked by team and name, his own team not offered; the yes stores his new team", async () => {
    const { t } = await world();
    const admin = asAdmin(t);
    const moves = await admin.query(api.admin.playerMoves.playerMoves, COMPETITION);
    const { on, made } = calls<Parameters<Jobs["onMove"]>, { gameweek: number }>((move) => admin.mutation(api.admin.playerMoves.movePlayer, { ...COMPETITION, ...move }));
    const job = () => MoveJob({ moves, onMove: on });
    const asking = drawn(job, [pick(JOBS.player, "Zeus"), pick(JOBS.newTeam, "T1"), pressKey]);
    expectInOrder(asking, ["HLE Zeus", "Move Zeus to T1?", "Zeus goes from HLE to T1 from", "at the same price"]);
    expect(made).toHaveLength(0);
    const offered = html(<Stepped draw={job} steps={[pick(JOBS.player, "Zeus")]} />);
    expect(offered).toContain('<option value="T1">T1</option>');
    expect(offered).not.toContain('<option value="HLE">HLE</option>');
    drawn(job, [pick(JOBS.player, "Zeus"), pick(JOBS.newTeam, "T1"), pressKey, yes]);
    expect(await Promise.all(made)).toEqual([{ gameweek: 1 }]);
    expect((await t.run((ctx) => ctx.db.query("prices").collect())).find((row) => row.handle === "Zeus")).toMatchObject({ team: "T1", setBy: "admin" });
  });

  test("once every deadline has passed it says so", async () => {
    const { t } = await world();
    await passDeadlines(t, 100);
    const moves: PlayerMoves = await asAdmin(t).query(api.admin.playerMoves.playerMoves, COMPETITION);
    expect(drawn(() => MoveJob({ moves, onMove: unasked }), [])).toContain(WORDS.noDeadlineLeft);
  });
});

describe("an offensive name, from the page to the stored one", () => {
  test("two teams of one name are told apart, and the one reset gets a stand-in", async () => {
    const { t, t1, gen } = await world();
    const one = await newEntry(t, "Something vile", "South Korea", t1);
    const two = await newEntry(t, "Something vile", "France", gen);
    const admin = asAdmin(t);
    const found = await admin.query(api.admin.teamNames.findTeams, { ...COMPETITION, name: "vile" });
    const { on, made } = calls<[Id<"entries">], string>((entry) => admin.mutation(api.admin.teamNames.resetTeamName, { entry }));
    const job = () => TeamNameJob({ found, onFindTeams: unasked, onResetTeam: on, zone: ZONE });
    expectInOrder(drawn(job, []), ["South Korea · T1 · joined", "France · GEN · joined"]);
    const reset: Step = (page) => given(page, Found<FoundTeam>).onAct(found.found[1]!);
    expectInOrder(drawn(job, [reset]), ["Reset Something vile?", JOBS.resetLine]);
    expect(made).toHaveLength(0);
    drawn(job, [reset, yes]);
    const [standIn] = await Promise.all(made);
    expect(standIn).toMatch(/^Team \d{5}$/);
    expect(await t.run(async (ctx) => [(await ctx.db.get(one))!.teamName, (await ctx.db.get(two))!.teamName])).toEqual(["Something vile", standIn]);
  });

  test("a league is told apart by its code and maker, and takes the new name typed", async () => {
    const { t, t1 } = await world();
    const { league, code } = await make(t, await entryOf(t, "Faker Fan", "United Kingdom", t1), "Something vile");
    const admin = asAdmin(t);
    const found = await admin.query(api.admin.teamNames.findLeagues, { ...COMPETITION, name: "something" });
    const { on, made } = calls<[Id<"leagues">, string], string>((id, name) => admin.mutation(api.admin.teamNames.renameLeague, { league: id, name }));
    const job = () => LeagueNameJob({ found, onFindLeagues: unasked, onRenameLeague: on });
    expect(drawn(job, [])).toContain(`${code} · made by Faker Fan`);
    // With no new name typed, the row's key is off.
    expect(html(<Stepped draw={job} steps={[]} />)).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Rename Something vile"/);
    const typed: Step = (page) => given(page, Field, (field) => field.label === JOBS.newName).onChange!({ target: { value: "Pub League" } } as never);
    const rename: Step = (page) => given(page, Found<FoundLeague>).onAct(found.found[0]!);
    expectInOrder(drawn(job, [typed, rename]), ["Rename Something vile?", "Every member sees Pub League from now on."]);
    drawn(job, [typed, rename, yes]);
    await Promise.all(made);
    expect(await t.run((ctx) => ctx.db.get(league))).toMatchObject({ name: "Pub League" });
  });

  test("Find sends the name typed, and a search with nothing to show says so", () => {
    const sent: string[] = [];
    const onFindTeams = (name: string) => {
      sent.push(name);
      return Promise.resolve({ found: [], more: false });
    };
    drawn(() => TeamNameJob({ onFindTeams, onResetTeam: unasked, zone: ZONE }), [(page) => given(page, Search).onName("vile"), (page) => given(page, Search).onFind()]);
    expect(sent).toEqual(["vile"]);
    expect(drawn(() => TeamNameJob({ found: { found: [], more: false }, onFindTeams, onResetTeam: unasked, zone: ZONE }), [])).toContain(JOBS.noneFound);
    expect(drawn(() => TeamNameJob({ onFindTeams, onResetTeam: unasked, zone: ZONE }), [])).not.toContain(JOBS.noneFound);
  });

  test("a list cut short says so, and a whole one doesn't", () => {
    const team: FoundTeam = { entry: "e" as Id<"entries">, teamName: "Vile", country: "France", joinedAt: START };
    const names = (more: boolean) => drawn(() => TeamNameJob({ found: { found: [team], more }, onFindTeams: unasked, onResetTeam: unasked, zone: ZONE }), []);
    expect(names(true)).toContain(JOBS.moreFound);
    expect(names(false)).not.toContain(JOBS.moreFound);
    const series = (more: boolean) => drawn(() => ForfeitJob({ forfeits: { season: "LCK 2027", series: [], more }, onForfeit: unasked, zone: ZONE }), []);
    expect(series(true)).toContain(JOBS.moreSeries);
    expect(series(false)).not.toContain(JOBS.moreSeries);
  });

  test("the tab names the region its jobs act on, over all four", () => {
    const jobs = { forfeits: undefined, moves: undefined, oeFile: undefined, onForfeit: unasked, onMove: unasked, onFindTeams: unasked, onResetTeam: unasked, onFindLeagues: unasked, onRenameLeague: unasked, onSetFile: unasked };
    expectInOrder(text(<CorrectionsTab jobs={jobs} zone={ZONE} />), [REGION.name, JOBS.forfeit, JOBS.move, JOBS.teamName, JOBS.leagueName]);
    expect(text(<CorrectionsTab jobs={{ ...jobs, forfeits: { season: "LEC 2027", series: [], more: false } }} zone={ZONE} />)).toContain("LEC 2027");
  });
});

describe("the stats file, from the page to the season", () => {
  const send: Step = (page) => given(page, "form").onSubmit!({ preventDefault: noop } as never);
  const paste = (value: string): Step => (page) => given(page, Field).onChange!({ target: { value } } as never);

  test("a whole Drive link pasted asks with the id read from it, and its yes stores that id", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, {});
    const admin = asAdmin(t);
    const oeFile = await admin.query(api.feeds.settled.oeFile, COMPETITION);
    const { on, made } = calls<[number, string], unknown>((year, file) => admin.mutation(api.feeds.settled.setOeFile, { ...COMPETITION, year, file }));
    const tab = () => StatsFileTab({ oeFile, onSetFile: on });
    expectInOrder(drawn(tab, []), ["LCK 2027", `${JOBS.file}: ${JOBS.noFile}`]);
    const link = paste(`https://drive.google.com/file/d/${DRIVE_ID}/view?usp=sharing`);
    expectInOrder(drawn(tab, [link, send]), ["Save LCK 2027's stats file?", `Final stats will come from ${DRIVE_ID}.`]);
    expect(made).toHaveLength(0);
    drawn(tab, [link, send, yes]);
    await Promise.all(made);
    const after = await admin.query(api.feeds.settled.oeFile, COMPETITION);
    expect(drawn(() => StatsFileTab({ oeFile: after, onSetFile: unasked }), [])).toContain(`${JOBS.file}: ${DRIVE_ID}`);
  });

  test.each(["", "not a link"])("%j is refused in words, and nothing is asked", (value) => {
    const tab = () => StatsFileTab({ oeFile: { season: { label: "LEC 2027", year: 2027 }, driveId: null }, onSetFile: unasked });
    const out = drawn(tab, [paste(value), send]);
    expect(out).toContain("That isn't a Drive file. Paste its link or its id.");
    expect(out).not.toContain("Save LEC 2027's stats file?");
  });
});

test("the server's refusal is said in words, and any other failure as it came", () => {
  const said = (rule: object) => jobError(new ConvexError(rule as never)).message;
  expect(said({ rule: "seriesIn", winner: "T1", loser: "GEN" })).toBe("T1 v GEN already has a result that day.");
  expect(said({ rule: "pricesMoving", gameweek: 2 })).toMatch(/^Prices are still moving for .+\. Try again in a few minutes\.$/);
  expect(said({ rule: "nameTooLong", max: 30 })).toBe("League names are 30 characters at most.");
  expect(said({ rule: "notAdmin", account: "k57" })).toContain("Not an admin.");
  expect(jobError(new Error("Server down")).message).toBe("Server down");
});
