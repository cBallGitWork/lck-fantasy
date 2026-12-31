import { createRequire } from "node:module";
import type { Browser, Page } from "@playwright/test";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test") as typeof import("@playwright/test");

/** How long the app may take to start, and to close. */
export const START_TIMEOUT = 60_000;

/** The app on its dev server, and a browser to open it in. */
export interface RunningApp {
  browser: Browser;
  /** The app's address, without a last slash. */
  base: string;
  close: () => Promise<void>;
}

/**
 * Starts the dev server on a free port, and a browser; whatever has started is closed again if the rest fails. `regions` is
 * the site's FLOL_REGIONS (`lck,lec`, where bare flol.gg is the chooser); unset, the site tests run on, the LCK alone.
 * `convexUrl` is the deployment it reads (`slowConvex` answers for one); unset, the made-up data.
 */
export async function startApp(regions?: string, convexUrl?: string): Promise<RunningApp> {
  const define = {
    ...(regions !== undefined && { __FLOL_REGIONS__: JSON.stringify(regions) }),
    ...(convexUrl !== undefined && { "import.meta.env.VITE_CONVEX_URL": JSON.stringify(convexUrl) }),
  };
  const server = await createServer({ logLevel: "silent", server: { port: 0, strictPort: false }, define });
  try {
    await server.listen();
    const base = server.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? "";
    if (!base) throw new Error("The dev server gave no local URL");
    // The browser Playwright downloads, or the machine's Chrome where it has none (as shoot.mjs).
    const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
    return {
      browser,
      base,
      close: async () => {
        await browser.close();
        await server.close();
      },
    };
  } catch (error) {
    await server.close();
    throw error;
  }
}

/** Waits for the page itself: a first visit opens on its loading layout, with a top bar and a title of its own. */
export async function pageDrawn(page: Page, timeout: number): Promise<void> {
  await page.locator(".top-bar").waitFor({ timeout });
  await page.locator(".state-loading").waitFor({ timeout, state: "detached" });
}

/** What overflows a page too wide for its window first: an element past the window's right whose parent isn't. Null when it fits. */
export async function overflows(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    if (document.documentElement.scrollWidth <= innerWidth) return null;
    const past = (e: Element) => e.getBoundingClientRect().right > innerWidth;
    const first = [...document.querySelectorAll("body *")].find((e) => past(e) && e.parentElement && !past(e.parentElement));
    return `${document.documentElement.scrollWidth} wide, from ${first?.tagName.toLowerCase()}.${first?.getAttribute("class") ?? ""}`;
  });
}
