import { describe, expect, it } from 'vitest'
import { sideOfCircle, sideOfConv, sideOfPerson, validSide } from './sides'

const assign = new Map([
  ['c:wache', 'FW'],
  ['c:firma', 'AG'],
  ['p:kim', 'FW'],
])

describe('sides', () => {
  it('what is not assigned is private', () => {
    expect(sideOfCircle(assign, 'wache')).toBe('FW')
    expect(sideOfCircle(assign, 'familie')).toBe('')
  })
  it('a person follows where it was put, then contact, then its circles', () => {
    expect(sideOfPerson(assign, { id: 'kim', circles: ['familie'], contact: true }, 'kim')).toBe('FW')
    expect(sideOfPerson(assign, { id: 'bo', circles: ['wache'], contact: true }, 'bo')).toBe('')
    expect(sideOfPerson(assign, { id: 'bo', circles: ['wache'], contact: false }, 'bo')).toBe('FW')
    expect(sideOfPerson(assign, { id: 'bo', circles: ['wache', 'firma'], contact: false }, 'bo')).toBe('')
    expect(sideOfPerson(assign, { id: 'bo', circles: ['wache', 'familie'], contact: false }, 'bo')).toBe('')
    expect(sideOfPerson(assign, undefined, 'unknown')).toBe('')
  })
  it('conversations take the side of their circle or person', () => {
    const person = (id: string) => (id === 'bo' ? { id, circles: ['firma'], contact: false } : undefined)
    expect(sideOfConv(assign, 'c:wache', person)).toBe('FW')
    expect(sideOfConv(assign, 'd:bo', person)).toBe('AG')
    expect(sideOfConv(assign, 'd:kim', person)).toBe('FW')
  })
  it('the side shown must be an organisation the person still has', () => {
    expect(validSide('FW', [{ org: 'FW' }, { org: 'AG' }])).toBe('FW')
    expect(validSide('FW', [{ org: 'AG' }])).toBe('')
    expect(validSide('', [{ org: 'AG' }])).toBe('')
  })
})
