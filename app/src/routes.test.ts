import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { appHref, pageFromPath, readBase } from "./routes.ts";

describe("pages base", () => {
  it("keeps local links at the site root", () => {
    assert.equal(readBase(), "/");
    assert.equal(appHref("/demo", "/"), "/demo");
    assert.equal(appHref("/", "/"), "/");
    assert.equal(pageFromPath("/dashboard", "/"), "dashboard");
    assert.equal(pageFromPath("/start", "/"), "start");
    assert.equal(pageFromPath("/week", "/"), "week");
    assert.equal(pageFromPath("/shop/start", "/"), "shop-start");
    assert.equal(pageFromPath("/deal/week", "/"), "deal-week");
    assert.equal(pageFromPath("/", "/"), "landing");
  });

  it("prefixes the GitHub Pages repository path", () => {
    assert.equal(appHref("/demo", "/prism-admin/"), "/prism-admin/demo");
    assert.equal(appHref("/", "/prism-admin/"), "/prism-admin/");
    assert.equal(pageFromPath("/prism-admin/dashboard", "/prism-admin/"), "dashboard");
    assert.equal(pageFromPath("/prism-admin", "/prism-admin/"), "landing");
    assert.equal(pageFromPath("/prism-admin/", "/prism-admin/"), "landing");
  });
});
