import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { measureFor } from "./measure.ts";
import { buildLocalForecast } from "./scenarios.ts";

function textOf(sheet: ReturnType<typeof measureFor>): string {
  return sheet.lines.map((line) => `${line.field} ${line.how}`).join(" ");
}

describe("measure sheet", () => {
  it("names the test channel and leaves the money in the plan", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    const text = textOf(measureFor(forecast, "test_one_channel"));
    assert.equal(text.includes("Только «2ГИС»."), true);
    assert.equal(text.includes("остаётся диапазоном"), true);
    assert.equal(text.includes("₽"), false);
    assert.equal(text.includes("10 000"), false);
    assert.equal(text.includes("6–34"), false);
    assert.equal(text.includes("ROMI"), false);
  });

  it("does not name a channel when the choice is not to advertise", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 });
    const text = textOf(measureFor(forecast, "do_not_spend"));
    assert.equal(text.includes("Площадок в чеклисте нет."), true);
    assert.equal(text.includes("Число за неделю."), true);
    assert.equal(text.includes("2ГИС"), false);
    assert.equal(text.includes("Директ"), false);
    assert.equal(text.includes("₽"), false);
  });

  it("keeps a counted spend where it is and asks to count calls again", () => {
    const forecast = buildLocalForecast({
      category: "fitness",
      monthlyBudgetRub: 40_000,
      horizonWeeks: 8,
      currentChannels: [{ channel: "yandex_direct", monthlySpendRub: 25_000, callsPerMonth: 11 }],
    });
    const text = textOf(measureFor(forecast, "hold"));
    assert.equal(text.includes("«Яндекс Директ»"), true);
    assert.equal(text.includes("без увеличения"), true);
    assert.equal(text.includes("25 000"), false);
    assert.equal(text.includes("₽"), false);
  });

  it("keeps a spend that has no call count from being raised", () => {
    const forecast = buildLocalForecast({
      category: "fitness",
      monthlyBudgetRub: 40_000,
      horizonWeeks: 8,
      currentChannels: [{ channel: "yandex_direct", monthlySpendRub: 25_000 }],
    });
    const text = textOf(measureFor(forecast, "hold"));
    assert.equal(text.includes("расход остаётся прежним"), true);
  });

  it("records a cabinet payment for the whole term and does not forecast calls", () => {
    const forecast = buildLocalForecast({
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      mapsCabinet: { priceRub: 11_400, termDays: 90 },
    });
    const text = textOf(measureFor(forecast, "maps_cabinet"));
    assert.equal(text.includes("Весь срок кабинета"), true);
    assert.equal(text.includes("не входит"), true);
    assert.equal(text.includes("11 400"), false);
    assert.equal(text.includes("₽"), false);
    assert.equal(text.includes("Запустить только"), false);
  });

  it("refuses a scenario the forecast does not contain", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    assert.throws(() => measureFor(forecast, "hold"), /нет сценария/);
  });
});
