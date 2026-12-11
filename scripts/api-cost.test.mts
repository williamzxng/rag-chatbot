import assert from "node:assert/strict";
import test from "node:test";
import { embeddingCostUsd, formatUsd, responseCostUsd } from "../lib/api-cost.ts";
import { sumReported } from "../lib/request-metrics.ts";

const sample = {
  model: "gpt-5.4-mini-2026-03-17",
  usage: { input_tokens: 1_000_000, input_tokens_details: { cached_tokens: 200_000 }, output_tokens: 100_000 },
};

test("charges cached tokens only at the cached rate and preserves sub-cent embedding costs", () => {
  assert.equal(responseCostUsd(sample), 1.065);
  assert.equal(responseCostUsd({ ...sample, model: "gpt-5.4-mini", service_tier: "default" }), 1.065);
  const embedding = embeddingCostUsd("text-embedding-3-small", 1);
  assert.equal(formatUsd(embedding), "$0.00000002");
  assert.equal(sumReported([embedding, 0]), embedding);
  assert.equal(formatUsd(0), "$0.00");
});

test("unpriced models, tiers and missing usage produce an unknown total", () => {
  assert.equal(responseCostUsd({ ...sample, model: "other-model" }), null);
  assert.equal(responseCostUsd({ ...sample, service_tier: "priority" }), null);
  assert.equal(responseCostUsd({ ...sample, usage: null }), null);
  assert.equal(responseCostUsd({ ...sample, usage: { input_tokens: 0, output_tokens: 0 } }), null);
  assert.equal(responseCostUsd({ ...sample, usage: { ...sample.usage, input_tokens: 1 } }), null);
  assert.equal(embeddingCostUsd("text-embedding-3-small", null), null);
  assert.equal(sumReported([0.1, null]), null);
});
