import { describe, expect, it } from 'vitest'
import { SOS_CARD, repeatsLastCard } from './sos'

describe('repeatsLastCard', () => {
  const list = [
    { conv: 'd:a', ts: 1, sos: SOS_CARD.ASKED_US },
    { conv: 'd:a', ts: 2 },
    { conv: 'd:b', ts: 3, sos: SOS_CARD.WE_YES },
  ]

  it('is true for the step the newest card of the conversation already shows', () => {
    expect(repeatsLastCard(list, 'd:a', SOS_CARD.ASKED_US)).toBe(true)
  })

  it('is false for another step, another conversation or no card yet', () => {
    expect(repeatsLastCard(list, 'd:a', SOS_CARD.WE_YES)).toBe(false)
    expect(repeatsLastCard(list, 'd:b', SOS_CARD.ASKED_US)).toBe(false)
    expect(repeatsLastCard([], 'd:a', SOS_CARD.ASKED_US)).toBe(false)
  })

  it('lets a step come again after another one in between', () => {
    const again = [...list, { conv: 'd:a', ts: 4, sos: SOS_CARD.WE_NO }]
    expect(repeatsLastCard(again, 'd:a', SOS_CARD.ASKED_US)).toBe(false)
  })
})
