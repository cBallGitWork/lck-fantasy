import { RouterProvider } from "@tanstack/react-router";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { router } from "./router";

/** Said once when the app starts without Convex. */
export const NO_CONVEX_WARNING = "VITE_CONVEX_URL is not set, so the app runs without Convex: run `npx convex dev` once to create .env.local.";

/** The app's Convex client when its URL is set; without one it warns, and the app runs on its made-up data. */
export function convexClient(convexUrl: string | undefined): ConvexReactClient | null {
  if (!convexUrl) {
    console.warn(NO_CONVEX_WARNING);
    return null;
  }
  return new ConvexReactClient(convexUrl);
}

/** The app, inside Convex when it has a client. */
export function appTree(client: ConvexReactClient | null) {
  const app = <RouterProvider router={router} />;
  return <StrictMode>{client ? <ConvexProvider client={client}>{app}</ConvexProvider> : app}</StrictMode>;
}
