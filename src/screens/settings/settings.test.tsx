// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { timeIn, VIEW_KEYS } from "../../parts";
import { LEAVE_WORDS } from "../../parts/words";
import { expectDeadlinePart, expectInOrder, html, noop, text } from "../../testing/render";
import { blockedStorage, keptStorage, stubStorage } from "../../testing/storage";
import { DeleteSheet } from "./DeleteSheet";
import { BROWSER_ZONE, DEADLINE_AT, DELETE_ROWS, DRAFT, NAME_MAX, REMINDER_HOURS, SAVED } from "./fixtures";
import { Settings } from "./index";
import { canSave, changedFields, counter, dirtyTabs, keepTheme, keptTheme, THEMES, type SettingsTab, type SettingsValues } from "./settings";
import { changeCount, changeNames, hoursBefore } from "./words";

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

const settingsOn = (tab: SettingsTab, props: Partial<Parameters<typeof Settings>[0]> = {}) =>
  html(<Settings firstTab={tab} {...PICTURE} {...props} />);

/** The save bar, pinned to the window's foot: the changes, Save, then Reset (What binds 10). */
const SAVE_BAR = ["1 change: team name", "Save", "Reset"];
const FOOT = ["Help", "Privacy", "Terms", "privacy email"];
/** A tab's word with the dot of an unsaved change after it. */
const DOTTED = (tab: string) => `>${tab}<span class="settings__dot" role="img" aria-label="unsaved change"></span><`;
const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/;

