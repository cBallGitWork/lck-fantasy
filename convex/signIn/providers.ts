// Which sign-ins are open (Craig, 2 Dec 2026): a provider opens once its two keys are set on the
// deployment, with Convex Auth's own three. Until then Continue with it says sign-in isn't open yet,
// and the guest's squad stays kept.
import { query } from "../_generated/server";

/** The providers the sign-up sheet offers, by Convex Auth's id. */
export const PROVIDER_IDS = ["google", "discord"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

/** Each provider's keys, as Auth.js names its settings: `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`. */
export const providerSettings = (provider: ProviderId) => [`AUTH_${provider.toUpperCase()}_ID`, `AUTH_${provider.toUpperCase()}_SECRET`];

/** Convex Auth's own settings, which every provider needs: where to send a manager back, and its signing keys. */
export const CONVEX_AUTH_SETTINGS = ["SITE_URL", "JWT_PRIVATE_KEY", "JWKS"] as const;

const isSet = (setting: string) => (process.env[setting] ?? "") !== "";

/** The providers whose settings are all set on this deployment. */
export function openProviders(): ProviderId[] {
  if (!CONVEX_AUTH_SETTINGS.every(isSet)) return [];
  return PROVIDER_IDS.filter((provider) => providerSettings(provider).every(isSet));
}

/** The providers a visitor can sign in with now. */
export const signInOpen = query({ args: {}, handler: async () => openProviders() });
