import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { runMarketBrief, skuRemainder } from "./market.ts";

describe("marketplace remainder", () => {
  it("keeps an empty commission out of the remainder", () => {
    const forecast = runMarketBrief({
      marketplace: "wildberries",
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      sku: { name: "Кружка", priceRub: 1_000, logisticsRub: 80, costRub: 300, promoRub: 200 },
    });
    assert.equal(forecast.remainderRub, null);
    assert.equal(forecast.missing.includes("комиссия"), true);
    assert.equal(forecast.scenarios.some((item) => item.id === "keep_promo"), false);
    assert.equal(forecast.scenarios[0]?.id, "do_not_promote");
  });

  it("keeps a named promo when the named remainder stays non-negative", () => {
    const sku = {
      name: "Кружка",
      priceRub: 1_000,
      commissionRub: 250,
      logisticsRub: 80,
      costRub: 300,
      promoRub: 200,
    };
    assert.equal(skuRemainder(sku), 170);
    const forecast = runMarketBrief({
      marketplace: "ozon",
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      sku,
    });
    const keep = forecast.scenarios.find((item) => item.id === "keep_promo");
    assert.equal(keep?.spendRub, 200);
    assert.equal(keep?.remainderRub, 170);
    assert.equal(forecast.scenarios.some((item) => item.id === "cut_promo"), false);
  });

  it("cuts promo when named amounts already put the sale below zero", () => {
    const forecast = runMarketBrief({
      marketplace: "yandex_market",
      monthlyBudgetRub: 50_000,
      horizonWeeks: 6,
      sku: {
        name: "Набор",
        priceRub: 500,
        commissionRub: 200,
        logisticsRub: 150,
        costRub: 200,
        promoRub: 80,
      },
    });
    assert.equal(forecast.remainderRub, -130);
    assert.equal(forecast.scenarios.some((item) => item.id === "cut_promo"), true);
    assert.equal(forecast.scenarios.some((item) => item.id === "keep_promo"), false);
  });
});
