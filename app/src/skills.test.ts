import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SKILL_CATALOG, skillsByStatus } from "./skills.ts";

const SCREENS = new Set(["/profile", "/demo", "/advisor", "/report", "/analytics"]);

describe("skill catalog", () => {
  it("opens the current wave on screens that already show the calculation", () => {
    const ready = skillsByStatus("ready");
    assert.deepEqual(
      ready.map((skill) => skill.id),
      ["owner-context", "evidence", "week-sheet", "channel-floors"],
    );
    assert.deepEqual(ready.flatMap((skill) => skill.links.map((link) => link.path)), [
      "/profile",
      "/demo",
      "/advisor",
      "/report",
      "/analytics",
    ]);
    for (const skill of ready) {
      assert.equal(skill.wave, 0);
      assert.equal(skill.links.length > 0, true, skill.id);
      for (const link of skill.links) {
        assert.equal(SCREENS.has(link.path), true, link.path);
      }
    }
  });

  it("keeps the next wave as names without a screen", () => {
    const next = skillsByStatus("next");
    assert.deepEqual(
      next.map((skill) => skill.title),
      ["Карточка Яндекс Бизнеса и 2ГИС", "Маркировка рекламы", "Ответ на отзыв"],
    );
    for (const skill of next) {
      assert.equal(skill.wave, 1);
      assert.deepEqual(skill.links, []);
    }
    assert.equal(SKILL_CATALOG.some((skill) => skill.title.includes("YCLIENTS")), false);
    assert.equal(SKILL_CATALOG.some((skill) => /ROMI/i.test(skill.title + skill.note)), false);
  });
});