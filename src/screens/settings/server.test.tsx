// @vitest-environment node
// Settings on a deployment (spec/12, Settings): the manager's own settings read from the server, what Save sends, and
// Saved said only once the server has saved; a refusal says why, a write limit with when to try again (#650).
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { MS_PER_HOUR } from "../../../shared/time";
import { knownZones, NO_SIGN_IN, VIEW_KEYS } from "../../parts";
import { WORDS as PARTS_WORDS } from "../../parts/words";
import { PATHS } from "../../paths";
import { expectInOrder, html, htmlAt, noop, plain } from "../../testing/render";
import { keptStorage, stubStorage } from "../../testing/storage";
import { BROWSER_ZONE, DEADLINE_AT, DRAFT, SAVED } from "./fixtures";
import { Settings } from "./index";
import type { Id } from "../../../convex/_generated/dataModel";
import { accountOf, deleteRowsOf, refusedLine, savedOf, sentOf, zonesWith, type MySettings } from "./server";
import { BROWSER, type Deleting } from "./settings";
import { SAVE_FAILED, TAB_NAMES, WORDS } from "./words";

// `gone`: the account deleted, its sign-in not yet gone from this browser (#1269).
const server = vi.hoisted(() => ({ mine: undefined as unknown, hasTeam: true, elsewhere: null as unknown, gone: false }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":hasTeam")) return server.hasTeam;
    if (name.endsWith(":mySignIn")) return server.gone ? null : { email: "jo@gmail.com", provider: "google", elsewhere: server.elsewhere };
    return server.hasTeam ? server.mine : null;
  },
  useMutation: () => async () => null,
}));

/** The Delete sheet opened at once, when set. */
const sheet = vi.hoisted(() => ({ open: undefined as Deleting | undefined }));
vi.mock("./SettingsForm", async (actual) => {
  const real = await actual<typeof import("./SettingsForm")>();
  return { ...real, Settings: (props: Parameters<typeof real.Settings>[0]) => <real.Settings {...props} deleting={sheet.open ?? props.deleting ?? null} /> };
});

/** What the page hands its save bar: Save as pressed. */
const page = vi.hoisted(() => ({ onSave: (): void => {}, onDownload: undefined as (() => void) | undefined }));
vi.mock("./SettingsPage", async (actual) => {
  const real = await actual<typeof import("./SettingsPage")>();
  return {
    ...real,
    SettingsPage: (props: Parameters<typeof real.SettingsPage>[0]) => {
      page.onSave = props.onSave;
      page.onDownload = props.onDownload;
      return <real.SettingsPage {...props} />;
    },
  };
});

const MINE: MySettings = {
  teamName: "Sam's Nine",
  favouriteTeam: "GEN",
  country: "South Korea",
  timeZone: "Asia/Seoul",
  deadlineReminder: true,
  weeklyRecap: false,
  favouriteTeamLocked: false,
  countryLocked: true,
  nameMax: 20,
  deadline: Date.parse(DEADLINE_AT),
  email: "sam@example.com",
  provider: "discord",
  otherTeams: ["Sam's EU Nine"],
  // A manager in Week 1 with 40 points and one private league of their own (#761).
  deleting: {
    weeks: { from: 1, to: 1, points: 40 },
    leagues: [
      { id: "overall" as Id<"leagues">, size: 0, kind: "overall" },
      { id: "korea" as Id<"leagues">, size: 0, kind: "country", country: "South Korea" },
      { id: "gen" as Id<"leagues">, size: 0, kind: "team", team: "GEN" },
      { id: "nine" as Id<"leagues">, size: 0, kind: "private", name: "Nine Lives", code: "NINE01", startGameweek: 1, maker: true },
    ],
    following: 2,
    followers: 1,
    made: [{ name: "Nine Lives", heir: "Jun's Jungle", here: true }],
  },
};

let storage: ReturnType<typeof keptStorage>;
beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => {
  storage = keptStorage();
  stubStorage(storage as Storage);
  server.mine = MINE;
  server.hasTeam = true;
  server.elsewhere = null;
  server.gone = false;
  sheet.open = undefined;
});

