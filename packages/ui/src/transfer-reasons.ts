export type TransferReason = {
  id: string;
  label: string;
  category: string;
};

export const TRANSFER_REASONS: TransferReason[] = [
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

// Default reasons for users with no history (in priority order)
export const DEFAULT_RECENT_REASONS = [
  "food",
  "transport",
  "data",
  "airtime",
  "family",
  "friend",
];

// Config constants
export const NOTE_MAX_LENGTH = 200; // TODO: note max length is undecided. Confirm with product.

// Helper to get reason label by id
export function getReasonLabel(id: string): string | undefined {
  return TRANSFER_REASONS.find((r) => r.id === id)?.label;
}

// Helper to get reason by id
export function getReasonById(id: string): TransferReason | undefined {
  return TRANSFER_REASONS.find((r) => r.id === id);
}

// Helper to get reasons grouped by category
export function getReasonsByCategory(): Record<string, TransferReason[]> {
  return TRANSFER_REASONS.reduce((acc, reason) => {
    const category = reason.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(reason);
    return acc;
  }, {} as Record<string, TransferReason[]>);
}

// Helper to get recent reasons for a user (most recent first, up to 6)
// Fills remaining slots with DEFAULT_RECENT_REASONS, skipping duplicates
export function getUserRecentReasons(
  userReasonIds: string[],
  limit = 6
): TransferReason[] {
  const seen = new Set<string>();
  const result: TransferReason[] = [];

  // Add user's recent reasons first
  for (const id of userReasonIds) {
    if (result.length >= limit) break;
    if (seen.has(id)) continue;
    const reason = getReasonById(id);
    if (reason) {
      result.push(reason);
      seen.add(id);
    }
  }

  // Fill with defaults
  for (const id of DEFAULT_RECENT_REASONS) {
    if (result.length >= limit) break;
    if (seen.has(id)) continue;
    const reason = getReasonById(id);
    if (reason) {
      result.push(reason);
      seen.add(id);
    }
  }

  return result;
}