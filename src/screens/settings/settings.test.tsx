// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { timeIn } from "../../parts";
import { LEAVE_WORDS } from "../../parts/words";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { DeleteSheet } from "./DeleteSheet";
import { BROWSER_ZONE, DEADLINE_AT, DELETE_ROWS, DRAFT, LOCKED, NAME_MAX, OPEN, SAVED } from "./fixtures";
import { Settings } from "./index";
import { canSave, changedFields, counter, type SettingsValues } from "./settings";
import { changeCount, changeNames } from "./words";

/** What the drawn page hands its Leave sheet and its unsaved-changes guard. */
const leaving = vi.hoisted(() => ({ onLeave: (): void => {}, letGo: { current: false }, onSignOut: (): void => {} }));
vi.mock("../../parts", async (actual) => {
  const parts = await actual<typeof import("../../parts")>();
  return {
    ...parts,
    LeaveSheet: (props: Parameters<typeof parts.LeaveSheet>[0]) => {
      leaving.onLeave = props.onLeave;
      return <parts.LeaveSheet {...props} />;
    },
    LeaveGuard: (props: Parameters<typeof parts.LeaveGuard>[0]) => {
      leaving.letGo = props.letGo ?? leaving.letGo;
      return <parts.LeaveGuard {...props} />;
    },
  };
});
// The page's own Sign out key, as the page hands it over.
vi.mock("./SettingsPage", async (actual) => {
  const page = await actual<typeof import("./SettingsPage")>();
  return {
    ...page,
    SettingsPage: (props: Parameters<typeof page.SettingsPage>[0]) => {
      leaving.onSignOut = props.onSignOut;
      return <page.SettingsPage {...props} />;
    },
  };
});

const PICTURE = { draft: DRAFT, browserZone: BROWSER_ZONE };

const settings = (props: Partial<Parameters<typeof Settings>[0]> = {}) => html(<Settings {...PICTURE} {...props} />);
const words = (props: Partial<Parameters<typeof Settings>[0]> = {}) => text(<Settings {...PICTURE} {...props} />);

/** The save bar, pinned to the window's foot: the changes, Save, then Reset (What binds). */
const SAVE_BAR = ["1 change: team name", "Save", "Reset"];
const FOOT = ["Help", "Privacy", "Terms", "privacy email"];
const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/;

