import { describe, expect, it } from 'vitest'
import { errorMessage } from '../api/client.js'

describe('errorMessage', () => {
  it('prefers field validation errors, then the API message, then a network hint', () => {
    expect(errorMessage({ response: { data: { errors: { password: 'Too short' }, message: 'Check fields' } } })).toBe('Too short')
    expect(errorMessage({ response: { data: { message: 'Not found' } } })).toBe('Not found')
    expect(errorMessage({ code: 'ERR_NETWORK' })).toMatch(/backend/i)
    expect(errorMessage({})).toMatch(/something went wrong/i)
  })
})
