// @vitest-environment jsdom
import type { SessionId } from 'dsh-tauri/client'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { deleteSessionArchive, getSessionArchive } from '../packages/builtin-plugin-archive/src/client/apis'
import { SessionDeleteDialog } from '../packages/builtin-plugin-archive/src/client/components/session-delete-dialog'
import { locale } from '../packages/builtin-plugin-archive/src/client/locales'
import { registerSessionDelete } from '../packages/builtin-plugin-archive/src/client/register/session-delete'
import { store } from '../packages/builtin-plugin-archive/src/client/store'

vi.mock('dsh-tauri-ui/client', () => ({
  Modal: ({ description, footer }: { description: string, footer: ReactNode }) => (
    <div>
      {description}
      {footer}
    </div>
  ),
  Button: 'button',
  Toast: ({ text }: { text: string }) => <div>{text}</div>,
}))

vi.mock('../packages/builtin-plugin-archive/src/client/apis', () => ({
  deleteSessionArchive: vi.fn(),
  getSessionArchive: vi.fn(),
}))

afterEach(() => {
  cleanup()
  store.archive.deleteTarget = null
  store.archive.error = ''
  vi.resetAllMocks()
})

function openDialog(archived = false) {
  store.archive.deleteTarget = { sessionId: 'clicked' as SessionId, displayTitle: 'Test conversation', archived }
  const archiveFirst = vi.fn(async () => {})
  const resync = vi.fn(async () => {})
  vi.mocked(deleteSessionArchive).mockResolvedValue({ ok: true })
  vi.mocked(getSessionArchive).mockResolvedValue({ archivedSessionIds: [], meta: {} })
  render(<SessionDeleteDialog archiveFirst={archiveFirst} resync={resync} />)
  return { archiveFirst, resync }
}

it('右键菜单按权限展示，点击时只记录目标并在卸载时清理', () => {
  const allowed = vi.fn(() => false)
  const unregister = vi.fn()
  const register = vi.fn((_entry: { resolve: (row: { sessionId: string, displayTitle: string }) => { run: () => void }[] }) => unregister)
  const dispose = registerSessionDelete.call({
    slots: { inject: () => () => {} },
    contextMenus: { register },
    remoteAccess: { source: () => ({ getSnapshot: allowed }) },
    workspaces: { list: { getSnapshot: () => ({ archivedSessionIds: [] }) } },
  })
  const row = { sessionId: 'other', displayTitle: 'Other session' }
  try {
    const [menu] = register.mock.calls[0]
    expect(menu).toMatchObject({ target: 'session' })
    expect(menu.resolve(row)).toEqual([])
    allowed.mockReturnValue(true)
    menu.resolve(row)[0].run()
    expect(store.archive.deleteTarget).toEqual({ ...row, archived: false })
    expect(deleteSessionArchive).not.toHaveBeenCalled()
  }
  finally {
    dispose()
  }
  expect(unregister).toHaveBeenCalledOnce()
  expect(store.archive.deleteTarget).toBeNull()
})

it('取消删除不归档也不删除右键选中的会话', () => {
  const { archiveFirst } = openDialog()
  expect(screen.getByText(/Test conversation/).textContent).toContain('Test conversation')
  fireEvent.click(screen.getByRole('button', { name: locale.text('cancel') }))
  expect(store.archive.deleteTarget).toBeNull()
  expect(archiveFirst).not.toHaveBeenCalled()
  expect(deleteSessionArchive).not.toHaveBeenCalled()
})

it('确认后先归档右键目标再删除同一会话', async () => {
  const { archiveFirst, resync } = openDialog()
  fireEvent.click(screen.getByRole('button', { name: locale.text('deleteConfirm') }))
  await waitFor(() => expect(resync).toHaveBeenCalledOnce())
  expect(archiveFirst).toHaveBeenCalledWith('clicked')
  expect(archiveFirst).toHaveBeenCalledBefore(vi.mocked(deleteSessionArchive))
  expect(deleteSessionArchive).toHaveBeenCalledExactlyOnceWith({ sessionId: 'clicked' })
})

it('归档被拒绝时停止删除并提示失败', async () => {
  const { archiveFirst } = openDialog()
  archiveFirst.mockRejectedValueOnce(new Error('busy'))
  fireEvent.click(screen.getByRole('button', { name: locale.text('deleteConfirm') }))
  await screen.findByText(locale.text('deleteFailed'))
  expect(deleteSessionArchive).not.toHaveBeenCalled()
})

it('已归档目标不重复归档，删除被拒绝时不报告成功', async () => {
  const { archiveFirst, resync } = openDialog(true)
  vi.mocked(deleteSessionArchive).mockResolvedValueOnce({ ok: false, error: 'rejected' })
  fireEvent.click(screen.getByRole('button', { name: locale.text('deleteConfirm') }))
  await screen.findByText(locale.text('deleteFailed'))
  expect(archiveFirst).not.toHaveBeenCalled()
  expect(resync).not.toHaveBeenCalled()
  expect(store.archive.error).toBe('rejected')
})
