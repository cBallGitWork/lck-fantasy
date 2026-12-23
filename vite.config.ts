import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { configDefaults, defineConfig } from "vitest/config";
import { siteFrom } from "./shared/region";

/** What this site opens (ARCHITECTURE.md, Deploys), checked here so a wrong setting stops the build. Tests run on the site with none set. */
function siteSettings(mode: string) {
  const { FLOL_REGIONS = "", FLOL_YEAR = "" } = process.env.VITEST ? {} : loadEnv(mode, import.meta.dirname, ["FLOL_REGIONS", "FLOL_YEAR"]);
  siteFrom(FLOL_REGIONS, FLOL_YEAR);
  return { __FLOL_REGIONS__: JSON.stringify(FLOL_REGIONS), __FLOL_YEAR__: JSON.stringify(FLOL_YEAR) };
}

export default defineConfig(({ mode }) => ({
  define: siteSettings(mode),
  plugins: [react()],
  test: {
    // convex-test runs Convex functions in the edge runtime they run in on the server.
    environment: "edge-runtime",
    // A checkout pointed at a Convex deployment (.env.local) tests the same app as one that isn't.
    env: { VITE_CONVEX_URL: "" },
    server: { deps: { inline: ["convex-test"] } },
    exclude: [...configDefaults.exclude, ".claude/**"],
  },
}));
