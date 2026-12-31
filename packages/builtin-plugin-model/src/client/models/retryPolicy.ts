export const DEFAULT_RETRYABLE_CODES: readonly string[] = [
  'EMPTY_RESPONSE',
  'INVALID_TOOL_ARGUMENTS',
  'RATE_LIMIT',
  'SERVER',
  'TIMEOUT',
  'TRANSPORT',
]

export const INVALID_REQUEST_CODE = 'INVALID_REQUEST'

export type RetryPolicyRecord = Record<string, unknown>

function isRecord(value: unknown): value is RetryPolicyRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isAlwaysRetryPolicy(value: unknown): boolean {
  return isRecord(value) && value.mode === 'always'
}

export function retryMaxRetriesText(value: unknown): string {
  if (!isRecord(value) || value.mode === 'always')
    return ''
  const maxRetries = value.maxRetries
  return typeof maxRetries === 'number' || typeof maxRetries === 'string'
    ? String(maxRetries)
    : ''
}

export function retryInvalidRequestEnabled(value: unknown): boolean {
  if (isAlwaysRetryPolicy(value))
    return true
  const codes = isRecord(value) && Array.isArray(value.retryableCodes)
    ? value.retryableCodes.filter((code): code is string => typeof code === 'string')
    : DEFAULT_RETRYABLE_CODES
  return codes.includes(INVALID_REQUEST_CODE)
}

export function retryMaxRetriesFailure(text: string): 'retryMaxRetriesInvalid' | undefined {
  const trimmed = text.trim()
  if (trimmed.length === 0)
    return undefined
  if (!/^\d+$/.test(trimmed) || !Number.isSafeInteger(Number(trimmed)))
    return 'retryMaxRetriesInvalid'
  return undefined
}

function sameCodes(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((code, index) => code === right[index])
}

export function buildRetryPolicy(
  original: unknown,
  maxRetriesText: string,
  retryInvalidRequest: boolean,
): RetryPolicyRecord | undefined {
  if (isAlwaysRetryPolicy(original))
    return original
  const base = isRecord(original) ? original : {}
  const next: RetryPolicyRecord = { ...base, mode: 'normal' }
  const trimmed = maxRetriesText.trim()
  if (trimmed.length === 0)
    delete next.maxRetries
  else
    next.maxRetries = Number(trimmed)
  const baseCodes = Array.isArray(base.retryableCodes)
    ? base.retryableCodes.filter((code): code is string => typeof code === 'string')
    : [...DEFAULT_RETRYABLE_CODES]
  const codes = baseCodes.filter(code => code !== INVALID_REQUEST_CODE)
  if (retryInvalidRequest)
    codes.push(INVALID_REQUEST_CODE)
  if (codes.length === 0 || sameCodes(codes, DEFAULT_RETRYABLE_CODES))
    delete next.retryableCodes
  else
    next.retryableCodes = codes
  const keys = Object.keys(next)
  if (keys.length === 1 && keys[0] === 'mode')
    return undefined
  return next
}
