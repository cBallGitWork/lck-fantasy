// @vitest-environment node
import { describe, expect, test } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { BROWSER_ZONE, DRAFT, REMINDER_HOURS, SAVED } from "./fixtures";
import { Settings } from "./index";
import { MANAGER_EMAILS_SENT } from "./settings";
import { sentOf } from "./server";
import { hoursBefore, WORDS } from "./words";

const PICTURE = { firstTab: "Emails", draft: DRAFT, browserZone: BROWSER_ZONE } as const;
/** The save bar for the picture's typed team name, then the foot. */
const SAVE_BAR_AND_FOOT = ["1 change: team name", "Save", "Reset", "Help", "Privacy", "Terms", "privacy email"];

describe("Settings' Emails tab (spec/12, Settings)", () => {
  test("while Flol sends managers no email, the tab offers neither, only a line saying so (#761)", () => {
    expect(MANAGER_EMAILS_SENT).toBe(false);
    const out = text(<Settings {...PICTURE} />);
    expectInOrder(out, [WORDS.noEmailsYet, ...SAVE_BAR_AND_FOOT]);
    for (const gone of ["OnOff", hoursBefore(REMINDER_HOURS), WORDS.recapWhen, "Sent to"]) expect(out).not.toContain(gone);
  });

  test("with neither offered, a save still sends the stored choices, so none is lost (#761)", () => {
    const stored = { ...SAVED, deadlineReminder: true };
    expect(sentOf({ ...stored, teamName: "Baron Steal Club" })).toMatchObject({ deadlineReminder: true, weeklyRecap: false });
  });

  test("once sent: both off by default, the reminder's lead time, and the address they go to", () => {
    const out = text(<Settings {...PICTURE} emailsSent />);
    expectInOrder(out, ["Deadline reminder", hoursBefore(REMINDER_HOURS), "OnOff", "Weekly recap", WORDS.recapWhen, "OnOff", "Sent to barons.steal.fc@gmail.com", ...SAVE_BAR_AND_FOOT]);
    expect(out).not.toContain(WORDS.noEmailsYet);
    expect([SAVED.deadlineReminder, SAVED.weeklyRecap]).toEqual([false, false]);
    const markup = html(<Settings {...PICTURE} emailsSent />);
    expectInOrder(markup, ['aria-pressed="true">Off<', 'aria-pressed="true">Off<']);
    expect(markup).not.toContain('aria-pressed="true">On<');
  });

  test("the reminder's lead time comes from data, not the page", () => {
    expect(hoursBefore(24)).toBe("24 hours before");
    expect(hoursBefore(1)).toBe("1 hour before");
    expect(text(<Settings {...PICTURE} emailsSent reminderHours={12} />)).toContain("12 hours before");
  });
});
