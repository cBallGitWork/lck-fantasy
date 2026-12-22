import { createRequire } from "node:module";
import type { Browser } from "@playwright/test";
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

/** Starts the dev server on a free port, and a browser; whatever has started is closed again if the rest fails. */
export async function startApp(): Promise<RunningApp> {
  const server = await createServer({ logLevel: "silent", server: { port: 0, strictPort: false } });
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
