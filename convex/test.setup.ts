/// <reference types="vite/client" />
// Every Convex module, for `convexTest(schema, modules)`: Convex functions run in memory, with no
// deployment (ARCHITECTURE.md, Libraries). Its name's two dots keep it out of the deployment.
import type { convexTest } from "convex-test";

export const modules = import.meta.glob(["./**/*.ts", "./_generated/*.js", "!./**/*.test.ts", "!./**/*.d.ts"]);

/** `t` signed in as `account`, as Convex Auth's identity carries it: every call reads the caller from it. */
export const signedInAs = (t: ReturnType<typeof convexTest>, account: string) => t.withIdentity({ subject: `${account}|session` });
