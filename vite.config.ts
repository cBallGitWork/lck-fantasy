import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    // convex-test runs Convex functions in the edge runtime they run in on the server.
    environment: "edge-runtime",
    // A checkout pointed at a Convex deployment (.env.local) tests the same app as one that isn't.
    env: { VITE_CONVEX_URL: "" },
    server: { deps: { inline: ["convex-test"] } },
    exclude: [...configDefaults.exclude, ".claude/**"],
  },
});
