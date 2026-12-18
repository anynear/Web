import { describe, expect, it } from 'vitest'
import { prfAfterCreate } from './lock'

describe('prfAfterCreate', () => {
  it('takes the secret when the browser delivers it on creation', () => {
    const first = new Uint8Array([1, 2, 3]).buffer
    expect(prfAfterCreate({ prf: { enabled: true, results: { first } } })).toEqual(new Uint8Array([1, 2, 3]))
    expect(prfAfterCreate({ prf: { results: { first: new Uint8Array([9, 4, 5]).subarray(1) } } })).toEqual(new Uint8Array([4, 5]))
  })
  it('asks once more when the passkey can do it but gave no secret yet', () => {
    expect(prfAfterCreate({ prf: { enabled: true } })).toBe('ask')
  })
  it('is unsupported when the passkey says no or nothing (password manager extensions)', () => {
    expect(prfAfterCreate({ prf: { enabled: false } })).toBe('unsupported')
    expect(prfAfterCreate({})).toBe('unsupported')
    expect(prfAfterCreate({ credProps: { rk: true } })).toBe('unsupported')
    expect(prfAfterCreate(undefined)).toBe('unsupported')
  })
})
