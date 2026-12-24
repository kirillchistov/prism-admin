import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runDealBrief } from "./deal.ts";

describe("deal brief", () => {
  it("does not invent a test spend or a deal count", () => {
    const forecast = runDealBrief({ monthlyBudgetRub: 80_000, horizonWeeks: 8 });
    assert.equal(forecast.scenarios.length, 1);
    assert.equal(forecast.scenarios[0]?.id, "do_not_spend");
    assert.equal(forecast.scenarios[0]?.resultLabel.includes("сделки не названы"), true);
    assert.equal(forecast.warnings.some((line) => line.includes("Связь со сделкой не названа")), true);
  });

  it("opens a named test and refuses to treat a short horizon as a deal cycle", () => {
    const forecast = runDealBrief({
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      dealCycleWeeks: 12,
      testSpendRub: 20_000,
      currentInquiries: 4,
    });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.spendRub, 20_000);
    assert.equal(test?.lossCeilingRub, 20_000);
    assert.equal(test?.resultLabel.includes("заявки: 4"), true);
    assert.equal(test?.resultLabel.includes("сделки не названы"), true);
    assert.equal(forecast.warnings.some((line) => line.includes("циклом не считается")), true);
  });

  it("keeps a named current spend as hold and does not forecast deals from it", () => {
    const forecast = runDealBrief({
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      currentSpendRub: 15_000,
      currentDeals: 1,
    });
    const hold = forecast.scenarios.find((item) => item.id === "hold");
    assert.equal(hold?.spendRub, 15_000);
    assert.equal(hold?.resultLabel.includes("сделки: 1"), true);
    assert.equal(hold?.resultLabel.includes("Сделку из расхода не считаем"), true);
  });
});
