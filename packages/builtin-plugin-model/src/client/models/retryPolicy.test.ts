import { describe, expect, it } from 'vitest'
import {
  buildRetryPolicy,
  DEFAULT_RETRYABLE_CODES,
  INVALID_REQUEST_CODE,
  isAlwaysRetryPolicy,
  retryInvalidRequestEnabled,
  retryMaxRetriesFailure,
  retryMaxRetriesText,
} from './retryPolicy.ts'

describe('retryPolicy form helpers', () => {
  it('treats absent values as the kernel defaults', () => {
    expect(retryMaxRetriesText(undefined)).toBe('')
    expect(retryInvalidRequestEnabled(undefined)).toBe(false)
    expect(DEFAULT_RETRYABLE_CODES).not.toContain(INVALID_REQUEST_CODE)
  })

  it('reads an existing policy', () => {
    const policy = { mode: 'normal', maxRetries: 1, retryableCodes: ['TIMEOUT', INVALID_REQUEST_CODE] }
    expect(retryMaxRetriesText(policy)).toBe('1')
    expect(retryInvalidRequestEnabled(policy)).toBe(true)
  })

  it('validates the retry count as a non-negative safe integer', () => {
    expect(retryMaxRetriesFailure('')).toBeUndefined()
    expect(retryMaxRetriesFailure('0')).toBeUndefined()
    expect(retryMaxRetriesFailure(' 3 ')).toBeUndefined()
    expect(retryMaxRetriesFailure('-1')).toBe('retryMaxRetriesInvalid')
    expect(retryMaxRetriesFailure('1.5')).toBe('retryMaxRetriesInvalid')
    expect(retryMaxRetriesFailure('abc')).toBe('retryMaxRetriesInvalid')
    expect(retryMaxRetriesFailure('9007199254740992')).toBe('retryMaxRetriesInvalid')
  })

  it('builds a normal policy and preserves unrelated existing fields', () => {
    const policy = buildRetryPolicy({ mode: 'normal', backoff: { maxDelayMs: 2000 } }, '1', true)
    expect(policy).toEqual({
      mode: 'normal',
      maxRetries: 1,
      retryableCodes: [...DEFAULT_RETRYABLE_CODES, INVALID_REQUEST_CODE],
      backoff: { maxDelayMs: 2000 },
    })
  })

  it('keeps a custom code list and removes the opt-in when unchecked', () => {
    const existing = { mode: 'normal', maxRetries: 2, retryableCodes: ['TIMEOUT', 'SERVER', INVALID_REQUEST_CODE] }
    const policy = buildRetryPolicy(existing, '2', false)
    expect(policy?.retryableCodes).toEqual(['TIMEOUT', 'SERVER'])
  })

  it('drops the policy when it equals the kernel defaults', () => {
    expect(buildRetryPolicy(undefined, '', false)).toBeUndefined()
    expect(buildRetryPolicy({ mode: 'normal' }, '', false)).toBeUndefined()
    expect(buildRetryPolicy(undefined, '0', false)).toEqual({ mode: 'normal', maxRetries: 0 })
  })

  it('leaves an always-mode policy untouched', () => {
    const always = { mode: 'always', backoff: { initialDelayMs: 1000 } }
    expect(isAlwaysRetryPolicy(always)).toBe(true)
    expect(retryInvalidRequestEnabled(always)).toBe(true)
    expect(buildRetryPolicy(always, '1', false)).toBe(always)
  })
})
