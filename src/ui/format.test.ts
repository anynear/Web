import { describe, expect, it } from 'vitest'
import { seekTarget } from './format'

describe('seekTarget', () => {
  it('leads into the recording and never quite to its end', () => {
    expect(seekTarget(-0.2, 10_000)).toBe(0)
    expect(seekTarget(0.5, 10_000)).toBe(5_000)
    expect(seekTarget(1.5, 10_000)).toBe(9_700)
    expect(seekTarget(1, 200)).toBe(0)
  })
})