describe("Settings, each tab as its picture draws it", () => {
  test("Team opens as its picture: the head, the tabs with Team's dot, three ruled fields in order, the save bar, the foot", () => {
    const out = settingsOn("Team");
    expect(out).toContain('data-screen="settings"');
    expectInOrder(out, [
      '<span class="top-bar__name">Baron Steal FC</span> <span aria-hidden="true">▾</span>',
      '<h1 class="settings__title">Settings</h1>',
      'aria-selected="true"',
      DOTTED("Team"),
      ">Display<",
      ">Emails<",
      ">Account<",
      "Team name",
      'value="Baron Steal Club"',
      'role="img" aria-label="16 of 20 characters">16/20<',
      "Favourite team",
      "Locked since your first week",
      'alt="T1 crest"',
      "<span>T1</span>",
      "Country",
      "Locked since your first week",
      'aria-label="United Kingdom"',
      "<span>United Kingdom</span>",
      "<span>1 change:</span> <span>team name</span>",
      ">Save<",
      ">Reset<",
      ...FOOT,
    ]);
  });

  test("a locked favourite team and country are each one value, never a list, a tile or a greyed control", () => {
    const out = settingsOn("Team");
    expect(out).not.toContain("<select");
    expect(out).not.toContain("key-off");
    expect(out.match(/class="settings__lock"/g)).toHaveLength(2);
    expect(out.match(/class="settings__value"/g)).toHaveLength(2);
  });

  test("the top bar shows the saved name while another is typed, and the name carries the rule: no page of the eight is on", () => {
    const out = settingsOn("Team");
    expect(out).toMatch(/class="[^"]*top-bar__me--on[^"]*"[^>]*><span class="top-bar__name">Baron Steal FC<\/span> <span aria-hidden="true">▾</);
    expect(out).not.toContain("top-bar__item--on");
    expect(text(<Settings firstTab="Team" {...PICTURE} />)).not.toContain("Baron Steal Club");
  });

  test("no tab shows hangul, a banner field or a sponsor", () => {
    for (const tab of ["Team", "Display", "Emails", "Account"] as const) {
      const out = text(<Settings firstTab={tab} {...PICTURE} />);
      expect(out).not.toMatch(HANGUL);
      expect(out).not.toMatch(/banner|presented by/i);
    }
  });

  test("the tabs are the shared display tabs, and the frame ends at the foot, which stands clear of the save bar only while it shows", () => {
    const changed = settingsOn("Team");
    expect(changed).toContain('class="tabs tabs--display"');
    expect(changed).toContain("page-frame--flush");
    expect(changed).toContain('<footer class="page-frame__foot settings__foot">');
    expect(settingsOn("Team", { draft: SAVED })).toContain('<footer class="page-frame__foot">');
  });

  test("the foot is the frame's: Help, Privacy and Terms as links, then the privacy email as plain words", () => {
    expectInOrder(settingsOn("Team"), ['href="/help"', "Help", 'href="/privacy"', "Privacy", 'href="/terms"', "Terms", '<span class="page-frame__foot-link">privacy email</span>']);
    expect(settingsOn("Team")).not.toContain("›");
  });

  test("Display: the browser's zone, the deadline in it alone, and the theme", () => {
    const out = settingsOn("Display");
    expectInOrder(out, [DOTTED("Team"), 'aria-selected="true"', ">Display<", "Time zone", "Browser · Europe/London", "Deadline", "Wed 7:45am", "Theme"]);
    expect(out).not.toContain("KST");
    expectInOrder(text(<Settings firstTab="Display" {...PICTURE} />), ["DeviceDark", ...SAVE_BAR, ...FOOT]);
    expect(out).toMatch(/aria-pressed="true">Device</);
    // Every zone the browser knows follows the browser's, a select finding one as its name is typed (spec/12).
    expectInOrder(out, ["Browser · Europe/London", '<option value="Europe/Berlin">', '<option value="Europe/Madrid">', '<option value="Europe/Warsaw">']);
  });

  test("Theme offers Device and Dark; Light waits for its palette (Craig, 1 Dec 2026, on #585; SM-060)", () => {
    expect(THEMES).toEqual(["Device", "Dark"]);
    expect(settingsOn("Display")).not.toContain(">Light<");
  });

  test("the theme is kept in this browser and opens as kept; Device on a first visit (spec/12-pages.md:371-372; UI-053)", () => {
    const storage = keptStorage();
    stubStorage(storage);
    expect(keptTheme()).toBe("Device");
    keepTheme("Dark");
    expect(storage.getItem(VIEW_KEYS.theme)).toBe("Dark");
    expect(keptTheme()).toBe("Dark");
    expect(html(<Settings firstTab="Display" />)).toMatch(/aria-pressed="true">Dark</);
  });

  test("a kept value no longer offered, or blocked storage, opens on Device", () => {
    stubStorage(keptStorage({ [VIEW_KEYS.theme]: "Light" }));
    expect(keptTheme()).toBe("Device");
    stubStorage(blockedStorage);
    expect(keptTheme()).toBe("Device");
    expect(() => keepTheme("Dark")).not.toThrow();
  });

  test("Display's deadline is the Deadline part, as on Pick Team", () => {
    expectDeadlinePart(settingsOn("Display"), "Wed 7:45am");
  });

  test("Emails: both off by default (spec/12), the reminder's lead time, and the address they go to", () => {
    const out = text(<Settings firstTab="Emails" {...PICTURE} />);
    expectInOrder(out, ["Deadline reminder", hoursBefore(REMINDER_HOURS), "OnOff", "Weekly recap", "Once the week is final", "OnOff", "Sent to barons.steal.fc@gmail.com", ...SAVE_BAR, ...FOOT]);
    expect([SAVED.deadlineReminder, SAVED.weeklyRecap]).toEqual([false, false]);
    const markup = settingsOn("Emails");
    expectInOrder(markup, ['aria-pressed="true">Off<', 'aria-pressed="true">Off<']);
    expect(markup).not.toContain('aria-pressed="true">On<');
  });

  test("Emails: the reminder's lead time comes from data, not the page", () => {
    expect(hoursBefore(24)).toBe("24 hours before");
    expect(hoursBefore(1)).toBe("1 hour before");
    expect(text(<Settings firstTab="Emails" browserZone={BROWSER_ZONE} reminderHours={12} />)).toContain("12 hours before");
  });

  test("Account: email and Sign out, what is public, Download my data, Delete account, then the save bar for another tab's change (spec/12: across all tabs)", () => {
    const out = text(<Settings firstTab="Account" {...PICTURE} />);
    expectInOrder(out, [
      "Email",
      "G",
      "barons.steal.fc@gmail.com",
      "from Google",
      "Sign out",
      "Public",
      "Team name, favourite team, country, points",
      "Your data",
      "Download my data",
      "Delete account",
      ...SAVE_BAR,
      ...FOOT,
    ]);
    // An unsaved team name shows on Account too (case AC-158).
    expect(text(<Settings firstTab="Account" draft={{ ...SAVED, teamName: "Gank Squad" }} browserZone={BROWSER_ZONE} />)).toContain("1 change: team name");
  });

  // spec/12, Settings (Craig, 9 Dec 2026): Sign out with changes unsaved asks first (AC-812).
  test("Sign out with changes unsaved opens Leave without saving?, with Stay and Leave", () => {
    const out = text(<Settings firstTab="Account" {...PICTURE} signingOut />);
    expectInOrder(out, ["Sign out", ...SAVE_BAR, LEAVE_WORDS.title, LEAVE_WORDS.stay, LEAVE_WORDS.leave]);
    expect(text(<Settings firstTab="Account" {...PICTURE} />)).not.toContain(LEAVE_WORDS.title);
  });

  test("the guard lets go while Sign out runs, and asks again once it fails", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    let fail = noop;
    const onSignOut = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("offline"))));
    settingsOn("Account", { signingOut: true, onSignOut });
    leaving.onLeave();
    expect(leaving.letGo.current).toBe(true);
    fail();
    await vi.waitFor(() => expect(leaving.letGo.current).toBe(false));
    expect(logged).toHaveBeenCalledWith("Sign out failed:", new Error("offline"));
    logged.mockRestore();
  });

  test("Sign out with nothing unsaved asked nobody, so the guard stays while it runs: an edit made meanwhile still asks (spec/12)", () => {
    let asked = 0;
    settingsOn("Account", { draft: SAVED, onSignOut: () => new Promise<void>(() => asked++) });
    leaving.onSignOut();
    expect(asked).toBe(1);
    expect(leaving.letGo.current).toBe(false);
  });

  test("Account with nothing unsaved has no save bar", () => {
    expect(text(<Settings firstTab="Account" browserZone={BROWSER_ZONE} />)).not.toContain("change:");
  });

  test("it opens with nothing unsaved: no save bar and no tab carries a dot", () => {
    const out = text(<Settings browserZone={BROWSER_ZONE} />);
    expect(out).not.toContain("change:");
    expect(html(<Settings browserZone={BROWSER_ZONE} />)).not.toContain("settings__dot");
  });

  test("a cleared team name keeps Save grey, as sign-up does, and the top bar keeps the saved name", () => {
    const saveKey = /<button type="button" class="main-action__key[^"]*"( disabled="")?>Save</;
    expect(settingsOn("Team").match(saveKey)?.[1]).toBeUndefined();
    for (const teamName of ["", "   "]) {
      const out = settingsOn("Team", { draft: { ...DRAFT, teamName } });
      expect(out.match(saveKey)?.[1]).toBe(' disabled=""');
      expect(out).toContain('<span class="top-bar__name">Baron Steal FC</span>');
    }
  });

  test("before the first deadline, favourite team and country are dropdowns with no lock line", () => {
    const out = settingsOn("Team", { locked: false });
    expectInOrder(out, ['class="select" aria-label="Favourite team"', ">Gen.G<", 'class="select" aria-label="Country"', ">South Korea<"]);
    expect(out).not.toContain("Locked since");
  });

  test("a change on another tab dots that tab too, and the save bar names both", () => {
    const out = settingsOn("Team", { draft: { ...DRAFT, theme: "Dark" } });
    expectInOrder(out, [DOTTED("Team"), DOTTED("Display"), ">Emails<", "<span>2 changes:</span> <span>team name, theme</span>"]);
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

  test("the save bar names every change, and their tabs captain the dot", () => {
    const draft = { ...SAVED, teamName: "Gank Squad", theme: "Dark" as const, weeklyRecap: true };
    const changed = changedFields(SAVED, draft);
    expect([changeCount(changed), changeNames(changed)]).toEqual(["3 changes:", "team name, theme, weekly recap"]);
    expect([...dirtyTabs(changed)]).toEqual(["Team", "Display", "Emails"]);
    expect(changedFields(SAVED, SAVED)).toEqual([]);
  });

  test("Save needs a change and a typed team name; spaces alone are no name (spec/09)", () => {
    expect(savable(SAVED)).toBe(false);
    expect(savable({ ...SAVED, teamName: "Faker's Chair" })).toBe(true);
    expect(savable({ ...SAVED, teamName: "" })).toBe(false);
    expect(savable({ ...SAVED, teamName: "  " })).toBe(false);
    expect(savable({ ...SAVED, teamName: "", theme: "Dark" })).toBe(false);
  });

  // spec/12-pages.md:358; spec/09-onboarding.md:34. AC-803, AC-804, AC-809.
  test("names count hangul one each, typed as letters or not; invisible names are no name; the cap is the season's data", () => {
    expect(counter("바론 스틸 FC", 20)).toBe("8/20");
    expect(counter("바론 스틸 FC".normalize("NFD"), 20)).toBe("8/20");
    expect(savable({ ...SAVED, teamName: "​​" })).toBe(false);
    expect(settingsOn("Team")).toContain(`>${DRAFT.teamName.length}/${NAME_MAX}<`);
    expect(settingsOn("Team", { nameMax: 25 })).toContain(`>${DRAFT.teamName.length}/25<`);
  });

  test("the deadline shows in the chosen zone, and only there", () => {
    expect(timeIn(DEADLINE_AT, "Europe/London")).toEqual({ local: "Wed 7:45am" });
    expect(timeIn(DEADLINE_AT, "America/New_York")).toEqual({ local: "Wed 2:45am" });
    expect(timeIn(DEADLINE_AT, "Asia/Seoul")).toEqual({ local: "Wed 4:45pm" });
  });
});