describe("Settings, one page as its picture draws it", () => {
  test("it opens as its picture: the head, your team, the time zone, the account, the delete key, the save bar, the foot", () => {
    const out = settings();
    expect(out).toContain('data-screen="settings"');
    expectInOrder(out, [
      '<span class="top-bar__name">Baron Steal FC</span> <span aria-hidden="true">▾</span>',
      '<h1 class="settings__title">Settings</h1>',
      "Your LCK team",
      'alt="T1 crest"',
      "Team name",
      'role="img" aria-label="16 of 20 characters">16/20<',
      'value="Baron Steal Club"',
      "187</b> pts",
      "<span>T1</span>",
      'aria-label="Locked"',
      'aria-label="United Kingdom"',
      "<span>United Kingdom</span>",
      'aria-label="Locked"',
      "Time zone",
      "Browser · Europe/London",
      "Deadline",
      "Wed 20 Jan 7:45am",
      "Account",
      "Sign out",
      "Download my data",
      "Delete account",
    ]);
    expectInOrder(words(), ["Delete account", ...FOOT]);
    expectInOrder(words(), SAVE_BAR);
  });

  test("it is one page: no tabs, no theme, and nothing of emails while Flol sends none (Craig, 2 Jan 2027)", () => {
    expect(settings()).not.toMatch(/role="tab"|class="tabs/);
    for (const gone of ["Theme", "Emails", "Deadline reminder"]) expect(words()).not.toContain(gone);
  });

  test("a locked favourite team and country are each their name and a padlock on the head, never a list or a greyed control", () => {
    const out = settings();
    expect(out).not.toContain("team-tiles");
    expect(out).not.toContain('aria-label="Country"');
    expect(out).not.toContain("key-off");
    expect(out.match(/class="settings__held-one"/g)).toHaveLength(2);
    expect(words()).not.toContain("Locked since");
  });

  test("before either locks, each is open to change under its name, with a padlock and the time it locks", () => {
    const out = settings({ teamLock: OPEN });
    expectInOrder(out, ["Favourite team</span>", 'aria-label="Locks"', "Wed 20 Jan 7:45am", 'aria-pressed="true" aria-label="T1"', "Country</span>", 'aria-label="Locks"', "Wed 20 Jan 7:45am", 'aria-label="Country"', ">South Korea<"]);
    expect(out.match(/class="team-tiles__team(?: team-tiles__team--on)?"/g)).toHaveLength(10);
    expect(out).not.toContain("settings__held-one");
  });

  // spec/16: the country is the account's, so a team already playing in the other region locks it first.
  test("the country can lock before the favourite team: each shows its own state", () => {
    const out = settings({ teamLock: { locked: false, at: "2027-02-03T07:45:00Z" }, countryLock: LOCKED });
    expectInOrder(out, ["<span>United Kingdom</span>", 'aria-label="Locked"', "Favourite team</span>", "Wed 3 Feb 7:45am", 'class="team-tiles"']);
    expect(out.match(/class="settings__held-one"/g)).toHaveLength(1);
    expect(out).not.toContain('aria-label="Country"');
  });

  test("two open at different times each say their own, in the zone picked", () => {
    const out = settings({ draft: { ...SAVED, timeZone: "Asia/Seoul" }, teamLock: { locked: false, at: "2027-02-03T07:45:00Z" }, countryLock: OPEN });
    expectInOrder(out, ["Favourite team</span>", "Wed 3 Feb 4:45pm", "Country</span>", "Wed 20 Jan 4:45pm"]);
  });

  test("the points are none before the team's first week, and 1 is a pt", () => {
    expect(settings({ points: null })).not.toContain("settings__points");
    expect(words({ points: 0 })).toContain("0 pts");
    expect(words({ points: 1 })).toContain("1 pt");
    expect(words({ points: 1 })).not.toContain("1 pts");
  });

  test("Public profile opens the manager's own page, and is not there until the server names them", () => {
    expect(settings({ managerId: "minji" })).toMatch(/<a[^>]*href="\/manager\/minji"[^>]*>Public profile/);
    expect(words()).not.toContain("Public profile");
  });

  test("the top bar shows the saved name while another is typed, and the name carries the rule: no page of the eight is on", () => {
    const out = settings();
    expect(out).toMatch(/class="[^"]*top-bar__me--on[^"]*"[^>]*><span class="top-bar__name">Baron Steal FC<\/span> <span aria-hidden="true">▾</);
    expect(out).not.toContain("top-bar__item--on");
    expect(words()).not.toContain("Baron Steal Club");
  });

  test("the page shows no hangul, banner field or sponsor", () => {
    expect(words()).not.toMatch(HANGUL);
    expect(words()).not.toMatch(/banner|presented by/i);
  });

  test("the frame ends at the foot, which stands clear of the save bar only while it shows", () => {
    expect(settings()).toContain("page-frame--flush");
    expect(settings()).toContain('<footer class="page-frame__foot settings__foot">');
    expect(settings({ draft: SAVED })).toContain('<footer class="page-frame__foot">');
  });

  test("the foot is the frame's: Help, Privacy and Terms as links, then the privacy email as plain words", () => {
    expectInOrder(settings(), ['href="/help"', "Help", 'href="/privacy"', "Privacy", 'href="/terms"', "Terms", '<span class="page-frame__foot-link">privacy email</span>']);
    expect(settings()).not.toContain("›");
  });

  test("the time zone: the browser's first, then every zone it knows, and the deadline in it alone", () => {
    const out = settings();
    // Every zone the browser knows follows the browser's, a select finding one as its name is typed (spec/12).
    expectInOrder(out, ['aria-label="Time zone"', "Browser · Europe/London", '<option value="Europe/Berlin">', '<option value="Europe/Madrid">', '<option value="Europe/Warsaw">', "Deadline", "Wed 20 Jan 7:45am"]);
    expect(out).not.toContain("KST");
    expect(settings({ draft: { ...SAVED, timeZone: "Asia/Seoul" } })).toContain("Wed 20 Jan 4:45pm");
    expect(words({ deadlineAt: null })).not.toContain("Deadline");
  });

  test("the account: its provider's logo said by name, its email, Sign out, then Download my data and Delete account", () => {
    const out = settings();
    expectInOrder(out, ['role="img" aria-label="Google"', "Sign out", "Your data", "Download my data", "Delete account"]);
    expect(words()).toContain("barons.steal.fc@gmail.com");
  });

  // spec/12, Settings (Craig, 9 Dec 2026): Sign out with changes unsaved asks first (AC-812).
  test("Sign out with changes unsaved opens Leave without saving?, with Stay and Leave", () => {
    expectInOrder(words({ signingOut: true }), ["Sign out", ...SAVE_BAR, LEAVE_WORDS.title, LEAVE_WORDS.stay, LEAVE_WORDS.leave]);
    expect(words()).not.toContain(LEAVE_WORDS.title);
  });

  test("the guard lets go while Sign out runs, and asks again once it fails", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    let fail = noop;
    const onSignOut = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("offline"))));
    settings({ signingOut: true, onSignOut });
    leaving.onLeave();
    expect(leaving.letGo.current).toBe(true);
    fail();
    await vi.waitFor(() => expect(leaving.letGo.current).toBe(false));
    expect(logged).toHaveBeenCalledWith("Sign out failed:", new Error("offline"));
    logged.mockRestore();
  });

  test("Sign out with nothing unsaved asked nobody, so the guard stays while it runs: an edit made meanwhile still asks (spec/12)", () => {
    let asked = 0;
    settings({ draft: SAVED, onSignOut: () => new Promise<void>(() => asked++) });
    leaving.onSignOut();
    expect(asked).toBe(1);
    expect(leaving.letGo.current).toBe(false);
  });

  test("it opens with nothing unsaved and no save bar", () => {
    expect(text(<Settings browserZone={BROWSER_ZONE} />)).not.toContain("change:");
  });

  test("a cleared team name keeps Save grey, as sign-up does, and the top bar keeps the saved name", () => {
    const saveKey = /<button type="button" class="main-action__key[^"]*"( disabled="")?>Save</;
    expect(settings().match(saveKey)?.[1]).toBeUndefined();
    for (const teamName of ["", "   "]) {
      const out = settings({ draft: { ...DRAFT, teamName } });
      expect(out.match(saveKey)?.[1]).toBe(' disabled=""');
      expect(out).toContain('<span class="top-bar__name">Baron Steal FC</span>');
    }
  });

  test("the save bar names every change on the page", () => {
    expect(settings({ draft: { ...DRAFT, timeZone: "Asia/Seoul" } })).toContain("<span>2 changes:</span> <span>team name, time zone</span>");
  });
});

