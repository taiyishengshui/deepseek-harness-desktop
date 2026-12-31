import type { ReactNode } from 'react'
import type { ModelsKey } from './locales.ts'
import { Checkbox } from 'dsh-tauri-ui/client'
import { useEffect, useId, useRef, useState } from 'react'
import {
  buildRetryPolicy,
  isAlwaysRetryPolicy,
  retryInvalidRequestEnabled,
  retryMaxRetriesFailure,
  retryMaxRetriesText,
} from './retryPolicy.ts'
import { modelStyles as styles } from './styles.ts'

export interface RetryPolicyFieldsProps {
  value: unknown
  disabled: boolean
  t: (key: ModelsKey) => string
  onChange: (next: Record<string, unknown> | undefined) => void
  onValidityChange?: (valid: boolean) => void
}

export function RetryPolicyFields(props: RetryPolicyFieldsProps): ReactNode {
  const { value, disabled, t, onValidityChange } = props
  const always = isAlwaysRetryPolicy(value)
  const inheritedText = useRef(retryMaxRetriesText(value))
  const inputId = useId()
  const [maxRetriesText, setMaxRetriesText] = useState(() => inheritedText.current)
  const [retryInvalid, setRetryInvalid] = useState(() => retryInvalidRequestEnabled(value))
  const failure = retryMaxRetriesFailure(maxRetriesText)

  useEffect(() => {
    onValidityChange?.(failure === undefined)
  }, [failure, onValidityChange])

  useEffect(() => {
    const nextText = retryMaxRetriesText(value)
    const nextInvalid = retryInvalidRequestEnabled(value)
    if (nextText === inheritedText.current && nextInvalid === retryInvalid)
      return
    inheritedText.current = nextText
    setMaxRetriesText(nextText)
    setRetryInvalid(nextInvalid)
  }, [value, retryInvalid])

  const emit = (text: string, invalidRequest: boolean): void => {
    const validText = retryMaxRetriesFailure(text) === undefined ? text : inheritedText.current
    props.onChange(buildRetryPolicy(value, validText, invalidRequest))
  }

  return (
    <div className={styles.retryPolicy}>
      <span className={styles.retryPolicyTitle}>{t('retryPolicy')}</span>
      {always ? <p className={styles.advancedHint}>{t('retryAlwaysHint')}</p> : null}
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor={inputId}>{t('retryMaxRetries')}</label>
        <input
          id={inputId}
          className={styles.input}
          type="text"
          inputMode="numeric"
          value={maxRetriesText}
          placeholder={t('retryMaxRetriesPlaceholder')}
          aria-label={t('retryMaxRetries')}
          aria-invalid={failure !== undefined}
          aria-describedby={failure === undefined ? undefined : `${inputId}-failure`}
          disabled={disabled || always}
          onChange={(event) => {
            const next = event.target.value
            setMaxRetriesText(next)
            if (retryMaxRetriesFailure(next) === undefined)
              emit(next, retryInvalid)
          }}
        />
        {failure === undefined
          ? <span className={styles.advancedHint}>{t('retryMaxRetriesHint')}</span>
          : <span id={`${inputId}-failure`} className={styles.error}>{t(failure)}</span>}
      </div>
      <div className={styles.retryCheckbox}>
        <Checkbox
          aria-label={t('retryInvalidRequest')}
          checked={retryInvalid}
          disabled={disabled || always}
          onChange={(checked) => {
            setRetryInvalid(checked)
            emit(maxRetriesText, checked)
          }}
        >
          {t('retryInvalidRequest')}
        </Checkbox>
        <span className={styles.advancedHint}>{t('retryInvalidRequestHint')}</span>
      </div>
    </div>
  )
}
