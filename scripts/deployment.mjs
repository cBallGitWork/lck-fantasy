// A named Convex deployment the load scripts write to (load-sim.mjs, load-season.mjs). Its deploy key must
// name it, so a typo never loads one season into another deployment, such as the live game. The key is
// read from the environment and never printed.
import { ConvexHttpClient } from "convex/browser";
import { runnerImport } from "vite";

const KEY_SETTING = "CONVEX_DEPLOY_KEY";

/** `deployment`'s key, checked to be its own; `usage` is how the script is run, said when no name is given. */
export function deployKeyOf(deployment, usage) {
  if (!deployment) throw new Error(`Usage: ${usage}, with ${KEY_SETTING} set.`);
  const key = process.env[KEY_SETTING];
  if (!key) throw new Error(`${KEY_SETTING} is empty: set it to ${deployment}'s deploy key.`);
  // A deploy key reads `<type>:<deployment name>|<secret>`.
  const keyDeployment = key.includes("|") ? key.split("|", 1)[0].split(":")[1] : undefined;
  if (keyDeployment === undefined) throw new Error(`${KEY_SETTING} isn't a deploy key: it names no deployment.`);
  if (keyDeployment !== deployment) throw new Error(`${KEY_SETTING} is ${keyDeployment}'s key, not ${deployment}'s.`);
  return key;
}

/** A TypeScript module through Vite, as the tests read it. */
export const load = async (path) => (await runnerImport(path, { configFile: false, logLevel: "error" })).module;

/** Runs each step's mutation on `deployment` in turn, saying each as it is done, with the `note` its answer
 *  gives, such as test managers left out (#1327); stops at the first that fails. */
export async function runSteps(deployment, key, steps) {
  const client = new ConvexHttpClient(`https://${deployment}.convex.cloud`);
  client.setAdminAuth(key);
  for (const [i, step] of steps.entries()) {
    let answer;
    try {
      answer = await client.mutation(step.fn, step.args);
    } catch (error) {
      throw new Error(`Step ${i + 1} of ${steps.length}, ${step.label}: ${error.message || `no answer from ${client.url}`}`, { cause: error });
    }
    console.log(`${i + 1} of ${steps.length}: ${step.label}${typeof answer?.note === "string" ? `: ${answer.note}` : ""}`);
  }
}
