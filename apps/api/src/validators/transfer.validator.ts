import { z } from "zod";

// Valid reason IDs from the shared TRANSFER_REASONS list
const VALID_REASON_IDS = [
  "food", "groceries", "transport", "ride", "delivery",
  "data", "airtime", "light", "subscription", "wifi",
  "school_fees", "rent", "books", "printing", "exam",
  "outing", "clothes", "grooming", "event",
  "family", "friend", "debt", "ajo", "giving",
  "business",
] as const;

const NOTE_MAX_LENGTH = 200; // TODO: note max length is undecided. Confirm with product.

export const transferSchema = z.object({
  receiverUserId: z.string().uuid("Invalid receiver ID format"),
  amount: z.number().positive("Amount must be greater than zero"),
  reasonId: z.enum(VALID_REASON_IDS, "Invalid reason selected"),
  note: z.string().max(NOTE_MAX_LENGTH, `Note too long (max ${NOTE_MAX_LENGTH} characters)`).optional(),
});


export const externalTransferSchema = z.object({
  bankCode: z.string().min(1, "Bank code is required"),
  accountNumber: z.string().length(10, "Account number must be exactly 10 digits").regex(/^\d+$/, "Account number must contain only digits"),
  amount: z.number().positive("Amount must be greater than zero"),
  accountName: z.string().min(1, "Account name is required"),
  reasonId: z.enum(VALID_REASON_IDS, "Invalid reason selected"),
  note: z.string().max(NOTE_MAX_LENGTH, `Note too long (max ${NOTE_MAX_LENGTH} characters)`).optional(),
  pin: z.string().length(4, "PIN must be exactly 4 digits").regex(/^\d+$/, "PIN must be numeric"),
})