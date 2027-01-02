// @vitest-environment happy-dom
// Settings left open while the server's settings change under it, as from another device or an admin's rename: the page
// takes the new values for every setting not edited here, and Save sends back only the edits (#1293; spec/12, the save
// bar and the latest save winning on every open page).
import { RouterContextProvider } from "@tanstack/react-router";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { SaveOutcome } from "../../parts";
import { routerAt } from "../../testing/render";
import { DEADLINE_AT, SAVED } from "./fixtures";
import { Settings } from "./SettingsForm";
import { changedFields, rebased, type SettingsValues } from "./settings";
import { WORDS } from "./words";

beforeEach(() => vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true));
afterEach(() => vi.unstubAllGlobals());

/** Sam's saved settings before Week 1, and what his phone saves while his laptop's page is open. */
const LAPTOP: SettingsValues = { ...SAVED, teamName: "Baron Steal FC", favouriteTeam: "T1" };
const PHONE: SettingsValues = { ...LAPTOP, teamName: "Nexus Nine", favouriteTeam: "GEN" };
const ZONE = "Asia/Seoul";

/** Settings open on `saved` with the time zone edited, and a way to give it the server's next settings. */
async function openWithZoneEdited(saved: SettingsValues, locked = false) {
  const sent: SettingsValues[] = [];
  let outcome: SaveOutcome = { saved: true };
  const onSave = async (values: SettingsValues): Promise<SaveOutcome> => {
    sent.push(values);
    return outcome;
  };
  const container = document.createElement("div");
  const root = createRoot(container);
  const router = routerAt("/settings");
  const draw = (now: SettingsValues, draft?: SettingsValues, nowLocked = locked) =>
    act(async () =>
      root.render(
        <RouterContextProvider router={router}>
          <Settings saved={now} {...(draft && { draft })} teamLock={{ locked: nowLocked, at: DEADLINE_AT }} onSave={onSave} />
        </RouterContextProvider>,
      ),
    );
  await draw(saved, { ...saved, timeZone: ZONE });
  const save = () => act(async () => [...container.querySelectorAll("button")].find((key) => key.textContent === WORDS.save)?.click());
  return { container, sent, save, answer: (next: SaveOutcome) => void (outcome = next), serverSays: (now: SettingsValues, nowLocked?: boolean) => draw(now, undefined, nowLocked) };
}

const nameShown = (container: HTMLElement) => container.querySelector<HTMLInputElement>("input[type=text], input:not([type])")?.value;

describe("a Settings page left open while the settings change elsewhere (#1293)", () => {
  test("it shows the new name and favourite team, keeps the zone edit, and Save keeps the new ones", async () => {
    const page = await openWithZoneEdited(LAPTOP);
    await page.serverSays(PHONE);
    expect(nameShown(page.container)).toBe("Nexus Nine");
    await page.save();
    expect(page.sent).toEqual([{ ...PHONE, timeZone: ZONE }]);
  });

  test("a zone save after the favourite team locks sends the stored team, so it goes through", async () => {
    const page = await openWithZoneEdited(LAPTOP);
    await page.serverSays(PHONE, true);
    await page.save();
    expect(page.sent.map((values) => values.favouriteTeam)).toEqual(["GEN"]);
  });

  test("an admin's reset name stays reset when the manager next saves", async () => {
    const page = await openWithZoneEdited(LAPTOP);
    await page.serverSays({ ...LAPTOP, teamName: "Team 48213" });
    await page.save();
    expect(page.sent[0]?.teamName).toBe("Team 48213");
  });
});

describe("what a Save leaves on the page", () => {
  test("a refused one says why over the save bar and keeps what was typed; once it saves, the bar goes", async () => {
    const page = await openWithZoneEdited(LAPTOP);
    page.answer({ refused: "Not saved. Your country is locked." });
    await page.save();
    expect(page.container.textContent).toContain("Not saved. Your country is locked.");
    expect(page.container.textContent).toContain("1 change: time zone");
    page.answer({ saved: true });
    await page.save();
    expect(page.sent).toHaveLength(2);
    expect(page.container.textContent).not.toContain("Not saved");
    expect(page.container.textContent).not.toContain("1 change:");
  });
});

describe("the draft once the saved settings change", () => {
  test("each setting not edited takes the new value; each edited keeps its edit, so the bar still names it alone", () => {
    const draft = { ...LAPTOP, timeZone: ZONE };
    const next = rebased(LAPTOP, PHONE, draft);
    expect(next).toEqual({ ...PHONE, timeZone: ZONE });
    expect(changedFields(PHONE, next)).toEqual(["timeZone"]);
  });

  test("an edit the other device also made is no longer a change", () => {
    expect(changedFields(PHONE, rebased(LAPTOP, PHONE, { ...LAPTOP, teamName: "Nexus Nine" }))).toEqual([]);
  });
});
