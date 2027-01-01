export const WEAK_PINS = new Set([
  "0000", "1111", "2222", "3333", "4444", "5555",
  "6666", "7777", "8888", "9999",
  "1234", "2345", "3456", "4567", "5678", "6789",
  "4321", "5432", "6543", "7654", "8765", "9876",
]);

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa",
  "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo",
  "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa",
  "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara",
  "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe",
  "Zamfara",
].sort();

export const SPLIT_RANGES: Record<
  string,
  { min: number; max: number }
> = {
  spendPercent: { min: 50, max: 75 },
  savingsPercent: { min: 10, max: 30 },
  emergencyPercent: { min: 0, max: 100 },
  flexPercent: { min: 0, max: 100 },
};

export const DEFAULT_SPLIT = {
  spendPercent: 50,
  savingsPercent: 30,
  emergencyPercent: 10,
  flexPercent: 10,
};

export const PRIMARY_GOALS = [
  { id: "save_more", label: "Save more every month" },
  { id: "emergency_fund", label: "Build an emergency fund" },
  { id: "spend_mindfully", label: "Spend more mindfully" },
  { id: "all", label: "All of the above" },
] as const;

export interface FeeResult {
  fee: number;
  total: number;
  percent: number;
}

export function calculateFee(amount: number): FeeResult {
  const n = Number(amount) || 0;
  let fee = 0;
  if (n > 0 && n <= 10000) fee = 0;
  else if (n <= 50000) fee = n * 0.01;
  else if (n <= 200000) fee = n * 0.0075;
  else fee = n * 0.005;
  fee = Math.round(fee * 100) / 100;
  return { fee, total: n + fee, percent: getFeePercent(amount) };
}

export function getFeePercent(amount: number): number {
  const n = Number(amount) || 0;
  if (n === 0) return 0;
  if (n <= 10000) return 0;
  if (n <= 50000) return 1;
  if (n <= 200000) return 0.75;
  return 0.5;
}