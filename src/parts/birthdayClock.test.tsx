// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { plain } from "../testing/render";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("on the 2026 sim the cakes and the banner go by the sim's moment, not today's (spec/13-korean-touches.md:50-51; #1064)", async () => {
  vi.resetModules();
  vi.stubGlobal("__FLOL_YEAR__", "2026");
  const { BirthdayBanner, BirthdayClock, Cake } = await import(".");
  const { birthdayBanner } = await import("./words");
  /** Who of Faker (7 May) and Delight (12 September) has a cake and a banner with the sim's clock at `moment`, in Seoul. */
  const caked = (moment: string) =>
    ["Faker", "Delight"].filter((name) => {
      const out = plain(renderToStaticMarkup(
        <BirthdayClock.Provider value={() => Date.parse(`${moment}+09:00`)}>
          <Cake name={name} />
          <BirthdayBanner name={name} />
        </BirthdayClock.Provider>,
      ));
      return out.includes("🎂") && out.includes(birthdayBanner(name));
    });
  expect(caked("2026-05-07T12:00:00")).toEqual(["Faker"]);
  // The final's evening, past the season's last deadline (13:45 that day), whose week is his.
  expect(caked("2026-09-12T18:00:00")).toEqual(["Delight"]);
});
