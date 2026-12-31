import type { ClientContext } from 'dsh-tauri/client'
import { ARCHIVE_SECTION_EFFECT, LOCALE_EFFECT, PLUGIN_ID } from './constants'
import { locale } from './locales'
import { archiveSectionFeature } from './register/archive-section'
import { registerSessionDelete, SESSION_DELETE_EFFECT } from './register/session-delete'

export const name = PLUGIN_ID

export const inject = ['slots', 'locale', 'sessions', 'workspaces', 'contextMenus', 'uiWorkspace', 'remoteAccess']

export function apply(ctx: ClientContext): void {
  ctx.effect(locale.registerLocale, LOCALE_EFFECT)
  ctx.effect(archiveSectionFeature, ARCHIVE_SECTION_EFFECT)
  ctx.effect(registerSessionDelete, SESSION_DELETE_EFFECT)
}
