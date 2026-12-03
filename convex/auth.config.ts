// The sign-ins this deployment trusts: its own, minted by Convex Auth (convex/auth.ts).
export default {
  providers: [{ domain: process.env.CONVEX_SITE_URL, applicationID: "convex" }],
};
