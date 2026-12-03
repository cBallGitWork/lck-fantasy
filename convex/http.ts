// The deployment's web addresses: Convex Auth's sign-in routes, Google's and Discord's callbacks among
// them (`/api/auth/callback/google`, `/api/auth/callback/discord`).
import { httpRouter } from "convex/server";
import { auth } from "./auth";

const http = httpRouter();
auth.addHttpRoutes(http);

export default http;
