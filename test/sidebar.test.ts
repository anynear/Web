import { describe, expect, it } from 'vitest'
import { groupConvs, neighbour, parseCollapsed, switchHits } from '../src/core/sidebar'

const conv = (name: string, kind: 'circle' | 'person', unread = 0) => ({ key: `${kind}:${name}`, name, kind, unread })

describe('groupConvs', () => {
  it('puts conversations with something new on top, each conversation once', () => {
    const g = groupConvs([conv('Verein', 'circle'), conv('Lena', 'person', 2), conv('Familie', 'circle', 1), conv('Jonas', 'person')])
    expect(g.unread.map((e) => e.name)).toEqual(['Lena', 'Familie'])
    expect(g.circles.map((e) => e.name)).toEqual(['Verein'])
    expect(g.direct.map((e) => e.name)).toEqual(['Jonas'])
  })

  it('sorts circles by name and keeps the order of direct conversations', () => {
    const g = groupConvs([conv('Verein', 'circle'), conv('Mira', 'person'), conv('Familie', 'circle'), conv('Jonas', 'person')])
    expect(g.circles.map((e) => e.name)).toEqual(['Familie', 'Verein'])
    expect(g.direct.map((e) => e.name)).toEqual(['Mira', 'Jonas'])
  })
})

describe('switchHits', () => {
  const items = [conv('Nachbarschaft', 'circle'), conv('Anna Bach', 'person'), conv('Hannah', 'person'), conv('Bauverein', 'circle')]

  it('shows the first ones without a query', () => {
    expect(switchHits(items, '  ', 2).map((e) => e.name)).toEqual(['Nachbarschaft', 'Anna Bach'])
  })

  it('prefers names and words that start with the query', () => {
    expect(switchHits(items, 'ba').map((e) => e.name)).toEqual(['Anna Bach', 'Bauverein', 'Nachbarschaft'])
    expect(switchHits(items, 'ann').map((e) => e.name)).toEqual(['Anna Bach', 'Hannah'])
  })

  it('finds nothing for an unknown name', () => {
    expect(switchHits(items, 'xyz')).toEqual([])
  })
})

describe('parseCollapsed', () => {
  it('keeps known sections only', () => {
    expect(parseCollapsed('circles,favorites,files')).toEqual(['circles', 'files'])
    expect(parseCollapsed(null)).toEqual([])
  })
})

describe('neighbour', () => {
  const order = ['a', 'b', 'c']

  it('steps to the next and the previous conversation and stops at the ends', () => {
    expect(neighbour(order, 'a', 1)).toBe('b')
    expect(neighbour(order, 'b', -1)).toBe('a')
    expect(neighbour(order, 'c', 1)).toBeNull()
    expect(neighbour(order, 'a', -1)).toBeNull()
  })

  it('starts at the first or the last one when nothing in the list is open', () => {
    expect(neighbour(order, null, 1)).toBe('a')
    expect(neighbour(order, 'x', -1)).toBe('c')
    expect(neighbour([], null, 1)).toBeNull()
  })
})
