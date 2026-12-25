import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  marketOtherCompare,
  marketSiteCompare,
  marketSkuMove,
  marketWeekDecision,
  marketWeekFacts,
  marketWeekReadings,
  runMarketBrief,
  skuRemainder,
  withoutMarketWeek,
} from "./market.ts";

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

  it("reads a recorded week beside the named promo and leaves the remainder unchanged", () => {
    const brief = {
      marketplace: "wildberries" as const,
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      sku: {
        name: "Кружка",
        priceRub: 1_000,
        commissionRub: 250,
        logisticsRub: 80,
        costRub: 300,
        promoRub: 200,
      },
      weekCounts: [{ orders: 12, commissionRub: 3_000, promoRub: 2_400 }],
    };
    assert.equal(skuRemainder(brief.sku), 170);
    assert.equal(marketWeekFacts(brief)[0]?.text, "За неделю: заказы: 12, комиссия 3 000 ₽, продвижение 2 400 ₽.");
    assert.equal(
      marketWeekReadings(brief)[0]?.text,
      "Названное продвижение с продажи 200 ₽. Остаток с продажи остаётся 170 ₽. Запись недели остаток и новый прогноз прибыли не считает.",
    );
    assert.equal(marketWeekDecision(brief, "keep_promo")?.text, "Названную ставку оставляем. Остаток с продажи запись не двигает.");
    assert.equal(runMarketBrief(brief).remainderRub, 170);
  });

  it("does not invent a remainder when the week is recorded and the commission is empty", () => {
    const brief = {
      marketplace: "ozon" as const,
      monthlyBudgetRub: 40_000,
      horizonWeeks: 6,
      sku: { name: "Набор", priceRub: 900 },
      weekCounts: [{ orders: 4 }],
    };
    assert.equal(marketWeekReadings(brief)[0]?.text.includes("Среднюю комиссию не подставляем"), true);
    assert.equal(marketWeekDecision(brief, "do_not_promote")?.text, "Остаток не назван. Среднюю комиссию не подставляем.");
    assert.equal(runMarketBrief(brief).remainderRub, null);
  });

  it("keeps a second product and an own-site remainder only from named sums", () => {
    const brief = {
      marketplace: "wildberries" as const,
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
      moreSkus: [{ name: "Тарелка", priceRub: 800, commissionRub: 200, logisticsRub: 70, costRub: 250, promoRub: 100 }],
      ownSite: { name: "Свой сайт", priceRub: 1_000, commissionRub: 30, logisticsRub: 90, costRub: 300, promoRub: 50 },
      weekCounts: [{ orders: 2 }],
    };
    assert.equal(skuRemainder(brief.moreSkus[0]), 180);
    assert.equal(marketSiteCompare(brief).includes("530 ₽"), true);
    assert.equal(withoutMarketWeek(brief, 0).weekCounts, undefined);
    assert.equal(runMarketBrief(brief).remainderRub, 170);
  });

  it("reads a move for each named product and compares a second marketplace only from named sums", () => {
    const plate = { name: "Тарелка", priceRub: 800, commissionRub: 200, logisticsRub: 70, costRub: 250, promoRub: 100 };
    const losing = { name: "Ваза", priceRub: 500, commissionRub: 200, logisticsRub: 80, costRub: 250, promoRub: 100 };
    const brief = {
      marketplace: "wildberries" as const,
      monthlyBudgetRub: 80_000,
      horizonWeeks: 8,
      sku: { name: "Кружка", priceRub: 1_000, commissionRub: 250, logisticsRub: 80, costRub: 300, promoRub: 200 },
      moreSkus: [plate, losing],
      otherPlace: {
        marketplace: "ozon" as const,
        sku: { name: "Кружка", priceRub: 1_000, commissionRub: 300, logisticsRub: 90, costRub: 300, promoRub: 150 },
      },
    };
    assert.equal(marketSkuMove(plate).id, "keep_promo");
    assert.equal(marketSkuMove(losing).id, "cut_promo");
    assert.equal(marketSkuMove({ name: "Набор", priceRub: 900 }).remainderRub, null);
    assert.equal(marketOtherCompare(brief).includes("160 ₽"), true);
    assert.equal(marketOtherCompare({ ...brief, otherPlace: { marketplace: "ozon", sku: { name: "Кружка" } } }).includes("появляется, только когда"), true);
    assert.equal(runMarketBrief(brief).remainderRub, 170);
  });
});
