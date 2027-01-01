export function getAmountMagnitude(amount: number): string {
  if (!Number.isFinite(amount) || amount < 1) return "";
  if (amount >= 1e18) return "Quintillions";
  if (amount >= 1e17) return "Hundreds of quadrillions";
  if (amount >= 1e16) return "Tens of quadrillions";
  if (amount >= 1e15) return "Quadrillions";
  if (amount >= 1e14) return "Hundreds of trillions";
  if (amount >= 1e13) return "Tens of trillions";
  if (amount >= 1e12) return "Trillions";
  if (amount >= 1e11) return "Hundreds of billions";
  if (amount >= 1e10) return "Tens of billions";
  if (amount >= 1e9) return "Billions";
  if (amount >= 1e8) return "Hundreds of millions";
  if (amount >= 1e7) return "Tens of millions";
  if (amount >= 1e6) return "Millions";
  if (amount >= 1e5) return "Hundreds of thousands";
  if (amount >= 1e4) return "Tens of thousands";
  if (amount >= 1e3) return "Thousands";
  if (amount >= 1e2) return "Hundreds";
  if (amount >= 1e1) return "Tens";
  return "Units";
}
