#!/usr/bin/env node
// Refuses a release to the live site on a match day of any region it opens (FLOL_REGIONS, FLOL_YEAR). Each region's
// series come from its schedule file, where it has one, and its lolesports.com page, which has the moved ones. A page
// that can't be read refuses too: a match day is never guessed. .github/workflows/release.yml runs it.
//   FLOL_REGIONS=lec node scripts/release-check.mjs
import { existsSync, readFileSync } from "node:fs";
import { load } from "./deployment.mjs";
import { seriesHoldingRelease } from "./matchDay.mjs";

const PAGE_TIMEOUT_MS = 30_000;

const { siteFrom } = await load("/shared/region.ts");
const { readSchedulePage } = await load("/convex/feeds/schedulePage.ts");
const { LEAGUE_PAGE } = await load("/convex/outbound/schedulePage.ts");
const { fetchOk } = await load("/convex/outbound/fetchOk.ts");

const dataFile = (path) => new URL(`../data/${path}`, import.meta.url);
const json = (url) => JSON.parse(readFileSync(url, "utf8"));

/** The series in a region's schedule file; none where it has no file. */
function filedSeries(region, year) {
  const file = dataFile(`${region}/schedule-${year}.json`);
  return existsSync(file) ? json(file).series.map(({ teams, start }) => ({ teams, startsAt: Date.parse(start) })) : [];
}

const { regions, years } = siteFrom(process.env.FLOL_REGIONS, process.env.FLOL_YEAR);
for (const region of regions) {
  const year = years[region];
  const { competition, settings } = json(dataFile(`${region}/season-${year}.json`));
  const { leagueSlug } = settings.live;
  const page = await fetchOk(LEAGUE_PAGE + encodeURIComponent(leagueSlug), `${competition.name}'s schedule page`, PAGE_TIMEOUT_MS);
  const listed = readSchedulePage(await page.text(), leagueSlug);
  const filed = filedSeries(region, year);
  const [holding] = seriesHoldingRelease([...listed, ...filed], Date.now(), competition.timeZone);
  if (holding) {
    const teams = holding.teams.map((team) => team ?? "TBD").join(" v ");
    throw new Error(`${competition.name} match day: ${teams}, ${new Date(holding.startsAt).toISOString()}. Release on a day with no series.`);
  }
  console.log(`${competition.name}: no series today (${listed.length} on its page, ${filed.length} in its schedule file).`);
}
