import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildLocalForecast } from "./scenarios.ts";
import { withoutLastWeek, withoutWeek } from "./week.ts";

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

  it("reads each week against the ceiling and the range already on the scenario", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCounts: [
        { channel: "twogis", spendRub: 2_000, calls: 3 },
        { channel: "twogis", spendRub: 10_000, calls: 10 },
        { channel: "twogis", spendRub: 12_000, calls: 40 },
      ],
    });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.lossCeilingRub, 10_000);
    assert.equal(test?.unspentRub, 90_000);
    assert.equal(test?.calls?.low, 6);
    assert.equal(test?.calls?.high, 34);
    assert.deepEqual(
      test?.weekReadings.map((reading) => reading.text),
      [
        "2 000 ₽ в пределах потолка 10 000 ₽. 3 звонков ниже диапазона 6–34.",
        "10 000 ₽ в пределах потолка 10 000 ₽. 10 звонков внутри диапазона 6–34.",
        "12 000 ₽ выше потолка 10 000 ₽. 40 звонков выше диапазона 6–34.",
      ],
    );
    assert.equal(test?.weekReadings.every((reading) => reading.evidence.kind === "rule"), true);
    assert.equal(test?.weekReadings.some((reading) => reading.text.includes("3 500")), false);
    const quiet = forecast.scenarios.find((item) => item.id === "do_not_spend");
    assert.equal(quiet?.lossCeilingRub, 0);
    assert.equal(quiet?.weekReadings[0]?.text.includes("выше потолка 0 ₽"), true);
    assert.equal(quiet?.weekReadings[0]?.text.includes("Диапазона для сравнения нет."), true);
  });

  it("reads a cabinet week without a call range and leaves the term price on the scenario", () => {
    const forecast = buildLocalForecast({
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      mapsCabinet: { priceRub: 11_400, termDays: 90 },
      weekCount: { calls: 2 },
    });
    const cabinet = forecast.scenarios.find((item) => item.id === "maps_cabinet");
    assert.equal(cabinet?.calls, null);
    assert.equal(cabinet?.lossCeilingRub, 11_400);
    assert.equal(cabinet?.unspentRub, 100_000);
    assert.deepEqual(
      cabinet?.weekReadings.map((reading) => reading.text),
      ["Диапазона для сравнения нет."],
    );
    assert.equal(cabinet?.weekReadings[0]?.spendRub, undefined);
    assert.equal(cabinet?.weekReadings[0]?.text.includes("11 400"), false);
  });

  it("does not read a channel the category does not use", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCounts: [
        { channel: "twogis", spendRub: 2_000, calls: 3 },
        { channel: "avito", spendRub: 1_000, calls: 1 },
      ],
    });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.weekReadings.length, 1);
    assert.equal(test?.weekReadings[0]?.text.includes("1 000"), false);
  });

  it("names a plan week without moving the ceiling or the range", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCounts: [
        { channel: "twogis", spendRub: 2_000, calls: 3 },
        { channel: "twogis", spendRub: 1_500, calls: 1, planWeek: 2 },
      ],
    });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.lossCeilingRub, 10_000);
    assert.equal(test?.calls?.low, 6);
    assert.equal(test?.calls?.high, 34);
    assert.deepEqual(
      forecast.weekFacts.map((fact) => fact.text),
      [
        "«2ГИС»: 2 000 ₽ и 3 звонков за неделю.",
        "Неделя 2. «2ГИС»: 1 500 ₽ и 1 звонков за неделю.",
      ],
    );
    assert.equal(test?.weekReadings[1]?.text, "1 500 ₽ в пределах потолка 10 000 ₽. 1 звонков ниже диапазона 6–34.");
    assert.throws(
      () => buildLocalForecast({ ...optics, weekCount: { channel: "twogis", spendRub: 1, planWeek: 0 } }),
      /от 1/,
    );
  });

  it("drops the latest week and leaves the earlier one", () => {
    const brief = {
      ...optics,
      weekCounts: [
        { channel: "twogis" as const, spendRub: 2_000, calls: 3 },
        { channel: "twogis" as const, spendRub: 1_500, calls: 1, planWeek: 2 },
      ],
    };
    const once = withoutLastWeek(brief);
    const forecast = buildLocalForecast(once);
    assert.deepEqual(
      forecast.weekFacts.map((fact) => fact.text),
      ["«2ГИС»: 2 000 ₽ и 3 звонков за неделю."],
    );
    assert.equal(forecast.scenarios.find((item) => item.id === "test_one_channel")?.lossCeilingRub, 10_000);
    const none = buildLocalForecast(withoutLastWeek(once));
    assert.equal(none.weekFacts.length, 0);
    assert.equal(none.scenarios.find((item) => item.id === "test_one_channel")?.spendRub, 10_000);
    const single = withoutLastWeek({ ...optics, weekCount: { channel: "twogis", spendRub: 2_000, calls: 3 } });
    assert.equal(single.weekCount, undefined);
    assert.equal(buildLocalForecast(single).weekFacts.length, 0);
  });

  it("drops an earlier week and leaves the later one on its plan week", () => {
    const brief = {
      ...optics,
      weekCounts: [
        { channel: "twogis" as const, spendRub: 2_000, calls: 3 },
        { channel: "twogis" as const, spendRub: 1_500, calls: 1, planWeek: 2 },
      ],
    };
    const kept = buildLocalForecast(withoutWeek(brief, 0));
    assert.deepEqual(
      kept.weekFacts.map((fact) => fact.text),
      ["Неделя 2. «2ГИС»: 1 500 ₽ и 1 звонков за неделю."],
    );
    assert.equal(kept.weekFacts[0]?.planWeek, 2);
    assert.equal(kept.weekFacts[0]?.recordIndex, 0);
    assert.equal(kept.scenarios.find((item) => item.id === "test_one_channel")?.lossCeilingRub, 10_000);
    assert.equal(kept.scenarios.find((item) => item.id === "test_one_channel")?.calls?.high, 34);
    assert.equal(buildLocalForecast(withoutWeek(brief, 4)).weekFacts.length, 2);
  });

  it("leaves the spend clause out when the spend field is empty", () => {
    const forecast = buildLocalForecast({ ...optics, weekCount: { channel: "twogis", calls: 3 } });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.weekReadings[0]?.spendRub, undefined);
    assert.equal(test?.weekReadings[0]?.text.includes("0 ₽"), false);
    assert.equal(test?.weekReadings[0]?.text, "3 звонков ниже диапазона 6–34.");
  });

  it("decides from the latest week and leaves the ceiling and the range", () => {
    const quiet = buildLocalForecast(optics);
    assert.equal(quiet.scenarios.find((item) => item.id === "test_one_channel")?.weekDecision, null);
    const inside = buildLocalForecast({
      ...optics,
      weekCounts: [
        { channel: "twogis", spendRub: 1_500, calls: 2, planWeek: 1 },
        { channel: "twogis", spendRub: 2_000, calls: 8, planWeek: 1 },
      ],
    });
    const test = inside.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.lossCeilingRub, 10_000);
    assert.equal(test?.calls?.low, 6);
    assert.equal(test?.calls?.high, 34);
    assert.equal(test?.weekDecision?.text, "Ту же проверку продолжаем. Потолок и диапазон остаются.");
    assert.equal(test?.weekDecision?.evidence.kind, "rule");
    const below = buildLocalForecast({
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      weekCounts: [{ channel: "twogis", spendRub: 1_500, calls: 2, planWeek: 1 }],
    });
    assert.equal(
      below.scenarios.find((item) => item.id === "test_one_channel")?.weekDecision?.text,
      "Эта неделя вне допущения. Канал и диапазон остаются.",
    );
    const over = buildLocalForecast({
      category: "autoservice",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      weekCounts: [{ channel: "avito", spendRub: 9_000, calls: 6, planWeek: 1 }],
    });
    const avito = over.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(avito?.lossCeilingRub, 8_000);
    assert.equal(avito?.calls?.low, 4);
    assert.equal(avito?.calls?.high, 20);
    assert.equal(avito?.weekDecision?.text, "Потолок этого сценария уже пройден.");
    const stopped = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 3_000,
      horizonWeeks: 8,
      weekCount: { spendRub: 500, calls: 1 },
    });
    assert.equal(stopped.scenarios[0]?.weekDecision?.text, "Записан расход при потолке 0 ₽. Рекламу не запускаем.");
    assert.equal(stopped.scenarios[0]?.lossCeilingRub, 0);
    const cabinet = buildLocalForecast({
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      mapsCabinet: { priceRub: 11_400, termDays: 90 },
      weekCount: { calls: 2 },
    });
    assert.equal(
      cabinet.scenarios.find((item) => item.id === "maps_cabinet")?.weekDecision?.text,
      "Звонки записаны. Диапазона нет, поэтому проверку по звонкам не продолжаем и не останавливаем.",
    );
  });

  it("names a call source without moving the ceiling or the range", () => {
    const forecast = buildLocalForecast({
      ...optics,
      weekCount: { channel: "twogis", spendRub: 2_000, calls: 8, planWeek: 1, callSource: "map" },
    });
    const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
    assert.equal(test?.lossCeilingRub, 10_000);
    assert.equal(test?.calls?.low, 6);
    assert.equal(test?.calls?.high, 34);
    assert.equal(forecast.weekFact?.text, "Неделя 1. «2ГИС»: 2 000 ₽ и 8 звонков за неделю. Источник: карта.");
    assert.equal(test?.weekReadings[0]?.text, "2 000 ₽ в пределах потолка 10 000 ₽. 8 звонков внутри диапазона 6–34.");
    assert.equal(test?.weekDecision?.text, "Ту же проверку продолжаем. Потолок и диапазон остаются.");
    const blank = buildLocalForecast({
      ...optics,
      weekCount: { channel: "twogis", spendRub: 2_000, calls: 8 },
    });
    assert.equal(blank.weekFact?.text.includes("Источник"), false);
    assert.equal(blank.weekFact?.text.includes("карта"), false);
    assert.throws(
      () =>
        buildLocalForecast({
          ...optics,
          weekCount: { channel: "twogis", spendRub: 2_000, calls: 8, callSource: "billboard" as "map" },
        }),
      /источник звонка/,
    );
  });
});
