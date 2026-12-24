import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { planFor, runBrief } from "../../forecast/src/index.ts";
import { briefFromForm, channelChoices, weekCountFromFields } from "./form.ts";
import type { BriefFormValues } from "./form.ts";
import { renderForecast, renderPlan } from "./render.ts";

function values(overrides: Partial<BriefFormValues> = {}): BriefFormValues {
  return {
    category: "optics",
    monthlyBudgetRub: "100000",
    horizonWeeks: "8",
    priceGroup: "",
    currentChannel: "",
    currentSpendRub: "",
    currentCalls: "",
    cabinetPriceRub: "",
    cabinetTermDays: "",
    ...overrides,
  };
}

describe("brief form", () => {
  it("omits the optional facts when the fields are empty", () => {
    assert.deepEqual(briefFromForm(values()), {
      category: "optics",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
    });
  });

  it("keeps a counted current spend as a fact and does not raise it in the plan", () => {
    const brief = briefFromForm(
      values({ currentChannel: "yandex_direct", currentSpendRub: "25000", currentCalls: "12" }),
    );
    const html = renderForecast(runBrief(brief));
    assert.match(html, /25 000 ₽[\s\S]{0,40}Факт/);
    assert.match(html, /12 звонков/);
    assert.match(html, />Факт</);
    const plan = renderPlan(runBrief(brief), "hold");
    assert.equal(plan.includes("не увеличивать"), true);
    assert.equal(plan.includes("25 000 ₽"), true);
  });

  it("records zero counted calls as a fact", () => {
    const brief = briefFromForm(
      values({ currentChannel: "yandex_direct", currentSpendRub: "25000", currentCalls: "0" }),
    );
    assert.equal(brief.currentChannels?.[0]?.callsPerMonth, 0);
    assert.match(renderForecast(runBrief(brief)), /0 звонков/);
    assert.match(renderForecast(runBrief(brief)), />Факт</);
  });

  it("does not invent calls when the owner left the count empty", () => {
    const brief = briefFromForm(values({ currentChannel: "yandex_direct", currentSpendRub: "25000" }));
    assert.equal(brief.currentChannels?.[0]?.callsPerMonth, undefined);
    const html = renderForecast(runBrief(brief));
    assert.match(html, /25 000 ₽[\s\S]{0,80}Допущение/);
    assert.equal(html.includes("Звонки здесь не считаем."), true);
  });

  it("keeps a cabinet quote as a full-term fact and does not forecast calls", () => {
    const brief = briefFromForm(values({ cabinetPriceRub: "11400", cabinetTermDays: "90" }));
    assert.deepEqual(brief.mapsCabinet, { priceRub: 11_400, termDays: 90 });
    const html = renderForecast(runBrief(brief));
    assert.match(html, /11 400 ₽[\s\S]{0,40}Факт/);
    assert.equal(html.includes("Звонки здесь не считаем."), true);
    assert.equal(html.includes("3 000 ₽ за"), false);
    const plan = planFor(runBrief(brief), "maps_cabinet");
    assert.equal(plan.weeks.length, 1);
    assert.equal(plan.weeks[0]?.text.includes("11 400 ₽"), true);
    assert.equal(plan.weeks[0]?.text.includes("прогноз звонков не строится"), true);
  });

  it("asks for both pieces of a current spend and both pieces of a cabinet quote", () => {
    assert.throws(() => briefFromForm(values({ currentSpendRub: "25000" })), /канал и сумма/);
    assert.throws(() => briefFromForm(values({ cabinetPriceRub: "11400" })), /90, 180 или 360/);
    assert.throws(() => briefFromForm(values({ cabinetTermDays: "90" })), /90, 180 или 360/);
    assert.throws(() => briefFromForm(values({ city: "kazan", priceGroup: "5" })), /только для Москвы/);
  });

  it("keeps an empty week blank and keeps a typed zero", () => {
    assert.equal(weekCountFromFields({ channel: "twogis", spend: "", calls: "" }), undefined);
    assert.deepEqual(weekCountFromFields({ channel: "twogis", spend: "0", calls: "0" }), {
      channel: "twogis",
      spendRub: 0,
      calls: 0,
    });
    assert.deepEqual(weekCountFromFields({ channel: "twogis", spend: "2000", calls: "" }), {
      channel: "twogis",
      spendRub: 2000,
    });
    assert.throws(() => weekCountFromFields({ channel: "twogis", spend: "10.5", calls: "" }), /целое число/);
    assert.deepEqual(weekCountFromFields({ channel: "twogis", spend: "1500", calls: "1", planWeek: "" }), {
      channel: "twogis",
      spendRub: 1500,
      calls: 1,
    });
    assert.deepEqual(weekCountFromFields({ channel: "twogis", spend: "1500", calls: "1", planWeek: "2" }), {
      channel: "twogis",
      spendRub: 1500,
      calls: 1,
      planWeek: 2,
    });
    assert.equal(weekCountFromFields({ channel: "twogis", spend: "", calls: "", planWeek: "2" }), undefined);
    assert.throws(() => weekCountFromFields({ channel: "twogis", spend: "1", calls: "", planWeek: "0" }), /от 1/);
    assert.deepEqual(weekCountFromFields({ channel: "twogis", spend: "2000", calls: "8", callSource: "" }), {
      channel: "twogis",
      spendRub: 2000,
      calls: 8,
    });
    assert.deepEqual(weekCountFromFields({ channel: "twogis", spend: "2000", calls: "8", callSource: "map" }), {
      channel: "twogis",
      spendRub: 2000,
      calls: 8,
      callSource: "map",
    });
    assert.equal(weekCountFromFields({ channel: "twogis", spend: "", calls: "", callSource: "map" }), undefined);
    assert.throws(
      () => weekCountFromFields({ channel: "twogis", spend: "2000", calls: "8", callSource: "billboard" }),
      /карта, поиск, вывеска или повторный/,
    );
  });

  it("offers Avito only for autoservice", () => {
    assert.equal(
      channelChoices("optics").some((choice) => choice.key === "avito"),
      false,
    );
    assert.equal(
      channelChoices("autoservice").some((choice) => choice.key === "avito"),
      true,
    );
  });
});
