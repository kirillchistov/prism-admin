import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { decodeFunnel, scenarioBuiltEvent } from "./funnel.ts";

describe("local scenario event", () => {
  it("keeps the first time the owner reached a move and asks for no contact", () => {
    assert.equal(decodeFunnel(null), null);
    assert.equal(decodeFunnel("{"), null);
    assert.deepEqual(scenarioBuiltEvent(10, null), { scenarioBuiltAt: 10 });
    assert.deepEqual(scenarioBuiltEvent(20, { scenarioBuiltAt: 10 }), { scenarioBuiltAt: 10 });
    assert.deepEqual(decodeFunnel(JSON.stringify({ scenarioBuiltAt: 10 })), { scenarioBuiltAt: 10 });
  });
});
