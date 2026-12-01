import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { planFor } from "./plan.ts";
import { buildLocalForecast } from "./scenarios.ts";

function textOf(plan: ReturnType<typeof planFor>): string {
  return plan.weeks.map((week) => week.text).join(" ");
}

describe("action plan", () => {
  it("does not spend or name a channel when the choice is not to advertise", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 });
    const plan = planFor(forecast, "do_not_spend");
    assert.equal(plan.lossCeilingRub, 0);
    assert.equal(plan.weeks.length, 4);
    assert.equal(textOf(plan).includes("не запускать"), true);
    assert.equal(textOf(plan).includes("ROMI"), false);
    assert.equal(textOf(plan).includes("Директ"), false);
  });

  it("keeps a quoted 2GIS test inside its loss ceiling and does not replace the call range", () => {
    const forecast = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      twogis: { city: "moscow", priceGroup: 5 },
    });
    const scenario = forecast.scenarios.find((item) => item.id === "test_one_channel");
    const plan = planFor(forecast, "test_one_channel");
    const text = textOf(plan);
    assert.equal(plan.lossCeilingRub, scenario?.lossCeilingRub);
    assert.equal(plan.weeks.length, 4);
    assert.equal(text.includes("2ГИС"), true);
    assert.equal(text.includes("7 637,50"), true);
    assert.equal(text.includes(scenario?.calls?.label ?? "missing"), true);
    assert.equal(text.includes("одной целью"), true);
  });

  it("does not build a four-week call plan for a cabinet term", () => {
    const forecast = buildLocalForecast({
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      mapsCabinet: { priceRub: 11_400, termDays: 90 },
    });
    const plan = planFor(forecast, "maps_cabinet");
    assert.equal(plan.weeks.length, 1);
    assert.equal(textOf(plan).includes("прогноз звонков не строится"), true);
    assert.equal(plan.lossCeilingRub, 11_400);
  });

  it("shortens the window when the horizon is under four weeks", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 2 });
    const plan = planFor(forecast, "do_not_spend");
    assert.equal(plan.weeks.length, 2);
  });

  it("does not raise a spend that already has a call count", () => {
    const forecast = buildLocalForecast({
      category: "fitness",
      monthlyBudgetRub: 40_000,
      horizonWeeks: 8,
      currentChannels: [{ channel: "yandex_direct", monthlySpendRub: 25_000, callsPerMonth: 11 }],
    });
    const text = textOf(planFor(forecast, "hold"));
    assert.equal(text.includes("не увеличивать"), true);
    assert.equal(text.includes("25 000"), true);
    assert.equal(text.includes("Яндекс Директ"), true);
  });

  it("refuses a scenario the forecast does not contain", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    assert.throws(() => planFor(forecast, "hold"), /нет сценария/);
  });
});
