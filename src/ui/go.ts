// Where a click in the sidebar, the search or a menu leads: one place decides what the middle shows.
import type { ConvKey } from '../core/messages'
import { open } from '../core/session'
import { channelSide, convSide, showSide } from '../core/orgs'
import { alertSel, chatSearch, filesQuery, filesSel, jump, newMessage, pane, section, settingsAnchor, supportKind } from './nav'

/** Wide enough for the details next to the conversation; narrower screens show them instead of it. */
const wide = () => typeof matchMedia === 'function' && matchMedia('(min-width: 1101px)').matches

/** Opens a conversation; open details stay open on a wide screen and follow the conversation. */
export function goConv(key: ConvKey) {
  showSide(convSide(key))
  newMessage.value = false
  section.value = 'messages'
  pane.value = pane.value === 'details' && wide() ? 'details' : 'chat'
  chatSearch.value = false
  open(key)
}

/** Opens a conversation at one message (hit of the search in all messages). */
export function goMessage(key: ConvKey, id: string) {
  goConv(key)
  pane.value = 'chat'
  jump.value = { conv: key, id }
}

/** Opens a channel. The conversation closes, so that nothing there counts as read meanwhile. */
export function goChannel(id: string) {
  showSide(channelSide(id))
  open(null)
  newMessage.value = false
  pane.value = 'chat'
  section.value = 'alerts'
  alertSel.value = id
}

/** Opens „Meine Ablage“ or „Passwörter“. */
export function goFiles(sel: 'mine' | 'passwords') {
  open(null)
  newMessage.value = false
  pane.value = 'chat'
  filesQuery.value = ''
  section.value = 'files'
  filesSel.value = sel
}

/** Back to the start: nothing open. */
export function goHome() {
  open(null)
  newMessage.value = false
  filesSel.value = null
  alertSel.value = null
  section.value = 'messages'
  pane.value = 'chat'
}

/** Opens the settings, on request at a section (`profile`, `connections`, `devices`, `help`, `about`). */
export function goSettings(anchor: string | null = null) {
  goHome()
  pane.value = 'settings'
  settingsAnchor.value = anchor
}

export function goRequests() {
  goHome()
  pane.value = 'requests'
}

export function goSupport(kind: 'bug' | 'question') {
  goHome()
  supportKind.value = kind
  pane.value = 'support'
}