test("the Delete sheet lists what goes, then Back and Delete account", () => {
  const out = text(<DeleteSheet team={SAVED.teamName} region="LCK" rows={DELETE_ROWS} onBack={noop} onDelete={noop} onDownload={noop} />);
  expectInOrder(out, [
    "Delete account?",
    "Baron Steal FC is deleted at once. You can't undo this.",
    "Team and squad",
    "Points and historyWeeks 1–3 · 187 pts",
    "Ranks in 5 leaguesOverall, United Kingdom, T1, 2 private",
    "Following and followers12 following · 9 followers",
    "Pub LeagueHaru's Tower Divers becomes admin",
    "Backups are deleted within 30 days. Download my data first to keep a copy.",
    "Back",
    "Delete account",
  ]);
});

describe("the rules", () => {
  const savable = (draft: SettingsValues) => canSave(changedFields(SAVED, draft), draft);

  test("the save bar names every change, in the page's order", () => {
    const draft = { ...SAVED, weeklyRecap: true, timeZone: "Asia/Seoul", teamName: "Gank Squad" };
    const changed = changedFields(SAVED, draft);
    expect([changeCount(changed), changeNames(changed)]).toEqual(["3 changes:", "team name, time zone, weekly recap"]);
    expect(changedFields(SAVED, SAVED)).toEqual([]);
  });

  test("Save needs a change and a typed team name; spaces alone are no name (spec/09)", () => {
    expect(savable(SAVED)).toBe(false);
    expect(savable({ ...SAVED, teamName: "Faker's Chair" })).toBe(true);
    expect(savable({ ...SAVED, teamName: "" })).toBe(false);
    expect(savable({ ...SAVED, teamName: "  " })).toBe(false);
    expect(savable({ ...SAVED, teamName: "", timeZone: "Asia/Seoul" })).toBe(false);
  });

  // spec/12-pages.md:358; spec/09-onboarding.md:34. AC-803, AC-804, AC-809.
  test("names count hangul one each, typed as letters or not; invisible names are no name; the cap is the season's data", () => {
    expect(counter("바론 스틸 FC", 20)).toBe("8/20");
    expect(counter("바론 스틸 FC".normalize("NFD"), 20)).toBe("8/20");
    expect(savable({ ...SAVED, teamName: "​​" })).toBe(false);
    expect(settings()).toContain(`>${DRAFT.teamName.length}/${NAME_MAX}<`);
    expect(settings({ nameMax: 25 })).toContain(`>${DRAFT.teamName.length}/25<`);
  });

  test("the deadline shows in the chosen zone, and only there", () => {
    expect(timeIn(DEADLINE_AT, "Europe/London")).toEqual({ local: "Wed 20 Jan 7:45am" });
    expect(timeIn(DEADLINE_AT, "America/New_York")).toEqual({ local: "Wed 20 Jan 2:45am" });
    expect(timeIn(DEADLINE_AT, "Asia/Seoul")).toEqual({ local: "Wed 20 Jan 4:45pm" });
  });
});
