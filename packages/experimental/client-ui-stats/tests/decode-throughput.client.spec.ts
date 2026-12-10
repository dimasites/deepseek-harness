import { describe, expect, it } from 'vitest'
import { outputThroughput } from '../src/client/decode-throughput.ts'

describe('output throughput', () => {
  it('reads a decode window that a streamed response measured', () => {
    expect(outputThroughput(5_000, 150, 20_000)).toBe(30)
  })

  it('keeps a decode window at the fastest plausible decode rate', () => {
    // 2_000 tokens in one second is the accepted ceiling.
    expect(outputThroughput(1_000, 2_000, 60_000)).toBe(2_000)
  })

  it('drops a decode window above the fastest plausible decode rate', () => {
    // 2_002 tokens per second: no model decodes that fast on this harness.
    expect(outputThroughput(999, 2_000, 60_000)).toBe(2_000 / 60)
  })

  it('drops a decode window shorter than any model decodes and reads the model window', () => {
    // 169 output tokens delivered in 30 ms: the provider delivered one batch at the end of the step.
    expect(outputThroughput(30, 169, 17_910)).toBe(169 / 17.91)
  })

  it('reads the model window when the response carries no first-token time', () => {
    expect(outputThroughput(null, 100, 10_000)).toBe(10)
  })

  it('returns null without tokens, without any window, with a zero window, or a non-finite token count', () => {
    expect(outputThroughput(5_000, null, 20_000)).toBeNull()
    expect(outputThroughput(5_000, 0, 20_000)).toBeNull()
    expect(outputThroughput(5_000, Number.POSITIVE_INFINITY, 20_000)).toBeNull()
    expect(outputThroughput(null, 100, null)).toBeNull()
    expect(outputThroughput(null, 100, 0)).toBeNull()
    expect(outputThroughput(-1, 100, -5)).toBeNull()
  })
})
