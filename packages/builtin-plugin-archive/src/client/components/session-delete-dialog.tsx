import type { SessionId } from 'dsh-tauri/client'
import { Button, Modal, Toast } from 'dsh-tauri-ui/client'
import { useStore } from 'dsh-tauri/client'
import { useState } from 'react'
import { locale } from '../locales'
import { deleteSession } from '../service/archive'
import { store } from '../store'

interface Props {
  archiveFirst: (id: SessionId) => Promise<void>
  resync: () => Promise<void>
}

export function SessionDeleteDialog({ archiveFirst, resync }: Props) {
  locale.useLocale()
  const { deleteTarget: target, pending } = useStore(store.archive)
  const [failed, setFailed] = useState(false)

  function close() {
    store.archive.deleteTarget = null
  }

  async function confirmDelete() {
    if (!target || store.archive.pending)
      return
    close()
    const result = await deleteSession({
      sessionId: target.sessionId,
      archiveFirst: target.archived ? undefined : () => archiveFirst(target.sessionId),
      resync,
    })
    setFailed(!result.ok)
  }

  if (!target)
    return failed ? <Toast text={locale.text('deleteFailed')} onDone={() => setFailed(false)} /> : null

  return (
    <Modal
      open
      onClose={close}
      closeLabel={locale.text('close')}
      title={locale.text('deleteSession')}
      description={locale.text('deletePrompt', { title: target.displayTitle || locale.text('untitled') })}
      footer={(
        <>
          <Button variant="ghost" onClick={close}>{locale.text('cancel')}</Button>
          <Button variant="danger" disabled={pending} onClick={confirmDelete}>{locale.text('deleteConfirm')}</Button>
        </>
      )}
    />
  )
}
