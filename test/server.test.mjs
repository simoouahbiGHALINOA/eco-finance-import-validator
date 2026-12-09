import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../dist/server.js";
import { validateActivityBatch } from "../dist/validator.js";

const goodActivity = {
  eventId: "sample-001",
  portfolioId: "sample-portfolio",
  activityType: "cash_credit",
  effectiveDate: "2026-05-04",
  currency: "USD",
  amountMinor: 25_000
};

test("validates rows, normalizes identifiers, and reports row numbers", () => {
  const result = validateActivityBatch([
    { ...goodActivity, eventId: " sample-001 ", portfolioId: " sample-portfolio " },
    { ...goodActivity, eventId: "sample-002", effectiveDate: "2026-02-30" },
    { ...goodActivity, eventId: "sample-001" }
  ]);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].activity.eventId, "sample-001");
  assert.deepEqual(result.rejected.map((row) => row.row), [2, 3]);
  assert.match(result.rejected[1].errors.join(" "), /duplicated/);
});

test("rejects unknown fields, negative values, bad currency, and non-array input", () => {
  const result = validateActivityBatch([
    { ...goodActivity, amountMinor: -1 },
    { ...goodActivity, currency: "usd", apiKey: "not-accepted" }
  ]);
  assert.equal(result.accepted.length, 0);
  assert.match(result.rejected[0].errors.join(" "), /non-negative/);
  assert.match(result.rejected[1].errors.join(" "), /exactly the documented/);
  assert.throws(() => validateActivityBatch({ ...goodActivity }), /must be an array/);
});

test("reports holes in a sparse array instead of silently skipping them", () => {
  const sparse = [];
  sparse.length = 2;
  sparse[1] = goodActivity;
  const result = validateActivityBatch(sparse);
  assert.deepEqual(result.rejected, [{ row: 1, errors: ["row must be an object"] }]);
  assert.equal(result.accepted[0].row, 2);
});

test("HTTP endpoint returns synthetic validation results", async (t) => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/portfolio-activity/import`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify([goodActivity])
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.synthetic, true);
  assert.equal(result.accepted.length, 1);
});