describe("signed in with no team (Craig, 29 Dec 2026, #1170)", () => {
  const jo = { ...NO_SIGN_IN, signedIn: true, teamName: null, noTeam: true };

  test("Settings is the Account part alone: the sign-in's email, Sign out and Delete account, with no tabs or download", async () => {
    server.hasTeam = false;
    const out = plain(await htmlAt(PATHS.settings, jo));
    expectInOrder(out, ["Settings", "jo@gmail.com", "from Google", WORDS.signOut, WORDS.public, WORDS.deleteAccount]);
    for (const gone of ["Log in", WORDS.favouriteTeam, WORDS.timeZone, TAB_NAMES.Display, TAB_NAMES.Emails, WORDS.download, "Baron Steal"]) expect(out).not.toContain(gone);
  });

  test("the top bar's Settings key opens it, where the team name would sit", async () => {
    server.hasTeam = false;
    const out = await htmlAt(PATHS.stats, jo);
    expect(out).toMatch(/<a[^>]*class="top-bar__me"[^>]*href="\/settings"[^>]*>Settings<\/a>/);
    expect(plain(out)).not.toContain("Log in");
  });

  test("its Delete sheet lists the sign-in and email alone, and the backups line", async () => {
    server.hasTeam = false;
    sheet.open = "account";
    const out = plain(await htmlAt(PATHS.settings, jo));
    expectInOrder(out, [WORDS.deleteTitle, WORDS.accountErased, WORDS.signInAndEmail, WORDS.backups, WORDS.back, WORDS.deleteAccount]);
    for (const gone of [WORDS.teamAndSquad, WORDS.follows, WORDS.keepCopy]) expect(out).not.toContain(gone);
  });

  test("once Delete account goes through, it loads until the sign-out lands, never an error (#1269)", async () => {
    server.hasTeam = false;
    server.gone = true;
    const out = await htmlAt(PATHS.settings, jo);
    expect(out).toContain(`aria-label="${PARTS_WORDS.loading}"`);
    expect(plain(out)).not.toContain(WORDS.deleteAccount);
  });
});

describe("signed in with a team in another region only (spec/16, #1243)", () => {
  const sam = { ...NO_SIGN_IN, signedIn: true, teamName: null, noTeam: true };
  beforeEach(() => {
    server.hasTeam = false;
    server.elsewhere = { teams: ["Sam's EU Nine"], deleting: MINE.deleting };
  });

  test("the top bar has the Settings key and no Log in", async () => {
    const out = await htmlAt(PATHS.stats, sam);
    expect(out).toMatch(/<a[^>]*class="top-bar__me"[^>]*href="\/settings"[^>]*>Settings<\/a>/);
    expect(plain(out)).not.toContain("Log in");
  });

  test("Settings is the Account part alone, with Download my data and no Delete team", async () => {
    const out = plain(await htmlAt(PATHS.settings, sam));
    expectInOrder(out, ["Settings", "jo@gmail.com", WORDS.signOut, WORDS.download, WORDS.deleteAccount]);
    for (const gone of ["Log in", WORDS.favouriteTeam, TAB_NAMES.Display, "Delete LCK team"]) expect(out).not.toContain(gone);
  });

  test("its Delete sheet names the other region's team and lists its leagues, never the sign-in alone", async () => {
    sheet.open = "account";
    const out = plain(await htmlAt(PATHS.settings, sam));
    expectInOrder(out, [WORDS.deleteTitle, "Sam's EU Nine is deleted at once.", WORDS.teamAndSquad, "Ranks in 4 leagues", "Nine Lives", WORDS.backups, WORDS.keepCopy]);
    for (const gone of [WORDS.signInAndEmail, WORDS.accountErased]) expect(out).not.toContain(gone);
  });
});

