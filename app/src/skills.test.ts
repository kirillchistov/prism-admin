import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SKILL_CATALOG, skillsByStatus } from "./skills.ts";

const SCREENS = new Set(["/profile", "/demo", "/advisor", "/report", "/analytics", "/competitors", "/content"]);

describe("skill catalog", () => {
  it("opens the current wave on screens that already show the calculation", () => {
    const ready = skillsByStatus("ready");
    assert.deepEqual(
      ready.map((skill) => skill.id),
      ["owner-context", "evidence", "week-sheet", "channel-floors", "card-checklist", "ads-marking", "reviews", "explain-words", "owner-facts"],
    );
    assert.deepEqual(
      ready.filter((skill) => skill.wave === 0).flatMap((skill) => skill.links.map((link) => link.path)),
      ["/profile", "/demo", "/advisor", "/report", "/analytics"],
    );
    assert.deepEqual(
      ready.filter((skill) => skill.wave === 1).map((skill) => [skill.id, skill.links[0]?.path, skill.links[0]?.hash]),
      [
        ["card-checklist", "/competitors", "card"],
        ["ads-marking", "/content", "marking"],
        ["reviews", "/competitors", "review"],
      ],
    );
    assert.deepEqual(
      ready.filter((skill) => skill.wave === 2).map((skill) => [skill.id, skill.links[0]?.path, skill.links[0]?.hash]),
      [["explain-words", "/advisor", "explain"]],
    );
    assert.deepEqual(
      ready.filter((skill) => skill.wave === 3).map((skill) => [skill.id, skill.links[0]?.path, skill.links[0]?.hash]),
      [["owner-facts", "/analytics", "export"]],
    );
    for (const skill of ready) {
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
      ["Чтение кабинетов"],
    );
    for (const skill of next) {
      assert.equal(skill.wave, 4);
      assert.deepEqual(skill.links, []);
    }
    assert.equal(SKILL_CATALOG.some((skill) => skill.title.includes("YCLIENTS")), false);
    assert.equal(SKILL_CATALOG.some((skill) => /ROMI/i.test(skill.title + skill.note)), false);
  });
});
