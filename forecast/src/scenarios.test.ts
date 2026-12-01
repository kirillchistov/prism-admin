import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CHANNELS, MEDICAL_AD_WARNING } from "./channels.ts";
import { buildLocalForecast, channelKeysFor, forecastKeys } from "./scenarios.ts";
import { CHANNEL_KEYS } from "./types.ts";
import type { LocalBrief } from "./types.ts";

const BANNED = new Set(["romi", "attributedRevenue", "roi", "confidenceScore"]);

function ids(brief: LocalBrief) {
  return buildLocalForecast(brief).scenarios.map((scenario) => scenario.id);
}

describe("segment A contract", () => {
  it("keeps national media-mix channels out of the table", () => {
    assert.deepEqual(CHANNEL_KEYS, ["yandex_maps", "twogis", "vk_ads", "yandex_direct", "avito"]);
    assert.equal(
      CHANNELS.every(
        (channel) => channel.costPerCallRub.evidence.kind === "assumption" && channel.minimumSpendReason.length > 0,
      ),
      true,
    );
  });

  it("offers Avito only to autoservice", () => {
    assert.equal(channelKeysFor("autoservice").includes("avito"), true);
    for (const category of ["optics", "clinic", "fitness"] as const) {
      assert.equal(channelKeysFor(category).includes("avito"), false);
    }
  });

  it("spends the lowest readable floor and leaves the rest unspent", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    assert.deepEqual(
      forecast.scenarios.map((scenario) => scenario.id),
      ["do_not_spend", "test_one_channel"],
    );

    const eligible = CHANNELS.filter((channel) => channel.categories.includes("optics"));
    const floor = Math.min(...eligible.map((channel) => channel.minimumReadableSpendRub));
    const test = forecast.scenarios[1];
    assert.equal(test.spendRub, floor);
    assert.equal(test.unspentRub, 100_000 - floor);
    assert.equal(test.lossCeilingRub, floor);
    assert.equal(test.lines.length, 1);
    assert.equal(test.lines[0].channel, "yandex_maps");
    assert.equal(test.calls?.label.includes("допущение, не замер"), true);
    assert.equal(test.calls?.low, 6);
    assert.equal(test.calls?.high, 34);
    const keys = new Set(forecastKeys(forecast));
    for (const banned of BANNED) {
      assert.equal(keys.has(banned), false, banned);
    }
  });

  it("refuses a test below every channel floor", () => {
    const forecast = buildLocalForecast({ category: "optics", monthlyBudgetRub: 3_000, horizonWeeks: 8 });
    assert.deepEqual(
      forecast.scenarios.map((scenario) => scenario.id),
      ["do_not_spend"],
    );
    assert.equal(forecast.scenarios[0].lossCeilingRub, 0);
    assert.equal(forecast.scenarios[0].calls, null);
  });

  it("does not open a test inside a horizon shorter than four weeks", () => {
    assert.deepEqual(ids({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 2 }), ["do_not_spend"]);
  });

  it("puts the medical-ad warning on every clinic scenario only", () => {
    const clinic = buildLocalForecast({ category: "clinic", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    assert.equal(
      clinic.scenarios.every((scenario) => scenario.warnings.includes(MEDICAL_AD_WARNING)),
      true,
    );
    const optics = buildLocalForecast({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    assert.equal(
      optics.scenarios.some((scenario) => scenario.warnings.includes(MEDICAL_AD_WARNING)),
      false,
    );
  });

  it("keeps a counted history as fact and refuses to forecast spend without calls", () => {
    const withFacts = buildLocalForecast({
      category: "fitness",
      monthlyBudgetRub: 40_000,
      horizonWeeks: 8,
      currentChannels: [{ channel: "yandex_direct", monthlySpendRub: 25_000, callsPerMonth: 11 }],
    });
    const hold = withFacts.scenarios.find((scenario) => scenario.id === "hold");
    assert.equal(hold?.calls?.evidence.kind, "fact");
    assert.equal(hold?.calls?.label.includes("факт прошлого периода"), true);
    assert.equal(hold?.lossCeilingRub, 25_000);

    const withoutCalls = buildLocalForecast({
      category: "fitness",
      monthlyBudgetRub: 40_000,
      horizonWeeks: 8,
      currentChannels: [{ channel: "yandex_direct", monthlySpendRub: 25_000 }],
    });
    const blind = withoutCalls.scenarios.find((scenario) => scenario.id === "hold");
    assert.equal(blind?.calls, null);
    assert.equal(blind?.summary.includes("не строит по нему прогноз"), true);
  });

  it("does not add a partial total when one current channel has no call count", () => {
    const forecast = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 50_000,
      horizonWeeks: 8,
      currentChannels: [
        { channel: "yandex_maps", monthlySpendRub: 10_000, callsPerMonth: 4 },
        { channel: "yandex_direct", monthlySpendRub: 20_000 },
      ],
    });
    const hold = forecast.scenarios.find((scenario) => scenario.id === "hold");
    assert.equal(hold?.lines[0].calls?.low, 4);
    assert.equal(hold?.calls, null);
  });

  it("ignores a channel that does not belong to the category", () => {
    const forecast = buildLocalForecast({
      category: "optics",
      monthlyBudgetRub: 30_000,
      horizonWeeks: 8,
      currentChannels: [{ channel: "avito", monthlySpendRub: 12_000, callsPerMonth: 3 }],
    });
    assert.equal(
      forecast.scenarios.some((scenario) => scenario.id === "hold"),
      false,
    );
    assert.equal(
      forecast.scenarios[0].warnings.some((warning) => warning.includes("Авито")),
      true,
    );
  });

  it("rejects an unknown channel instead of skipping it", () => {
    assert.throws(
      () =>
        buildLocalForecast({
          category: "optics",
          monthlyBudgetRub: 30_000,
          horizonWeeks: 8,
          currentChannels: [{ channel: "tv" as "avito", monthlySpendRub: 10_000 }],
        }),
      /Неизвестный канал/,
    );
  });

  it("picks Avito for autoservice only because its assumed floor is the lowest", () => {
    const forecast = buildLocalForecast({ category: "autoservice", monthlyBudgetRub: 100_000, horizonWeeks: 8 });
    const test = forecast.scenarios.find((scenario) => scenario.id === "test_one_channel");
    const floors = channelKeysFor("autoservice").map(
      (key) => CHANNELS.find((channel) => channel.key === key)?.minimumReadableSpendRub ?? 0,
    );
    assert.equal(test?.lines[0].channel, "avito");
    assert.equal(test?.spendRub, Math.min(...floors));
  });
});
