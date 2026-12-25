import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SKILL_CATALOG, skillsByStatus } from "./skills.ts";

const SCREENS = new Set(["/profile", "/demo", "/advisor", "/report", "/analytics", "/competitors", "/content"]);

describe("skill catalog", () => {
  it("opens the current wave on screens that already show the calculation", () => {
    const ready = skillsByStatus("ready");
    assert.deepEqual(
      ready.map((skill) => skill.id),
      ["owner-context", "evidence", "week-sheet", "channel-floors", "card-checklist", "ads-marking", "reviews", "explain-words", "owner-facts", "cabinet-read"],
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
    assert.deepEqual(
      ready.filter((skill) => skill.wave === 4).map((skill) => [skill.id, skill.links[0]?.path, skill.links[0]?.hash]),
      [["cabinet-read", "/analytics", "read"]],
    );
    for (const skill of ready) {
      assert.equal(skill.links.length > 0, true, skill.id);
      assert.equal(skill.corridorLinks.length > 0, true, skill.id);
      for (const link of skill.links) {
        assert.equal(SCREENS.has(link.path), true, link.path);
      }
      for (const link of skill.corridorLinks) {
        assert.equal(["/start", "/now", "/moves", "/plan", "/week"].includes(link.path), true, link.path);
      }
    }
  });

  it("marks the text wave as drafts that open the content screen", () => {
    const drafts = skillsByStatus("draft");
    assert.deepEqual(
      drafts.map((skill) => [skill.id, skill.wave, skill.links[0]?.path, skill.links[0]?.hash]),
      [
        ["local-copy", 5, "/content", "draft"],
        ["social-local", 5, "/content", "post"],
        ["card-profile", 5, "/content", "place"],
      ],
    );
    for (const skill of drafts) {
      assert.equal(skill.links.length, 1, skill.id);
      assert.equal(skill.corridorLinks[0]?.path, "/plan");
      assert.equal(/ROMI/i.test(skill.title + skill.note), false);
    }
  });

  it("leaves the catalog without a following wave name", () => {
    assert.deepEqual(skillsByStatus("next"), []);
    assert.equal(SKILL_CATALOG.some((skill) => skill.title.includes("YCLIENTS")), false);
    assert.equal(SKILL_CATALOG.some((skill) => /ROMI/i.test(skill.title + skill.note)), false);
  });
});
