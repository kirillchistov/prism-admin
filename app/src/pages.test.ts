import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { renderDocument } from "./pages.ts";
import { APP_ROUTES } from "./routes.ts";

const paths = ["/", ...APP_ROUTES.map((route) => route.path)];

describe("landing and demo shell", () => {
  it("keeps the old claims off every screen", () => {
    for (const path of paths) {
      const html = renderDocument(path).replaceAll("не ROMI", "");
      assert.equal(html.includes("775 000"), false, path);
      assert.equal(html.includes("327%"), false, path);
      assert.equal(html.includes("9 900"), false, path);
      assert.equal(html.includes("24 900"), false, path);
      assert.equal(html.includes("Войти"), false, path);
      assert.equal(html.includes("Атлант"), false, path);
      assert.equal(/ROI/i.test(html), false, path);
    }
  });

  it("sends the landing into the brief and shows the sample test with its label", () => {
    const landing = renderDocument("/");
    assert.equal(landing.includes('href="/demo"'), true);
    assert.equal(landing.includes("звонки"), true);
    const dashboard = renderDocument("/dashboard");
    assert.match(dashboard, /10 000 ₽/);
    assert.equal(dashboard.includes("допущение, не замер"), true);
    assert.equal(dashboard.includes("Заработано"), false);
  });

  it("keeps the brief fields and refuses ad copy", () => {
    const demo = renderDocument("/demo");
    assert.equal(demo.includes('name="cabinetPriceRub"'), true);
    assert.equal(demo.includes('name="currentSpendRub"'), true);
    const content = renderDocument("/content");
    assert.equal(content.includes("не готовит"), true);
    assert.equal(content.includes("Заголовок"), false);
  });

  it("opens every former section", () => {
    for (const route of APP_ROUTES) {
      const html = renderDocument(route.path);
      assert.equal(html.includes(`>${route.label}<`), true, route.path);
      assert.equal(html.includes("<h1>"), true, route.path);
    }
  });
});
