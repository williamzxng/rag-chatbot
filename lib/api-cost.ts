// Standard USD list prices per million tokens, checked 11 December 2026.
// https://developers.openai.com/api/docs/models/gpt-5.4-mini
// https://developers.openai.com/api/docs/models/text-embedding-3-small
const mini = { input: 0.75, cachedInput: 0.075, output: 4.50 };
const responseRates = new Map([
  ["gpt-5.4-mini", mini],
  ["gpt-5.4-mini-2026-03-17", mini],
]);

type BillableResponse = {
  model: string;
  service_tier?: string | null;
  usage?: {
    input_tokens: number;
    input_tokens_details?: { cached_tokens: number } | null;
    output_tokens: number;
  } | null;
};

function isTokenCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function embeddingCostUsd(model: string, tokens: number | null) {
  if (model !== "text-embedding-3-small" || !isTokenCount(tokens)) return null;
  return tokens * 0.02 / 1_000_000;
}

export function responseCostUsd({ model, usage, service_tier }: BillableResponse) {
  const rate = responseRates.get(model);
  if (!rate || !usage || (service_tier != null && service_tier !== "default")) return null;
  const { input_tokens: input, output_tokens: output } = usage;
  const cached = usage.input_tokens_details?.cached_tokens;
  if (!isTokenCount(input) || !isTokenCount(output) || !isTokenCount(cached) || cached > input) return null;
  return ((input - cached) * rate.input + cached * rate.cachedInput + output * rate.output) / 1_000_000;
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 8,
});

export function formatUsd(cost: number | null | undefined) {
  return cost == null ? "unavailable" : usd.format(cost);
}
