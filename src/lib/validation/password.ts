import { z } from "zod";

export const PASSWORD_MIN = 1;
export const PASSWORD_MAX = 128;

/**
 * Shared by client forms and server code so the policy cannot drift. Any non-empty password is accepted — numbers only, letters only,
 * any length up to the maximum (owner's decision, 2026-12-22). The maximum only bounds hashing cost.
 */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, "Enter a password.")
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`); // extra-keys.ts lists the rendered text for translation
