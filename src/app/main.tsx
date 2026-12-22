// The base styles load before every screen's CSS, so a screen's own wins; a build puts the parts' CSS before them (theme/README.md).
import "../theme/base.css";
import { createRoot } from "react-dom/client";
import { api } from "../../convex/_generated/api";
import { appTree, convexClient } from "./app";
import { pageErrorReporter, rootErrorOptions, watchPageErrors } from "./pageErrors";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("index.html has no #root element.");

const client = convexClient(import.meta.env.VITE_CONVEX_URL as string | undefined);
// With Convex, a page error is sent to the server as an admin alert (#620); without it there is no server to tell.
const report = client && pageErrorReporter((error) => client.mutation(api.admin.pageErrors.reportPageError, error), () => window.location.pathname);
if (report) watchPageErrors(window, report);

createRoot(rootElement, report ? rootErrorOptions(report) : {}).render(appTree(client));
