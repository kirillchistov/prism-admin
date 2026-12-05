import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildLocalForecast } from "./scenarios.ts";

const optics = { category: "optics" as const, monthlyBudgetRub: 100_000, horizonWeeks: 8 };

describe("recorded week", () => {
  it("keeps the counted week as a fact and leaves the test ceiling and range", () => {
    const before = buildLocalForecast(optics);
    const after = buildLocalForecast({ ...optics, weekCount: { channel: "twogis", spendRub: 2_000, calls: 3 } });
    const beforeTest = before.scenarios.find((item) => item.id === "test_one_channel");
    const afterTest = after.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(afterTest?.lossCeilingRub, beforeTest?.lossCeilingRub);
    assert.equal(afterTest?.spendRub, beforeTest?.spendRub);
    assert.equal(afterTest?.calls?.label, beforeTest?.calls?.label);
    assert.equal(after.weekFact?.evidence.kind, "fact");
    assert.equal(after.weekFact?.text, "«2ГИС»: 2 000 ₽ и 3 звонков за неделю.");
    assert.equal(after.weekFact?.text.includes("6–34"), false);
  });

  it("leaves the call count out when the field is empty", () => {
    const forecast = buildLocalForecast({ ...optics, weekCount: { channel: "twogis", spendRub: 2_000 } });
    assert.equal(forecast.weekFact?.text, "«2ГИС»: 2 000 ₽ за неделю. Число звонков не названо.");
    assert.equal(forecast.weekFact?.text.includes("0 звонков"), false);
  });

  it("keeps a typed zero", () => {
    const forecast = buildLocalForecast({ ...optics, weekCount: { channel: "twogis", spendRub: 0, calls: 0 } });
    assert.equal(forecast.weekFact?.text, "«2ГИС»: 0 ₽ и 0 звонков за неделю.");
  });

  it("does not name a platform when the choice is not to advertise", () => {
    const forecast = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 3_000,
      horizonWeeks: 8,
      weekCount: { calls: 4 },
    });
    assert.equal(forecast.scenarios.map((item) => item.id).join(), "do_not_spend");
    assert.equal(forecast.scenarios[0]?.lossCeilingRub, 0);
    assert.equal(forecast.weekFact?.text, "4 звонков за неделю. Площадка не названа.");
    assert.equal(forecast.weekFact?.text.includes("2ГИС"), false);
  });

  it("records cabinet calls without a call forecast or a second price", () => {
    const forecast = buildLocalForecast({
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      mapsCabinet: { priceRub: 11_400, termDays: 90 },
      weekCount: { calls: 2 },
    });
    const cabinet = forecast.scenarios.find((item) => item.id === "maps_cabinet");
    assert.equal(cabinet?.calls, null);
    assert.equal(cabinet?.spendRub, 11_400);
    assert.equal(forecast.weekFact?.text, "2 звонков за неделю. Площадка не названа.");
    assert.equal(forecast.weekFact?.text.includes("11 400"), false);
  });

  it("drops a channel the category does not use and does not invent the fact", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCount: { channel: "avito", spendRub: 1_000, calls: 1 },
    });
    assert.equal(forecast.weekFact, null);
    const warning = forecast.scenarios.flatMap((item) => item.warnings).join(" ");
    assert.equal(warning.includes("Авито"), true);
  });

  it("keeps an earlier week when a later week is recorded", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCounts: [
        { channel: "twogis", spendRub: 2_000, calls: 3 },
        { channel: "twogis", spendRub: 1_500, calls: 1 },
      ],
    });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.spendRub, 10_000);
    assert.equal(test?.lossCeilingRub, 10_000);
    assert.equal(test?.calls?.low, 6);
    assert.equal(test?.calls?.high, 34);
    assert.deepEqual(
      forecast.weekFacts.map((fact) => fact.text),
      ["«2ГИС»: 2 000 ₽ и 3 звонков за неделю.", "«2ГИС»: 1 500 ₽ и 1 звонков за неделю."],
    );
  });

  it("drops only the record whose channel the category does not use", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCounts: [
        { channel: "twogis", spendRub: 2_000, calls: 3 },
        { channel: "avito", spendRub: 1_000, calls: 1 },
      ],
    });
    assert.deepEqual(
      forecast.weekFacts.map((fact) => fact.text),
      ["«2ГИС»: 2 000 ₽ и 3 звонков за неделю."],
    );
    const warning = forecast.scenarios.flatMap((item) => item.warnings).join(" ");
    assert.equal(warning.includes("Авито"), true);
  });

  it("rejects a spend that is not a whole number of rubles", () => {
    assert.throws(
      () => buildLocalForecast({ ...optics, weekCount: { channel: "twogis", spendRub: 10.5 } }),
      /целым числом/,
    );
  });
});
