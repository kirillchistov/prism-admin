import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { explainForecast } from "./explain.ts";
import { buildLocalForecast } from "./scenarios.ts";

function itemsFor(scenarioId: string, forecast: ReturnType<typeof buildLocalForecast>) {
  return explainForecast(forecast).filter((item) => item.scenarioId === scenarioId);
}

describe("forecast explanation", () => {
  it("labels an assumed test spend and the call range separately", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    const rows = itemsFor("test_one_channel", forecast);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]?.tag.kind, "assumption");
    assert.equal(rows[0]?.label, "Допущение");
    assert.equal(rows[1]?.text, "6–34 звонков");
    assert.equal(rows[1]?.label, "Допущение");
    assert.equal(rows.every((row) => row.label.length > 0), true);
  });

  it("keeps a 2GIS price-list row as a benchmark and the calls as an assumption", () => {
    const forecast = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      twogis: { city: "moscow", priceGroup: 5 },
    });
    const rows = itemsFor("test_one_channel", forecast);
    assert.equal(rows[0]?.tag.kind, "benchmark");
    assert.equal(rows[0]?.tag.kind === "benchmark" && rows[0].tag.sourceId, "twogisPriceList");
    assert.equal(rows[0]?.text.includes("7 637,50"), true);
    assert.equal(rows[1]?.tag.kind, "assumption");
  });

  it("does not invent calls for a cabinet quote", () => {
    const forecast = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      mapsCabinet: { priceRub: 11_400, termDays: 90 },
    });
    const rows = itemsFor("maps_cabinet", forecast);
    assert.equal(rows[0]?.tag.kind, "fact");
    assert.equal(rows[1]?.text, "Звонки здесь не считаем.");
    assert.equal(rows[1]?.tag.kind, "rule");
  });

  it("states the zero-spend outcome as a rule, not a measurement", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 });
    const rows = itemsFor("do_not_spend", forecast);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.tag.kind, "rule");
    assert.equal(rows[0]?.text.includes("0 ₽"), true);
    const dumped = JSON.stringify(explainForecast(forecast));
    assert.equal(dumped.includes("romi"), false);
    assert.equal(dumped.includes("attributedRevenue"), false);
  });
});
