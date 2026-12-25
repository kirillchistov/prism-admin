import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dealCostToDeal, dealWeekDecision, dealWeekFacts, dealWeekReadings, runDealBrief, withoutDealWeek } from "./deal.ts";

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

  it("reads a recorded week without treating it as a closed deal cycle", () => {
    const brief = {
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      dealCycleWeeks: 12,
      testSpendRub: 20_000,
      weekCounts: [{ spendRub: 5_000, inquiries: 3, talks: 2 }],
    };
    assert.equal(dealWeekFacts(brief)[0]?.text, "За неделю: расход 5 000 ₽, заявки: 3, разговоры: 2, до менеджера не названо, сделки не названы.");
    assert.equal(dealWeekReadings(brief)[0]?.text.includes("Одна неделя циклом сделки не считается"), true);
    assert.equal(dealWeekDecision(brief, "test_one_channel")?.text.includes("Проверку продолжаем"), true);
    assert.equal(withoutDealWeek(brief, 0).weekCounts, undefined);
  });

  it("divides named spend by named deals and leaves the cost empty when a fact is missing", () => {
    assert.equal(
      dealCostToDeal({ monthlyBudgetRub: 80_000, horizonWeeks: 8, currentSpendRub: 15_000, currentInquiries: 5, currentDeals: 1 }).includes(
        "15 000 ₽",
      ),
      true,
    );
    assert.equal(dealCostToDeal({ monthlyBudgetRub: 80_000, horizonWeeks: 8, currentSpendRub: 15_000 }).includes("должны быть названы все три"), true);
  });

  it("keeps a manager name and a taken-inquiry count as facts without counting a deal from them", () => {
    const brief = {
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      managerName: "Анна",
      weekCounts: [{ inquiries: 4, taken: 2 }],
    };
    assert.equal(runDealBrief(brief).scenarios[0]?.resultLabel.includes("сделки не названы"), true);
    assert.equal(dealWeekFacts(brief)[0]?.text.includes("до менеджера: 2"), true);
    assert.equal(dealWeekReadings(brief)[0]?.text.includes("Сделку из этого числа не считаем"), true);
    assert.equal(dealWeekFacts({ ...brief, weekCounts: [{ inquiries: 4 }] })[0]?.text.includes("до менеджера не названо"), true);
  });
});
