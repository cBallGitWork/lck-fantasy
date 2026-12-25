#!/usr/bin/env node
// Loads one region's real season (data/<region>/season-<year>.json) onto a named Convex deployment: the
// season, its teams and, while its sign-up is closed, its test managers, the steps convex/admin/simLoad.ts
// lists (#893). It says what it loads and where first; `--check` stops there and needs no key. Run again, it
// changes nothing. docs/PIPELINE.md says how to run it.
//   npm run season:load -- lec 2027 <deployment name> [--check]
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { deployKeyOf, load, runSteps } from "./deployment.mjs";

const USAGE = "npm run season:load -- <region> <year> <deployment name> [--check]";
const { positionals: [region, year, deployment], values: { check } } = parseArgs({ allowPositionals: true, options: { check: { type: "boolean" } } });
if (!region || !year || !deployment) throw new Error(`Usage: ${USAGE}`);
const key = check ? undefined : deployKeyOf(deployment, USAGE);

const { seasonLoadSteps } = await load("/convex/admin/simLoad.ts");
const { about, steps } = seasonLoadSteps(JSON.parse(readFileSync(new URL(`../data/${region}/season-${year}.json`, import.meta.url), "utf8")));
console.log([`${check ? "Would load" : "Loading"} onto ${deployment}:`, ...about.map((line) => `- ${line}`)].join("\n"));
if (!check) {
  await runSteps(deployment, key, steps);
  console.log(`${deployment} holds it. The test managers keep signing up for a minute or two.`);
}
