import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { AdapterListProjection, ClientContext, SessionId } from 'dsh-tauri/client'
import { defineRegister } from 'dsh-tauri/client'
import { SessionDeleteDialog } from '../components/session-delete-dialog'
import { PLUGIN_ID } from '../constants'
import { locale } from '../locales'
import { store } from '../store'

export const SESSION_DELETE_EFFECT = `${PLUGIN_ID}: delete session`

type DeleteContext = ClientContext & {
  remoteAccess: { source: (scope: 'session', id: SessionId, action: 'workspace/archiveSession') => AdapterListProjection<boolean> }
}

export const registerSessionDelete = defineRegister<DeleteContext>((controller, ctx, adapter) => {
  controller.add(ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: `${PLUGIN_ID}.delete`,
    inject: () => ({
      archiveFirst: (id: SessionId) => ctx.uiWorkspace.archiveSession(id),
      resync: async () => { await adapter.sessions.refresh?.() },
    }),
  }, SessionDeleteDialog)))
  controller.add(() => {
    store.archive.deleteTarget = null
  })
  controller.add(ctx.contextMenus.register({
    id: `${PLUGIN_ID}.delete`,
    target: 'session',
    order: 700,
    observe: ({ sessionId }) => [ctx.locale, ctx.workspaces.list, ctx.remoteAccess.source('session', sessionId, 'workspace/archiveSession')],
    resolve: ({ sessionId, displayTitle }) => {
      if (!ctx.remoteAccess.source('session', sessionId, 'workspace/archiveSession').getSnapshot())
        return []
      const archived = ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(sessionId)
      return [{
        id: 'delete',
        label: locale.text('deleteSession'),
        danger: true,
        afterContent: true,
        run() {
          if (!store.archive.pending)
            store.archive.deleteTarget = { sessionId, displayTitle, archived }
        },
      }]
    },
  }))
})
