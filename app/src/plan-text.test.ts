import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runBrief } from "../../forecast/src/index.ts";
import { planPlainText } from "./plan-text.ts";

describe("plan text for a contractor", () => {
  it("repeats the test plan without a new target", () => {
    const text = planPlainText(runBrief({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 }), "test_one_channel");
    assert.equal(text.includes("2ГИС"), true);
    assert.equal(text.includes("10 000 ₽"), true);
    assert.equal(text.includes("Допущение"), true);
    assert.equal(/romi/i.test(text), false);
    const sheet = text.split("Чеклист")[1] ?? "";
    assert.equal(sheet.includes("Только «2ГИС»."), true);
    assert.equal(sheet.includes("₽"), false);
    assert.equal(sheet.includes("6–34"), false);
  });

  it("leaves a recorded week out of the contractor text", () => {
    const text = planPlainText(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 2_000, calls: 3 },
      }),
      "test_one_channel",
    );
    assert.equal(text.includes("10 000 ₽"), true);
    assert.equal(text.includes("6–34"), true);
    assert.equal(text.includes("2 000"), false);
    assert.equal(text.includes("3 звонков за неделю"), false);
    assert.equal(text.includes("вне допущения"), false);
    assert.equal(text.includes("Ту же проверку"), false);
  });

  it("leaves every recorded week out of the contractor text", () => {
    const text = planPlainText(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCounts: [
          { channel: "twogis", spendRub: 2_000, calls: 3 },
          { channel: "twogis", spendRub: 1_500, calls: 1 },
        ],
      }),
      "test_one_channel",
    );
    assert.equal(text.includes("10 000 ₽"), true);
    assert.equal(text.includes("2 000"), false);
    assert.equal(text.includes("1 500"), false);
    assert.equal(text.includes("в пределах потолка"), false);
    assert.equal(text.includes("ниже диапазона"), false);
    const named = planPlainText(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 1_500, calls: 1, planWeek: 2 },
      }),
      "test_one_channel",
    );
    assert.equal(named.includes("Неделя 2. «2ГИС»"), false);
    assert.equal(named.includes("1 500"), false);
    const sourced = planPlainText(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 2_000, calls: 8, planWeek: 1, callSource: "map" },
      }),
      "test_one_channel",
    );
    assert.equal(sourced.includes("Источник: карта"), false);
    assert.equal(sourced.includes("2 000"), false);
    assert.equal(sourced.includes("Карта, поиск, вывеска или повторный."), true);
  });

  it("does not name a channel when the choice is not to advertise", () => {
    const text = planPlainText(runBrief({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 }), "do_not_spend");
    assert.equal(text.includes("не запускать"), true);
    assert.equal(text.includes("0 ₽"), true);
    assert.equal(text.includes("10 000"), false);
    assert.equal(text.includes("Площадок в чеклисте нет."), true);
    assert.equal(text.includes("2ГИС"), false);
  });

  it("keeps a cabinet quote to a single week", () => {
    const text = planPlainText(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        mapsCabinet: { priceRub: 11_400, termDays: 90 },
      }),
      "maps_cabinet",
    );
    assert.equal(text.includes("11 400 ₽"), true);
    assert.equal(text.includes("прогноз звонков не строится"), true);
    assert.equal(text.includes("Неделя 2"), false);
    const sheet = text.split("Чеклист")[1] ?? "";
    assert.equal(sheet.includes("Весь срок кабинета"), true);
    assert.equal(sheet.includes("11 400"), false);
  });
});
