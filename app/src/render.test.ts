import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runBrief } from "../../forecast/src/index.ts";
import { renderForecast, renderPlan } from "./render.ts";

describe("demo screen", () => {
  it("prints the label next to an assumed spend", () => {
    const html = renderForecast(runBrief({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 }));
    assert.equal(html.includes("10 000 ₽"), true);
    assert.equal(html.includes(">Допущение<"), true);
    assert.match(html, /10 000 ₽[\s\S]{0,80}Допущение/);
    assert.equal(html.includes("Показать на экранах"), true);
    const chosen = renderForecast(runBrief({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 }), "do_not_spend");
    assert.equal(chosen.includes("Сейчас на экранах"), true);
    assert.match(chosen, /Не тратить[\s\S]*Сейчас на экранах/);
  });

  it("prints the benchmark label next to the Moscow price-list row", () => {
    const html = renderForecast(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        twogis: { city: "moscow", priceGroup: 5 },
      }),
    );
    assert.match(html, /7 637,50 ₽[\s\S]{0,120}Бенчмарк/);
    assert.equal(html.includes(">Допущение<"), true);
  });

  it("keeps a recorded week beside the plan and leaves the weeks unchanged", () => {
    const html = renderPlan(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 2_000, calls: 3 },
      }),
      "test_one_channel",
    );
    assert.match(html, /week-beside[\s\S]*Факт[\s\S]*2 000 ₽ и 3 звонков за неделю/);
    assert.equal(html.includes("Предел потерь и диапазон звонков — в задачах выше."), true);
    assert.match(html, /10 000 ₽/);
    assert.match(html, /6–34/);
    const copied = html.split('class="plan-sheet"')[1] ?? "";
    assert.equal(copied.includes("2 000 ₽ и 3 звонков"), false);
  });

  it("keeps every recorded week beside the plan", () => {
    const html = renderPlan(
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
    assert.equal(html.includes("2 000 ₽ и 3 звонков за неделю."), true);
    assert.equal(html.includes("1 500 ₽ и 1 звонков за неделю."), true);
    assert.match(html, /10 000 ₽/);
    assert.match(html, /6–34/);
    assert.equal(html.includes("2 000 ₽ в пределах потолка 10 000 ₽. 3 звонков ниже диапазона 6–34."), true);
    assert.equal(html.includes("1 500 ₽ в пределах потолка 10 000 ₽. 1 звонков ниже диапазона 6–34."), true);
    assert.equal(html.includes("3 500"), false);
    const named = renderPlan(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 1_500, calls: 1, planWeek: 2 },
      }),
      "test_one_channel",
    );
    assert.equal(named.includes("Неделя 2. «2ГИС»: 1 500 ₽ и 1 звонков за неделю."), true);
    assert.equal(named.includes("1 500 ₽ в пределах потолка 10 000 ₽. 1 звонков ниже диапазона 6–34."), true);
    const sourced = renderPlan(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCount: { channel: "twogis", spendRub: 2_000, calls: 8, planWeek: 1, callSource: "map" },
      }),
      "test_one_channel",
    );
    assert.equal(sourced.includes("Неделя 1. «2ГИС»: 2 000 ₽ и 8 звонков за неделю. Источник: карта."), true);
    assert.equal((sourced.split('class="plan-sheet"')[1] ?? "").includes("Источник: карта"), false);
    const namedSheet = named.split('class="plan-sheet"')[1] ?? "";
    assert.equal(namedSheet.includes("Неделя 2. «2ГИС»"), false);
    const copied = html.split('class="plan-sheet"')[1] ?? "";
    assert.equal(copied.includes("2 000"), false);
    assert.equal(copied.includes("1 500"), false);
    assert.equal(copied.includes("в пределах потолка"), false);
  });

  it("puts a named record inside that plan week and leaves an unnamed one under the list", () => {
    const html = renderPlan(
      runBrief({
        category: "optics",
        monthlyBudgetRub: 100_000,
        horizonWeeks: 8,
        weekCounts: [
          { channel: "twogis", spendRub: 2_000, calls: 3 },
          { channel: "twogis", spendRub: 1_500, calls: 1, planWeek: 2 },
          { channel: "twogis", spendRub: 500, calls: 1, planWeek: 9 },
        ],
      }),
      "test_one_channel",
    );
    const items = [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((match) => match[1] ?? "");
    assert.equal(items.length, 4);
    assert.equal(items[0]?.includes("Запустить только"), true);
    assert.equal(items[0]?.includes("2 000"), false);
    assert.equal(items[1]?.includes("Записывать фактические звонки"), true);
    assert.equal(items[1]?.includes("Неделя 2. «2ГИС»: 1 500 ₽ и 1 звонков за неделю."), true);
    assert.equal(items[1]?.includes('data-drop-week="1"'), true);
    const tail = html.split("</ol>")[1]?.split('class="plan-sheet"')[0] ?? "";
    assert.equal(tail.includes("2 000 ₽ и 3 звонков за неделю."), true);
    assert.equal(tail.includes("Неделя 9. «2ГИС»: 500 ₽ и 1 звонков за неделю."), true);
    assert.equal(tail.includes("Предел потерь и диапазон звонков — в задачах выше."), true);
    assert.equal((html.split('class="plan-sheet"')[1] ?? "").includes("1 500"), false);
    assert.match(html, /10 000 ₽/);
    assert.match(html, /6–34/);
  });

  it("plans only the chosen scenario", () => {
    const forecast = runBrief({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 });
    const html = renderPlan(forecast, "do_not_spend");
    assert.equal(html.includes("не запускать"), true);
    assert.equal(html.includes("10 000"), false);
  });
});
