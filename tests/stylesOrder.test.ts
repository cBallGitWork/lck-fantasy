// @vitest-environment node
// Two classes on one element weigh the same (`.tabs__tab key-bare`), so whichever stylesheet loads last is what a player
// sees. The order is the base styles (src/theme/base.css), the parts, the Rift, then the screen, on the dev server and in a build.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { build, type Rolldown } from "vite";
import { expect, test } from "vitest";

const SRC = join(import.meta.dirname, "..", "src");
const read = (path: string) => readFileSync(join(SRC, path), "utf8");
const uncomment = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const FILES = new Set(readdirSync(SRC, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(SRC, join(e.parentPath, e.name))));

/** The stylesheets a file loads, in the order the browser runs its imports; a page fetched when it opens is not among them. */
function stylesOf(entry: string, seen = new Set<string>()): string[] {
  if (seen.has(entry)) return [];
  seen.add(entry);
  if (entry.endsWith(".css")) return [entry];
  const imports = uncomment(read(entry)).matchAll(/^(?:import|export)\s+(?!type\b)(?:[^"';]*\bfrom\s+)?"(\.[^"]+)"/gm);
  return [...imports].flatMap(([, to = ""]) => {
    const path = join(entry, "..", to);
    const file = [path, `${path}.ts`, `${path}.tsx`, join(path, "index.ts"), join(path, "index.tsx")].find((name) => FILES.has(name));
    return file ? stylesOf(file, seen) : [];
  });
}

const PARTS = [...FILES].filter((path) => /^parts\/.*\.css$/.test(path));

test("the dev server loads the base styles first, before every part's", () => {
  const styles = stylesOf("app/main.tsx");
  expect(styles[0]).toBe("theme/base.css");
  expect(styles).toEqual(expect.arrayContaining(PARTS));
});

test("a build loads the base styles before every part's", async () => {
  const { output } = (await build({ logLevel: "silent", build: { write: false } })) as Rolldown.RolldownOutput;
  const text = (name: string) => {
    const file = output.find((o) => o.fileName === name);
    return file?.type === "asset" ? String(file.source) : "";
  };
  const classesIn = (css: string) => [...uncomment(css).matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1] as string);
  const linked = [...text("index.html").matchAll(/<link rel="stylesheet"[^>]* href="\/(assets\/[^"]+)"/g)].map((m) => text(m[1] as string));
  const built = classesIn(linked.join("\n"));
  const at = (name: string) => {
    expect(built, "in the stylesheets the page opens with").toContain(name);
    return built.indexOf(name);
  };

  const base = Math.max(...classesIn(read("theme/base.css")).map(at));
  expect(PARTS.filter((path) => Math.min(...classesIn(read(path)).map(at)) < base)).toEqual([]);
}, 60_000);

test("a screen's own styles load after the Rift's", () => {
  const screens = [...FILES].filter((path) => /^screens\/[^/]+\/index\.tsx$/.test(path));
  const loads = screens.map((screen) => ({ screen, own: join(screen, "..") + "/", styles: stylesOf(screen) }));
  expect(loads.filter(({ styles }) => styles.includes("rift/RoleIcon.css")).length).toBeGreaterThan(0);
  const early = loads.filter(({ own, styles }) => {
    const first = styles.findIndex((path) => path.startsWith(own));
    return first >= 0 && styles.slice(first).some((path) => path.startsWith("rift/"));
  });
  expect(early.map(({ screen }) => screen)).toEqual([]);
});
