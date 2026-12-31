import { describe, expect, it } from 'vitest'
import { joinProviderDirectory } from './store.ts'

describe('joinProviderDirectory', () => {
  it('hides the built-in DeepSeek API provider', () => {
    const rows = joinProviderDirectory(
      [
        { id: 'deepseek-official', name: 'DeepSeek API' },
        { id: 'magpie', name: 'magpie' },
      ],
      [
        { provider: 'deepseek-official', displayName: 'DeepSeek API', settingsNs: 'llm-deepseek', settingsPath: [], declared: true },
        { provider: 'magpie', displayName: 'magpie', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'magpie'] },
      ],
    )

    expect(rows.map(row => row.provider)).toEqual(['magpie'])
  })
})
