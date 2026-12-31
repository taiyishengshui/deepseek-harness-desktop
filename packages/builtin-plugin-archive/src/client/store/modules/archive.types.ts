import type { SessionId } from 'dsh-tauri/client'
import type { GetApiTauriArchiveSessionArchiveResponse as ArchivedListPayload } from '../../apis/index.type'

export type ArchiveSort = 'updatedAt' | 'createdAt' | 'title'

export interface ArchiveState {
  archived: ArchivedListPayload
  sort: ArchiveSort
  query: string
  workspaceId: string
  loading: boolean
  pending: boolean
  deleteTarget: { sessionId: SessionId, displayTitle: string, archived: boolean } | null
  error: string
  suppressedSessionIds: string[]
  titleById: Record<string, string>
  refreshGeneration: number
}
