#!/usr/bin/env node
// Loads the 2026 sim's snapshot (data/lck/2026: Oracle's Elixir's rows and Leaguepedia's pages) into
// a named Convex deployment, the steps convex/admin/simLoad.ts lists, as admin/sim.test.ts runs them
// (#624). The deployment needs FLOL_SIM=true; load it fresh after a wipe (spec/15, Where). Its deploy
// key must name it, so a typo never loads the sim into another deployment, such as the live game.
//   CONVEX_DEPLOY_KEY='prod:perfect-otter-50|...' npm run sim:load -- perfect-otter-50
import { ConvexHttpClient } from "convex/browser";
import { runnerImport } from "vite";

const KEY_SETTING = "CONVEX_DEPLOY_KEY";

const [deployment] = process.argv.slice(2);
if (!deployment) throw new Error("Usage: npm run sim:load -- <deployment name>, with CONVEX_DEPLOY_KEY set.");
const key = process.env[KEY_SETTING];
if (!key) throw new Error(`${KEY_SETTING} is empty: set it to ${deployment}'s deploy key.`);
// A deploy key reads `<type>:<deployment name>|<secret>`.
const keyDeployment = key.split("|", 1)[0].split(":")[1];
if (keyDeployment !== deployment) throw new Error(`${KEY_SETTING} is ${keyDeployment}'s key, not ${deployment}'s.`);

// Through Vite, as the tests read them: the modules are TypeScript, and the rows a `?raw` import.
const load = async (path) => (await runnerImport(path, { configFile: false, logLevel: "error" })).module;
const { simLoadSteps } = await load("/convex/admin/simLoad.ts");
const { OE_2026_ROWS } = await load("/tests/support/oe2026.ts");
const { leaguepedia2026Pages } = await load("/tests/support/leaguepedia2026.ts");

const steps = simLoadSteps(OE_2026_ROWS, leaguepedia2026Pages());
const client = new ConvexHttpClient(`https://${deployment}.convex.cloud`);
client.setAdminAuth(key);
for (const [i, step] of steps.entries()) {
  try {
    await client.mutation(step.fn, step.args);
  } catch (error) {
    throw new Error(`Step ${i + 1} of ${steps.length}, ${step.label}: ${error.message || `no answer from ${client.url}`}`, { cause: error });
  }
  console.log(`${i + 1} of ${steps.length}: ${step.label}`);
}
console.log(`${deployment} holds the 2026 sim.`);
