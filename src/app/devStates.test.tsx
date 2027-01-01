// @vitest-environment node
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { DEV_STATE_PARAM } from "../parts";
import { DEV_STATES, DEV_STATES_PATH } from "./devStates";
import { LandingScreen, PlayoffsPopup } from "./router";
import { htmlAt, plain, trucksIn } from "../testing/render";

// Their scripts are fetched only when they are needed, by a visitor or with news to tell, so a static render needs them first.
beforeAll(async () => {
  await LandingScreen.preload?.();
  await PlayoffsPopup.preload?.();
});

/** What each picture shows that marks its state, as the page draws it. */
const KEY: Record<string, string> = {
  "home/live": "Your players",
  "home/idle": "Week 4 lineup",
  "home/buff": "home__buff-icon",
  "home/buff-live": "Double Captain",
  "playoffs-popup/playoffs": "LCK · 6 teams left",
  "landing/visitor": "No sign-up to start",
  "landing/visitor-break": "Picking opens",
  "landing/visitor-break-no-dates": "landing__over\">Split 1 is over</b>",
  "pick-team/pick": "rift-map",
  "pick-team/slots": "squad-table__list",
  "pick-team/swap": "On this week",
  "front-door/front": "Picked",
  "front-door/part": "Remove Zeus",
  "front-door/joining": "Office Rift",
  "front-door/part-ahead": "Next 3 weeks",
  "transfers/transfers": "Review and confirm",
  "transfers/sold": "Choose a player",
  "transfers/bought": "1 transfer",
  "transfers/confirm": "Confirm your transfers",
  "transfers/confirm-three": "Confirm 3 transfers",
  "transfers/confirm-five": "Confirm 5 transfers",
  "transfers/two-buffs": "Unlimited budget",
  "transfers/confirmed": "Transfers confirmed",
  "transfers/ask-remake": "Play Remake?",
  "transfers/remake": "On this week",
  "transfers/ask-limitless": "Play Limitless?",
  "transfers/limitless": "One buff a week",
  "transfers/limitless-confirm": "Confirm your transfers",
  "transfers/ahead": "Next 3 weeks",
  "transfers/ahead-sold": "Next 3 weeks",
  "between-splits/break": "Transfers open",
  "between-splits/break-no-dates": "deadline-head__due-over\">Split 1 is over</b>",
  "between-splits/break-transfers": "First deadline",
  "between-splits/front-door": "Picking opens",
  "between-splits/front-door-no-dates": "deadline-head__due-over\">LCK 2027</b>",
  "between-splits/home": "Split 2 deadlines",
  "between-splits/home-no-dates": "Season points",
  "points/points": "Zeus",
  "points/rift-live": "Not final",
  "points/sub": "Auto-sub",
  "points/double": "× 2",
  "points/three": "-third",
  "points/hit": "1 extra transfer",
  "leagues/league": "Pub League",
  "leagues/overall": "Unkillable FC",
  "leagues/legend": 'class="table__figure leagues__c-split">Split 2</th>',
  "leagues/admin": "Remove a manager",
  "leagues/create": ">Counts from</span>",
  "leagues/created": "OFF-9R3D",
  "leagues/join": "Code or link",
  "leagues/member": "FLOL-22XB",
  "leagues/delete": "Delete Pub League?",
  "leagues/leave": "Leave Flol Discord?",
  "leagues/before": 'Team</th><th scope="col" class="table__figure leagues__c-total">Total</th>',
  "leagues/join-bad": "No league with that code",
  "leagues/remove-pick": 'aria-label="Remove Zeus Juice"',
  "leagues/remove": "Remove Zeus Juice?",
  "leagues/rename": 'aria-label="League name"',
  "leagues/cap": "25 leagues already",
  "leagues/none": "None yet",
  "leagues/soon": "Week 4 starts Wed 20 Jan",
  "leagues/loading": "Table loading",
  "leagues/error": "Table didn&#x27;t load",
  "leagues/unranked": 'Overall · <span class="hint">Unranked',
  "stats/stats": "Players",
  "stats/pergame": 'aria-pressed="true">Per game',
  "stats/coaches": "Most barons",
  "stats/captains": "Most captained",
  "live/live": "3/0/2",
  "live/idle": "Also today",
  "live/down": "Live points down",
  "series/series": "27:10",
  "series/events": "Coaches",
  "series/f21": "Gen.G",
  "series/live": "Not final",
  "series/next": "Best of 3 · LCK Cup · Week 4",
  "compare/compare": "Chovy",
  "compare/pick": 'placeholder="Find a player"',
  "compare/coaches": "Ryu",
  "price-changes/week-4": "Week 4",
  "settings/settings": 'value="Baron Steal Club"',
  "settings/display": "Time zone",
  "settings/emails": "No emails yet",
  "settings/emails-on": "Deadline reminder",
  "settings/account": "Sign out",
  "settings/delete": "Backups are deleted within 30 days",
  "lck-hub/hub": "series-mirror__heads",
  "lck-hub/results": "series-mirror__code--lost",
  "lck-hub/standings": "Baron group",
  "lck-hub/teams": "Academy",
  "player-card/card": "Transfers this week",
  "player-card/week": "Captain 17 ×1.5 =",
  "player-card/fixtures": "Rested for Wednesday",
  "player-card/champs": "Avg pts",
  "coach-card/coach": "Among 10 coaches",
  "coach-card/week": "+3 if won, −1 if lost",
  "coach-card/roster": "Oner",
  "profile/points": "Highest",
  "profile/history": "Week rank",
  "profile/transfers": "Pts gained",
  "following/following": "Cheer / Jeer",
  "following/truck": "SET AND FORGET IS NOT A PHILOSOPHY.",
  "following/none": "Find managers in Leagues ›",
  "following/waiting": "Waiting",
  "help/help": "Flol is a free fantasy game",
  "help/help-step4": "‹ Step 3: Choose your Captain",
  "help/rules": "Choosing your starters",
  "help/rules-open": "₩20.1m",
};

