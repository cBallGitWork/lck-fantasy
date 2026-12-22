import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** The path of every file under a folder, its subfolders' too. */
export function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}