describe("the page on a deployment", () => {
  test("shows what the manager saved, the country locked alone, and the sign-in's email", async () => {
    const out = plain(await htmlAt(PATHS.settings, { ...NO_SIGN_IN, signedIn: true }));
    expectInOrder(out, ["Settings", "Team name", "Favourite team", "Country", "Locked since your first week", "South Korea"]);
    expect(await htmlAt(PATHS.settings, { ...NO_SIGN_IN, signedIn: true })).toContain(`value="Sam&#x27;s Nine"`);
  });

  test("loads, with no made-up team, until the server answers", async () => {
    server.mine = undefined;
    const out = plain(await htmlAt(PATHS.settings, { ...NO_SIGN_IN, signedIn: true }));
    expect(out).not.toContain("Baron Steal");
    expect(out).not.toContain("Team name");
  });

  test("the Delete sheet lists the manager's own rows, never the picture's made-up ones (#761)", async () => {
    sheet.open = "account";
    const out = plain(await htmlAt(PATHS.settings, { ...NO_SIGN_IN, signedIn: true }));
    expectInOrder(out, [
      "Delete account?",
      "Week 1 · 40 pts",
      "Ranks in 4 leagues",
      "Overall, South Korea, GEN supporters, 1 private",
      "2 following · 1 follower",
      "Nine LivesJun's Jungle becomes admin",
    ]);
    for (const made of ["Baron Steal", "Weeks 1–3", "187", "Ranks in 5", "United Kingdom", "12 following", "Pub League", "Haru"]) expect(out).not.toContain(made);
  });
});

describe("the Delete sheet's rows from the server's", () => {
  test("a league with nobody else in it is deleted, and another region's is the account's alone", () => {
    const rows = deleteRowsOf({ ...MINE.deleting, weeks: null, made: [{ name: "Solo", heir: null, here: true }, { name: "EU Pub", heir: "Jun EU", here: false }] });
    expect(rows).toContainEqual({ what: "Points and history" });
    expect(rows).toContainEqual({ what: "Solo", detail: WORDS.leagueGoes });
    expect(rows).toContainEqual({ what: "EU Pub", detail: "Jun EU becomes admin", account: true });
  });
});

describe("the server's settings as the page's, and back", () => {
  test("the browser's zone is none on the server; the theme stays in this browser and no banner is sent", () => {
    const saved = savedOf(MINE, "Dark");
    expect(saved).toMatchObject({ teamName: "Sam's Nine", favouriteTeam: "GEN", timeZone: "Asia/Seoul", theme: "Dark", deadlineReminder: true });
    expect(sentOf(saved)).toEqual({ teamName: "Sam's Nine", favouriteTeam: "GEN", country: "South Korea", timeZone: "Asia/Seoul", deadlineReminder: true, weeklyRecap: false });
    expect(savedOf({ ...MINE, timeZone: null }, "Device").timeZone).toBe(BROWSER);
    expect(sentOf({ ...saved, timeZone: BROWSER }).timeZone).toBeNull();
  });

  test("every zone the browser knows is offered, Berlin, Madrid and Warsaw too (spec/12, Settings)", () => {
    expect(knownZones()).toEqual(expect.arrayContaining(["Europe/Berlin", "Europe/Madrid", "Europe/Warsaw", "Asia/Seoul", "America/New_York"]));
  });

  test("a saved zone the list lacks is offered, so the picker shows it", () => {
    const zones = knownZones();
    expect(zonesWith(zones, "Mars/Olympus")).toEqual([...zones, "Mars/Olympus"]);
    expect(zonesWith(zones, "Asia/Seoul")).toEqual(zones);
    expect(zonesWith(zones, BROWSER)).toEqual(zones);
  });

  test("the Account tab names the provider; an account with no sign-in is said, not drawn", () => {
    expect(accountOf(MINE)).toEqual({ email: "sam@example.com", provider: "Discord" });
    expect(() => accountOf({ ...MINE, email: null })).toThrow("no email");
  });
});

