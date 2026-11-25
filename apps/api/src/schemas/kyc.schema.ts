import { z } from "zod";

export const kycVerifySchema = z.object({
  bvn: z
    .string()
    .regex(/^\d{11}$/, "BVN must be exactly 11 digits"),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format")
    .refine((val) => !isNaN(Date.parse(val)), "Invalid date of birth"),
  gender: z.enum(["Male", "Female"]),
});

export const kycTier2VerifySchema = z.object({
  idDocumentType: z.enum(["NIN", "DRIVERS_LICENSE", "VOTERS_CARD", "INTERNATIONAL_PASSPORT"]),
  idDocumentFront: z.string().url("ID document front must be a valid URL"),
  idDocumentBack: z.string().url("ID document back must be a valid URL").optional(),
  selfie: z.string().url("Selfie must be a valid URL"),
});

export type KycVerifyInput = z.infer<typeof kycVerifySchema>;
export type KycTier2VerifyInput = z.infer<typeof kycTier2VerifySchema>;
