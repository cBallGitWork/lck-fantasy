// The deployment's email settings (email.ts), set for a test: `vi.unstubAllEnvs` clears them. Its
// name's two dots keep it out of the deployment.
import { vi } from "vitest";
import { EMAIL_SETTINGS } from "./email";

/** Every setting an email needs, set. */
export function emailSettings() {
  vi.stubEnv(EMAIL_SETTINGS.key, "re_test");
  vi.stubEnv(EMAIL_SETTINGS.admin, "admin@example.com");
  vi.stubEnv(EMAIL_SETTINGS.from, "flol@example.com");
}
