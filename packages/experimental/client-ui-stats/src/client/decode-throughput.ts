/** Output-token throughput from the timing windows one step measured. */

import { isNumber } from './stats-usage.ts'

/**
 * Fastest decode a streamed response produces. A window implying a higher rate is a provider that
 * delivered its response as one batch at the end of the step: the window is the delivery burst, not
 * generation time. Measurement invariant, not a deployment tunable — every serving stack used as a
 * provider decodes below this rate.
 */
const MAX_PLAUSIBLE_TPS = 2_000

/** Output tokens per second over one measured window. */
function tokensPerSecond(tokens: number, windowMs: number): number {
  return tokens / (windowMs / 1_000)
}

/**
 * Read one step's output throughput from its measured timing windows.
 *
 * A batched delivery leaves a decode window of milliseconds for thousands of tokens, so dividing
 * tokens by it reports how fast the client received a finished response, not how fast the model
 * generated it. Such a window is dropped in favour of the model window (step start to completed
 * response), which is the time the tokens took.
 * @param decodeMs - First response token to completed response, in ms; null when unmeasured.
 * @param outputTokens - Provider-reported completion tokens; null when unmeasured.
 * @param modelMs - Step start to completed response, in ms; null when unmeasured.
 * @returns Output tokens per second, or null when no window measures the tokens.
 */
export function outputThroughput(
  decodeMs: number | null,
  outputTokens: number | null,
  modelMs: number | null,
): number | null {
  if (!isNumber(outputTokens) || outputTokens <= 0) return null
  if (isNumber(decodeMs) && decodeMs > 0) {
    const tps = tokensPerSecond(outputTokens, decodeMs)
    if (tps <= MAX_PLAUSIBLE_TPS) return tps
  }
  if (isNumber(modelMs) && modelMs > 0) return tokensPerSecond(outputTokens, modelMs)
  return null
}
