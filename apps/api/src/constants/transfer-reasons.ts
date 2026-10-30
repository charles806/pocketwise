// Valid reason IDs from the shared TRANSFER_REASONS list (kept in sync with @repo/ui/transfer-reasons)
export const VALID_REASON_IDS = [
  "food", "groceries", "transport", "ride", "delivery",
  "data", "airtime", "light", "subscription", "wifi",
  "school_fees", "rent", "books", "printing", "exam",
  "outing", "clothes", "grooming", "event",
  "family", "friend", "debt", "ajo", "giving",
  "business",
] as const;

export type ValidReasonId = (typeof VALID_REASON_IDS)[number];

export const TRANSFER_REASONS: { id: ValidReasonId; label: string; category: string }[] = [
  // Food & transport
  { id: "food", label: "Chop money (food)", category: "Food & transport" },
  { id: "groceries", label: "Groceries / foodstuff", category: "Food & transport" },
  { id: "transport", label: "Transport fare", category: "Food & transport" },
  { id: "ride", label: "Ride (Bolt, Uber, keke)", category: "Food & transport" },
  { id: "delivery", label: "Food delivery", category: "Food & transport" },

  // Data, airtime & bills
  { id: "data", label: "Data bundle", category: "Data, airtime & bills" },
  { id: "airtime", label: "Airtime", category: "Data, airtime & bills" },
  { id: "light", label: "Light bill (electricity)", category: "Data, airtime & bills" },
  { id: "subscription", label: "Subscription (Netflix, Spotify...)", category: "Data, airtime & bills" },
  { id: "wifi", label: "Wi-Fi / internet", category: "Data, airtime & bills" },

  // School, rent & hostel
  { id: "school_fees", label: "School fees", category: "School, rent & hostel" },
  { id: "rent", label: "Rent / hostel fees", category: "School, rent & hostel" },
  { id: "books", label: "Books and handouts", category: "School, rent & hostel" },
  { id: "printing", label: "Printing / project cost", category: "School, rent & hostel" },
  { id: "exam", label: "Exam or registration fee", category: "School, rent & hostel" },

  // Fun, fashion & outings
  { id: "outing", label: "Outing / hangout", category: "Fun & fashion" },
  { id: "clothes", label: "Clothes / fashion", category: "Fun & fashion" },
  { id: "grooming", label: "Hair, nails or grooming", category: "Fun & fashion" },
  { id: "event", label: "Event or owambe (aso ebi)", category: "Fun & fashion" },

  // Family & friends
  { id: "family", label: "Support for family", category: "Family & friends" },
  { id: "friend", label: "Sent to a friend", category: "Family & friends" },
  { id: "debt", label: "Paying back what I owe", category: "Family & friends" },
  { id: "ajo", label: "Ajo / contribution", category: "Family & friends" },
  { id: "giving", label: "Giving (church, mosque, charity)", category: "Family & friends" },

  // Business
  { id: "business", label: "Side hustle / business", category: "Business" },
];

export const NOTE_MAX_LENGTH = 200; // TODO: note max length is undecided. Confirm with product.

export function getReasonLabel(id: string): string | undefined {
  return TRANSFER_REASONS.find((r) => r.id === id)?.label;
}

export function isValidReasonId(id: string): id is ValidReasonId {
  return VALID_REASON_IDS.includes(id as ValidReasonId);
}