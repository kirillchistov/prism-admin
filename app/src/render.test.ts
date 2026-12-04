import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runBrief } from "../../forecast/src/index.ts";
import { renderForecast, renderPlan } from "./render.ts";

describe("demo screen", () => {
  it("prints the label next to an assumed spend", () => {
    const html = renderForecast(runBrief({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 }));
    assert.equal(html.includes("10 000 ₽"), true);
    assert.equal(html.includes("допущение, не замер"), true);
    assert.match(html, /10 000 ₽[\s\S]{0,80}допущение, не замер/);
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
    assert.match(html, /7 637,50 ₽[\s\S]{0,120}бенчмарк/);
    assert.equal(html.includes("допущение, не замер"), true);
  });

  it("plans only the chosen scenario", () => {
    const forecast = runBrief({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 });
    const html = renderPlan(forecast, "do_not_spend");
    assert.equal(html.includes("не запускать"), true);
    assert.equal(html.includes("10 000"), false);
  });
});
