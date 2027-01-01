// @vitest-environment node
// The long pages head their sections with bands (plate.md, Parts; #969): each page's, in the order they are read.
import { expect, test } from "vitest";
import { htmlAt } from "../testing/render";

/** The words on a page's bands, without the count, week or link that stands beside them. */
const bandsOf = (page: string) => [...page.matchAll(/<h2[^>]*class="[^"]*\bband\b[^"]*"[^>]*>(.*?)<\/h2>/g)].map((m) => (m[1] ?? "").replace(/<small.*|<span class="panel__(?:sub|go).*/, "").replace(/<[^>]+>/g, "").trim());

test.each([
  ["/?state=idle", ["Week 4 lineup", "All managers", "Next deadlines", "Week 4 series", "Leagues", "Following"]],
  ["/following", ["Requests", "Cheers and jeers", "Week 3", "Week 2"]],
  ["/manager/minji", ["Week 3 lineup", "Cheers and jeers", "Leagues"]],
  ["/live", ["Playing now", "Rest of your week"]],
  // No news source is picked, so the hub has no News band (Craig, 28 Dec 2026).
  ["/schedule", []],
  ["/compare/faker?state=pick", ["Mids"]],
  ["/price-changes", ["Your players", "Other rises", "Other falls"]],
  ["/help", ["Flol in 60 seconds", "Help menu"]],
  ["/player/faker?from=pickTeam", ["LCK Cup 2027", "Past seasons", "Season"]],
  ["/coach/kkoma?from=pickTeam", ["LCK Cup 2027", "Past seasons", "Season"]],
])("%s heads its sections with bands", async (path, bands) => {
  expect(bandsOf(await htmlAt(path))).toEqual(bands);
});
