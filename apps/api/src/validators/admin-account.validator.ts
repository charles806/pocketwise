import { z } from "zod";

/**
 * Anchor's documented freeze reasons. Kept as an enum so the admin panel can
 * only ever send a value the BaaS provider will accept.
 */
export const FREEZE_REASONS = [
  "FRAUD",
  "SUSPICIOUS_ACTIVITY",
  "REQUEST_OF_REGULATORY_AUTHORITY",
  "USER_REQUEST",
  "OTHER",
] as const;

export type FreezeReason = (typeof FREEZE_REASONS)[number];

/**
 * `:userId` in the path is the internal User primary key, NOT the Anchor
 * account id — the controller resolves one from the other, so callers never
 * have to know the provider's identifier scheme.
 *
 * The description minimum is enforced here as well as in the panel. Client-side
 * validation alone is not a control: a curl replay or a tampered bundle would
 * otherwise record a freeze against a one-character reason, which is the only
 * durable record of why the account was frozen.
 */
export const freezeAccountSchema = z.object({
  freezeReason: z.enum(FREEZE_REASONS),
  freezeDescription: z
    .string()
    .trim()
    .min(10, "Freeze description must be at least 10 characters")
    .max(500, "Freeze description too long"),
});

/**
 * Same rationale for the path parameter. Without it a non-UUID `:userId`
 * reaches Prisma, which throws, and the request surfaces as a 500 — telling the
 * caller the server is broken when the request was simply malformed.
 */
export const userIdParamSchema = z.object({
  userId: z.string().uuid("Invalid user id"),
});

/**
 * Unfreezing does not require a reason, but one is recorded in the audit log
 * when supplied so a support agent can see why an account was released.
 */
export const unfreezeAccountSchema = z.object({
  unfreezeReason: z
    .string()
    .max(500, "Unfreeze reason too long")
    .optional(),
});

export const updateAccountMetadataSchema = z.object({
  metadata: z.record(z.string(), z.string()),
});

export type FreezeAccountInput = z.infer<typeof freezeAccountSchema>;
export type UnfreezeAccountInput = z.infer<typeof unfreezeAccountSchema>;
export type UpdateAccountMetadataInput = z.infer<typeof updateAccountMetadataSchema>;
