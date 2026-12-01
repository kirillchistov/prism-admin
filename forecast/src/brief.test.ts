import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BRIEF_QUESTIONS, briefCoversEveryCategory, runBrief } from "./brief.ts";
import { buildLocalForecast } from "./scenarios.ts";
import { LOCAL_CATEGORIES } from "./types.ts";

describe("short brief", () => {
  it("asks only for fields the forecast reads", () => {
    const ids = BRIEF_QUESTIONS.map((question) => question.id);
    assert.deepEqual(ids, ["category", "monthlyBudgetRub", "horizonWeeks", "currentChannels", "mapsCabinet", "twogis"]);
    assert.deepEqual(
      BRIEF_QUESTIONS.filter((question) => question.required).map((question) => question.id),
      ["category", "monthlyBudgetRub", "horizonWeeks"],
    );
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(briefCoversEveryCategory(), true);
    assert.deepEqual(LOCAL_CATEGORIES.length, 4);
  });

  it("returns the same scenarios as the engine", () => {
    const answers = {
      category: "optics" as const,
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      twogis: { city: "moscow" as const, priceGroup: 5 as const },
    };
    assert.deepEqual(
      runBrief(answers).scenarios.map((scenario) => scenario.id),
      buildLocalForecast(answers).scenarios.map((scenario) => scenario.id),
    );
    assert.equal(runBrief(answers).scenarios[1]?.spendRub, 7_637.5);
  });

  it("rejects a brief the engine would reject", () => {
    assert.throws(
      () => runBrief({ category: "optics", monthlyBudgetRub: 100_000, horizonWeeks: 8, twogis: { city: "moscow", priceGroup: 9 as 1 } }),
      /от 1 до 5/,
    );
  });
});
