// Keyboard shortcuts of the desktop messenger (ADR 0131 §4) and the dialog that lists them.
import { useEffect } from 'preact/hooks'
import { texts } from '../i18n'
import { neighbour } from '../core/sidebar'
import { openConv } from '../core/session'
import type { ConvKey } from '../core/messages'
import { Dialog } from './components'
import { goConv } from './go'
import { chatSearch, pane, section, shortcutsShown } from './nav'
import { sideOrder } from './Sidebar'

const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** What a key press means; `null` for none. Pure, so that it can be tested. */
export function shortcutOf(e: { key: string; altKey: boolean; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }): 'next' | 'prev' | 'nextUnread' | 'prevUnread' | 'close' | 'help' | null {
  const mod = e.ctrlKey || e.metaKey
  if (e.altKey && !mod && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    const down = e.key === 'ArrowDown'
    return e.shiftKey ? (down ? 'nextUnread' : 'prevUnread') : down ? 'next' : 'prev'
  }
  if (mod && !e.altKey && e.key === '/') return 'help'
  if (e.key === 'Escape' && !mod && !e.altKey && !e.shiftKey) return 'close'
  return null
}

/** Listens for the shortcuts while the messenger is shown. A dialog in front keeps its own keys. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const what = shortcutOf(e)
      if (!what || e.defaultPrevented || document.querySelector('dialog[open]')) return
      if (what === 'help') {
        e.preventDefault()
        shortcutsShown.value = true
        return
      }
      if (what === 'close') {
        // Only what stands next to or over the conversation; an input keeps Escape for itself (answer, search field).
        if (chatSearch.value) chatSearch.value = false
        else if (pane.value === 'details') pane.value = 'chat'
        return
      }
      const step = what === 'next' || what === 'nextUnread' ? 1 : -1
      const order = what === 'next' || what === 'prev' ? sideOrder.value.all : sideOrder.value.unread
      const current = section.value === 'messages' ? openConv.value : null
      // From an open conversation that is not unread itself, „next unread“ is the first unread one.
      const to = neighbour(order, order.includes(current as ConvKey) ? current : null, step)
      if (!to) return
      e.preventDefault()
      goConv(to as ConvKey)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}

export function ShortcutsDialog() {
  if (!shortcutsShown.value) return null
  const t = texts.shortcuts
  const mod = mac ? '⌘' : t.ctrl
  const alt = mac ? '⌥' : 'Alt'
  const rows: [string, string[]][] = [
    [t.search, [mod, 'K']],
    [t.next, [alt, '↓']],
    [t.prev, [alt, '↑']],
    [t.nextUnread, [alt, '⇧', '↓']],
    [t.prevUnread, [alt, '⇧', '↑']],
    [t.send, ['Enter']],
    [t.newLine, ['⇧', 'Enter']],
    [t.close, ['Esc']],
    [t.show, [mod, '/']],
  ]
  return (
    <Dialog title={t.title} onClose={() => (shortcutsShown.value = false)}>
      <div class="dialog-body">
        <dl class="shortcuts">
          {rows.map(([label, keys]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Dialog>
  )
}
