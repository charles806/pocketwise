import { walletSplitConfigSchema } from "../src/validators/wallet-split.validator.ts";

describe("wallet split configuration limits", () => {
  it("allows emergency and flex allocations up to the remaining 100%", () => {
    const result = walletSplitConfigSchema.safeParse({
      spendPercent: 50,
      savingsPercent: 10,
      emergencyPercent: 40,
      flexPercent: 0,
    });

    expect(result.success).toBe(true);
  });

  it("requires the split to total exactly 100%", () => {
    const result = walletSplitConfigSchema.safeParse({
      spendPercent: 50,
      savingsPercent: 10,
      emergencyPercent: 20,
      flexPercent: 10,
    });

    expect(result.success).toBe(false);
  });
});