describe("Save", () => {
  test("the write limit says when to try again, in the manager's zone (#650)", () => {
    const retryAt = Date.parse(DEADLINE_AT);
    expect(refusedLine({ rule: "tooManyWrites", kind: "saves", retryAt }, "Europe/London")).toBe("Not saved. Too many saves. Try again Wed 20 Jan 7:45am.");
    expect(refusedLine({ rule: "tooManyWrites", kind: "saves", retryAt: retryAt + MS_PER_HOUR }, "Asia/Seoul")).toBe("Not saved. Too many saves. Try again Wed 20 Jan 5:45pm.");
  });

  test("each refusal says why; one the page has no words for is logged and said as a failure", () => {
    expect(refusedLine({ rule: "favouriteTeamFixed" }, BROWSER_ZONE)).toBe("Not saved. Your favourite team is locked.");
    expect(refusedLine({ rule: "nameTooLong", max: 20 }, BROWSER_ZONE)).toBe("Not saved. Names are 20 characters at most.");
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    expect(refusedLine({ rule: "unknownCountry", country: "Korea" }, BROWSER_ZONE)).toBe(SAVE_FAILED);
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });

  test("a refused save keeps nothing, not even the theme; a saved one keeps the theme in this browser", async () => {
    const draft = { ...DRAFT, theme: "Dark" as const };
    const sent: unknown[] = [];
    html(<Settings saved={SAVED} draft={draft} browserZone={BROWSER_ZONE} onSave={async (values) => (sent.push(values), { refused: "Not saved. Your country is locked." })} />);
    page.onSave();
    await vi.waitFor(() => expect(sent).toEqual([draft]));
    expect(storage.getItem(VIEW_KEYS.theme)).toBeNull();

    html(<Settings saved={SAVED} draft={draft} browserZone={BROWSER_ZONE} onSave={async () => ({ saved: true })} />);
    page.onSave();
    await vi.waitFor(() => expect(storage.getItem(VIEW_KEYS.theme)).not.toBeNull());
  });

  test("a second press while a save is on its way sends nothing", async () => {
    let sends = 0;
    html(<Settings saved={SAVED} draft={DRAFT} browserZone={BROWSER_ZONE} onSave={() => (sends++, new Promise(noop))} />);
    page.onSave();
    page.onSave();
    await vi.waitFor(() => expect(sends).toBe(1));
  });
});

describe("Download my data (spec/12, Your data)", () => {
  /** The file a press saves, read back, or null when none was. */
  async function pressDownload(dataOf: () => Promise<unknown>): Promise<unknown> {
    const files: Blob[] = [];
    const link = { href: "", download: "", click: vi.fn() };
    vi.stubGlobal("document", { createElement: () => link });
    const made = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => (files.push(blob as Blob), "blob:flol"));
    const revoked = vi.spyOn(URL, "revokeObjectURL").mockImplementation(noop);
    html(<Settings saved={SAVED} browserZone={BROWSER_ZONE} dataOf={dataOf} />);
    page.onDownload!();
    await new Promise((done) => setTimeout(done, 0));
    made.mockRestore();
    revoked.mockRestore();
    vi.unstubAllGlobals();
    return files[0] === undefined ? null : JSON.parse(await files[0].text());
  }

  test("saves the server's six parts as the file, not the page's settings", async () => {
    const data = { team: [{ name: "Sam's Nine" }], squads: [], transfers: [], leagues: [], follows: { following: [], followers: [] }, settings: { country: "South Korea" } };
    expect(await pressDownload(async () => data)).toEqual(data);
  });

  test("a failed read saves no file, and is logged", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    expect(await pressDownload(() => Promise.reject(new Error("offline")))).toBeNull();
    expect(logged).toHaveBeenCalledWith("Download my data failed:", expect.any(Error));
    logged.mockRestore();
  });
});

test("a refusal shows over the save bar, as Pick Team's (spec/12)", async () => {
  const { SettingsPage } = await vi.importActual<typeof import("./SettingsPage")>("./SettingsPage");
  const props = {
    tab: "Team" as const, onTab: noop, saved: SAVED, draft: DRAFT, changed: ["teamName" as const], onChange: noop, onReset: noop, onSave: noop,
    account: { email: "a@b.c", provider: "Google" as const }, locked: false, countryLocked: false, nameMax: 20, deadlineAt: DEADLINE_AT, reminderHours: 24, emailsSent: false,
    browserZone: BROWSER_ZONE, zones: knownZones(), countries: [], onSignOut: noop, onDownload: noop, onDelete: noop, region: "LCK",
  };
  expectInOrder(plain(html(<SettingsPage {...props} refused="Not saved. Too many saves. Try again Wed 20 Jan 7:45am." />)), ["Not saved. Too many saves. Try again Wed 20 Jan 7:45am.", "1 change: team name", "Save"]);
  expect(plain(html(<SettingsPage {...props} />))).not.toContain("Not saved");
});
