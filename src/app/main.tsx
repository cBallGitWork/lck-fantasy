import { createRoot } from "react-dom/client";
import { api } from "../../convex/_generated/api";
import { watchServer } from "../parts";
import { appTree, convexClient } from "./app";
import { markOnceDrawn } from "./arrival";
import { pageErrorReporter, rootErrorOptions, watchPageErrors } from "./pageErrors";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("index.html has no #root element.");

const client = convexClient(import.meta.env.VITE_CONVEX_URL as string | undefined);
// With Convex, a page error is sent to the server as an admin alert (#620); without it there is no server to tell.
const report = client && pageErrorReporter((error) => client.mutation(api.admin.pageErrors.reportPageError, error), () => window.location.pathname);
if (report) watchPageErrors(window, report);
// A key that sends a change is off while Convex is cut off, not only when the browser says it is (spec/12).
watchServer(client);

markOnceDrawn(document);
createRoot(rootElement, report ? rootErrorOptions(report) : {}).render(appTree(client));