const named = DEV_STATES.map((s) => ({ ...s, name: `${s.page}/${s.state}` }));
const withParam = named.filter((s) => s.url.includes(`${DEV_STATE_PARAM}=`));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("every listed state has its key content, and every key a state", () => {
  expect(Object.keys(KEY).sort()).toEqual(named.map((s) => s.name).sort());
  expect(new Set(named.map((s) => s.name)).size).toBe(named.length);
});

test.each(named)("$name opens at $url and shows its picture's key content", async ({ name, url, picture }) => {
  const warn = vi.spyOn(console, "warn");
  expect(await htmlAt(url)).toContain(KEY[name]);
  expect(warn).not.toHaveBeenCalled();
  expect(picture).toMatch(/^docs\/design\/approved\/[a-z-]+\/([a-z]+-)*1440(-[\w-]+)?\.png$/);
});

test.each(named)("$name never says Truck", async ({ url }) => {
  expect(trucksIn(plain(await htmlAt(url)))).toEqual([]);
});

test.each(withParam)("$name is the param's doing: its route alone doesn't show it", async ({ name, url }) => {
  expect(await htmlAt(url.split("?")[0]!)).not.toContain(KEY[name]);
});

test("a build ignores the param", async () => {
  vi.stubEnv("DEV", false);
  const idle = withParam.find((s) => s.name === "home/idle")!;
  expect(await htmlAt(idle.url)).not.toContain(KEY["home/idle"]);
});

test("a state a screen can't open is said, not dropped", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(await htmlAt(`/?${DEV_STATE_PARAM}=nope`)).toContain(KEY["home/live"]);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('No dev state "nope"'));
});

test("/dev/states links every state", async () => {
  const page = await htmlAt(DEV_STATES_PATH);
  for (const { url, picture } of DEV_STATES) {
    expect(page).toContain(`href="${url.replace(/&/g, "&amp;")}"`);
    expect(page).toContain(picture);
  }
});
