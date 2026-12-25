#!/usr/bin/env node
// Loads the 2026 sim's snapshot (data/lck/2026: Oracle's Elixir's rows and Leaguepedia's pages) into
// a named Convex deployment, the steps convex/admin/simLoad.ts lists, as admin/sim.test.ts runs them
// (#624). The deployment needs FLOL_SIM=true; load it fresh after a wipe (spec/15, Where). Its deploy
// key must name it, so a typo never loads the sim into another deployment, such as the live game.
//   CONVEX_DEPLOY_KEY='prod:perfect-otter-50|...' npm run sim:load -- perfect-otter-50
import { deployKeyOf, load, runSteps } from "./deployment.mjs";

const [deployment] = process.argv.slice(2);
const key = deployKeyOf(deployment, "npm run sim:load -- <deployment name>");

const { simLoadSteps } = await load("/convex/admin/simLoad.ts");
const { OE_2026_ROWS } = await load("/tests/support/oe2026.ts");
const { leaguepedia2026Pages } = await load("/tests/support/leaguepedia2026.ts");

await runSteps(deployment, key, simLoadSteps(OE_2026_ROWS, leaguepedia2026Pages()));
console.log(`${deployment} holds the 2026 sim.`);
