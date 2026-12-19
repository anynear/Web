// Sidebar of the desktop messenger (ADR 0131 §3): the person's space on the left, next to it one list with what is new,
// the circles, the direct conversations, the channels and the storage. Sections fold; „+“ starts something new.
import { computed, signal, useSignal } from '@preact/signals'
import { useRef } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import type { ImageRef } from 'anmp-core'
import { texts } from '../i18n'
import { spotLineOf } from '../core/spots'
import { parseKey, sortOverview, type ConvKey } from '../core/messages'
import { rows as channelRows } from '../core/channels'
import { groupConvs, loadCollapsed, saveCollapsed, type SideSection } from '../core/sidebar'
import { circles, me, ownImage, ownName, listedConvs, loadingCircles, loadingMailbox, openConv, people, personName, stillLoading, summaries } from '../core/session'
import { activeOrg, convSide, organisations, setActiveOrg } from '../core/orgs'
import { Avatar } from './Avatar'
import * as Icons from './icons'
import { RequestsLine } from './Requests'
import { ActiveAlerts } from './Alerts'
import { NewMessageNav } from './People'
import { Menu, type MenuEntry } from './Menu'
import { alertSel, dialog, filesSel, forwarding, newMessage, pane, section } from './nav'
import { goChannel, goConv, goFiles, goHome, goSettings } from './go'
import { CrashCard } from './CrashReport'
import { Dialog, Row } from './components'
import { DeleteHistoryConfirm, LeaveCircleConfirm, toCircle, toPerson } from './Details'

interface Entry {
  key: ConvKey
  name: string
  kind: 'circle' | 'person'
  image: ImageRef | null
  preview: string
  ts: number
  /** When the contact was added or the circle joined or created (ms), 0 = unknown. */
  since: number
  removed: boolean
  unread: number
}

/** Unread messages per side ('' = private), so the switch shows where something waits. */
export const sideUnread = computed(() => {
  const out = new Map<string, number>()
  for (const e of allEntries.value) if (e.unread > 0) out.set(convSide(e.key), (out.get(convSide(e.key)) ?? 0) + e.unread)
  return out
})

/** The listed conversations of the side shown (ADR 0130 §4), newest first; also what the quick switcher of the top bar offers. */
export const entries = computed<Entry[]>(() => allEntries.value.filter((e) => convSide(e.key) === activeOrg.value))

const allEntries = computed<Entry[]>(() => {
  const sums = summaries.value
  const list = listedConvs.value.map((key) => {
    const { kind, id } = parseKey(key)
    if (kind === 'circle') {
      const c = circles.value.find((x) => x.id === id)
      return entry(key, c?.name ?? '', 'circle', c?.image ?? null, c?.joinedAt ?? 0, c?.removed ?? false)
    }
    const p = people.value.get(id)
    return entry(key, personName(id), 'person', p?.image ?? null, p?.contact ? p.addedAt : 0, false)
  })
  return sortOverview(list)

  function entry(key: ConvKey, name: string, kind: 'circle' | 'person', image: Entry['image'], since: number, removed: boolean): Entry {
    const s = sums.get(key)
    const last = s?.last
    let preview = ''
    if (last?.deleted) preview = texts.chat.deletedMessage
    else if (last) {
      // A card says what it is about (ADR 0121 §26), not the stand-in text with a link for older apps.
      const body = spotLineOf(last) ?? (last.text || attachmentPreview(last.attachments))
      preview = last.system ? body : last.outgoing ? `${texts.list.you}: ${body}` : kind === 'circle' ? `${personName(last.fromPerson, last.fromName)}: ${body}` : body
    }
    // Messages still coming after the emergency card: „Wird geladen …“ instead of „Noch keine Nachrichten“ (ADR 0107 §8).
    if (!last) preview = stillLoading(key) ? texts.list.loading : texts.chat.noMessagesYet
    return { key, name, kind, image, preview, ts: last?.ts ?? 0, since, removed, unread: s?.unread ?? 0 }
  }
})

/** The conversations in the order of the sidebar, for „next“ and „previous“ on the keyboard. */
export const sideOrder = computed(() => {
  const g = groupConvs(entries.value)
  return { all: [...g.unread, ...g.circles, ...g.direct].map((e) => e.key), unread: g.unread.map((e) => e.key) }
})

const collapsed = signal<SideSection[]>(loadCollapsed())

function toggle(id: SideSection) {
  collapsed.value = collapsed.value.includes(id) ? collapsed.value.filter((s) => s !== id) : [...collapsed.value, id]
  saveCollapsed(collapsed.value)
}

/** A section of the sidebar: heading that folds it, on request „+“ with what can be started here. */
function SideGroup({ id, title, add, children }: { id: SideSection; title: string; add?: { label: string; items: MenuEntry[] }; children: ComponentChildren }) {
  const open = !collapsed.value.includes(id)
  return (
    <section class="side-group">
      <div class="side-head">
        <button type="button" class="side-fold" aria-expanded={open} onClick={() => toggle(id)}>
          <span class={`side-caret ${open ? 'open' : ''}`} aria-hidden="true">
            <Icons.Forward size={14} />
          </span>
          {title}
        </button>
        {add && <Menu label={add.label} class="icon-btn small" button={<Icons.Plus size={18} />} items={add.items} />}
      </div>
      {open && children}
    </section>
  )
}

/** The switch between „Privat“ and the organisations (ADR 0130 §4): one entry each, with the number of what is unread there. */
export function Rail() {
  const settings = pane.value === 'settings' || pane.value === 'support'
  return (
    <nav class="rail" aria-label={texts.appName}>
      <img class="rail-logo" src="/brand/anynear-emblem-on-dark.svg" alt="anynear" width="36" height="31" />
      <div class="rail-items">
        {/* The private side shows who is signed in: the own picture and name, as in the app's tab bar. */}
        {[{ org: '', name: ownName.value || texts.shell.personal }, ...organisations.value].map((o) => {
          const on = !settings && activeOrg.value === o.org
          const n = on ? 0 : (sideUnread.value.get(o.org) ?? 0)
          return (
            <button
              key={o.org}
              type="button"
              class={`rail-item ${on ? 'active' : ''}`}
              aria-current={on ? 'true' : undefined}
              title={o.name}
              onClick={() => {
                setActiveOrg(o.org)
                goHome()
              }}
            >
              {o.org ? <Avatar id={o.org} kind="circle" size={32} /> : ownImage.value ? <img class="avatar" src={ownImage.value} width="32" height="32" alt="" /> : me.value ? <Avatar id={me.value.personId} kind="person" size={32} /> : <Icons.Person />}
              <span>{o.name}</span>
              {n > 0 && <span class="rail-count">{n}</span>}
            </button>
          )
        })}
        <button type="button" class="rail-item rail-add" title={texts.login.orgLinkRow} onClick={() => (dialog.value = 'linkOrg')}>
          <Icons.Plus />
          <span>{texts.login.orgAdd}</span>
        </button>
      </div>
      <button type="button" class={`rail-item ${settings ? 'active' : ''}`} aria-current={settings ? 'true' : undefined} aria-label={texts.nav.settings} title={texts.nav.settings} onClick={() => goSettings()}>
        <Icons.Settings />
      </button>
    </nav>
  )
}

export function Sidebar() {
  // Right click or long press on a row (FUT 14.11.2026): the actions one looks for here, with the same confirmations
  // as on the circle and contact page.
  const actionsFor = useSignal<Entry | null>(null)
  const ask = useSignal<{ entry: Entry; what: 'leave' | 'history' } | null>(null)
  const longPress = useLongPress((e: Entry) => (actionsFor.value = e))
  const groups = groupConvs(entries.value)
  const channels = channelRows.value
  const inChat = section.value === 'messages' && (pane.value === 'chat' || pane.value === 'details')
  const convRow = (e: Entry) => {
    const active = inChat && openConv.value === e.key
    return (
      <button
        key={e.key}
        type="button"
        class={`side-row ${active ? 'active' : ''} ${e.unread ? 'fresh' : ''} ${e.removed ? 'gone' : ''}`}
        aria-current={active ? 'true' : undefined}
        title={e.preview}
        onClick={() => {
          if (longPress.fired()) return
          goConv(e.key)
        }}
        onContextMenu={(ev) => {
          ev.preventDefault()
          actionsFor.value = e
        }}
        {...longPress.handlers(e)}
      >
        <Avatar id={parseKey(e.key).id} kind={e.kind} size={26} image={e.image} />
        <span class="side-name">{e.name}</span>
        {e.unread > 0 && <span class="badge">{e.unread > 99 ? '99+' : e.unread}</span>}
      </button>
    )
  }
  const channelRow = (r: (typeof channels)[number]) => {
    const active = section.value === 'alerts' && pane.value === 'chat' && alertSel.value === r.channel.id
    return (
      <button key={r.channel.id} type="button" class={`side-row ${active ? 'active' : ''} ${r.unread ? 'fresh' : ''}`} aria-current={active ? 'true' : undefined} onClick={() => goChannel(r.channel.id)}>
        <span class="side-icon">
          <Icons.Bell size={18} />
        </span>
        <span class="side-name">{r.channel.name}</span>
        {r.unread > 0 && <span class="badge">{r.unread > 99 ? '99+' : r.unread}</span>}
      </button>
    )
  }
  const fileRow = (sel: 'mine' | 'passwords', icon: ComponentChildren, name: string) => {
    const active = section.value === 'files' && pane.value === 'chat' && filesSel.value === sel
    return (
      <button type="button" class={`side-row ${active ? 'active' : ''}`} aria-current={active ? 'true' : undefined} onClick={() => goFiles(sel)}>
        <span class="side-icon">{icon}</span>
        <span class="side-name">{name}</span>
      </button>
    )
  }
  const freshChannels = channels.filter((r) => r.unread > 0)
  const restChannels = channels.filter((r) => r.unread === 0)
  const nothingYet = entries.value.length === 0
  return (
    <>
      <nav class="list" aria-label={texts.shell.personal}>
        {newMessage.value || forwarding.value ? (
          <NewMessageNav />
        ) : (
          <>
            <header class="side-top">
              <h1>{texts.shell.personal}</h1>
              <button type="button" class="icon-btn" aria-label={texts.list.newMessage} title={texts.list.newMessage} onClick={() => (newMessage.value = true)}>
                <Icons.Edit size={20} />
              </button>
            </header>
            <div class="side-scroll">
              <CrashCard />
              {/* Everything that waits for an answer, in one line to the list „Anfragen“ (ADR 0123 §6). */}
              <RequestsLine />
              {/* New device or back from the emergency card: the messages are still coming (ADR 0107 §8). */}
              {(loadingMailbox.value || loadingCircles.value.length > 0) && <p class="hint">{texts.list.messagesLoading}</p>}
              <ActiveAlerts />
              {nothingYet && (
                <div class="empty">
                  <h2>{texts.list.empty}</h2>
                  <p>{texts.list.emptyText}</p>
                </div>
              )}
              {groups.unread.length + freshChannels.length > 0 && (
                <SideGroup id="unread" title={texts.shell.unread}>
                  {groups.unread.map(convRow)}
                  {freshChannels.map(channelRow)}
                </SideGroup>
              )}
              <SideGroup
                id="circles"
                title={texts.list.circles}
                add={{
                  label: texts.list.startCircle,
                  items: [
                    { label: texts.list.startCircle, icon: <Icons.Plus size={20} />, action: () => (dialog.value = 'startCircle') },
                    // Invitations mostly arrive as a link that opens anynear by itself (ADR 0101).
                    { label: texts.people.acceptInvite, icon: <Icons.Link size={20} />, action: () => (dialog.value = 'joinCircle') },
                  ],
                }}
              >
                {groups.circles.map(convRow)}
              </SideGroup>
              <SideGroup
                id="direct"
                title={texts.shell.direct}
                add={{
                  label: texts.list.newMessage,
                  items: [
                    { label: texts.list.newMessage, icon: <Icons.Edit size={20} />, action: () => (newMessage.value = true) },
                    { label: texts.list.addContact, icon: <Icons.Plus size={20} />, action: () => (dialog.value = 'addContact') },
                  ],
                }}
              >
                {groups.direct.map(convRow)}
              </SideGroup>
              <SideGroup
                id="channels"
                title={texts.alerts.channelsSection}
                add={{
                  label: texts.alerts.createChannel,
                  items: [
                    { label: texts.alerts.createChannel, icon: <Icons.Plus size={20} />, action: () => (dialog.value = 'createChannel') },
                    { label: texts.alerts.joinChannel, icon: <Icons.Link size={20} />, action: () => (dialog.value = 'joinChannel') },
                  ],
                }}
              >
                {restChannels.map(channelRow)}
              </SideGroup>
              <SideGroup id="files" title={texts.nav.files}>
                {fileRow('mine', <Icons.Folder size={18} />, texts.files.myFiles)}
                {fileRow('passwords', <Icons.Key size={18} />, texts.passwords.title)}
              </SideGroup>
            </div>
          </>
        )}
      </nav>
      {actionsFor.value && <ConvActions entry={actionsFor.value} onClose={() => (actionsFor.value = null)} onAsk={(what) => (ask.value = { entry: actionsFor.value!, what })} />}
      {ask.value?.what === 'leave' && (() => {
        const c = circles.value.find((x) => x.id === parseKey(ask.value!.entry.key).id)
        return c ? <LeaveCircleConfirm circle={c} onClose={() => (ask.value = null)} /> : null
      })()}
      {ask.value?.what === 'history' && (
        <DeleteHistoryConfirm id={parseKey(ask.value.entry.key).id} name={ask.value.entry.name} onClose={() => (ask.value = null)} />
      )}
    </>
  )
}

function ConvActions({ entry, onClose, onAsk }: { entry: Entry; onClose: () => void; onAsk: (what: 'leave' | 'history') => void }) {
  const { id } = parseKey(entry.key)
  const circle = entry.kind === 'circle' ? circles.value.find((c) => c.id === id) : undefined
  const choose = (action: () => void) => {
    action()
    onClose()
  }
  return (
    <Dialog title={entry.name} onClose={onClose}>
      <div class="dialog-body">
        <div class="card">
          {entry.kind === 'circle' ? (
            <>
              <Row icon={<Icons.Circle />} title={texts.circle.details} onClick={() => choose(() => toCircle(id))} />
              {circle && (
                <Row icon={<Icons.Trash />} title={<span class="danger-text">{circle.removed ? texts.circle.removeFromList : texts.circle.leave}</span>} onClick={() => choose(() => onAsk('leave'))} />
              )}
            </>
          ) : (
            <>
              <Row icon={<Icons.Person />} title={texts.contact.details} onClick={() => choose(() => toPerson(id))} />
              <Row icon={<Icons.Trash />} title={<span class="danger-text">{texts.contact.deleteHistory}</span>} onClick={() => choose(() => onAsk('history'))} />
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}

/** Long press with a finger (touch or pen): after 500 ms, without moving; the click that follows is swallowed. */
function useLongPress(onLong: (e: Entry) => void) {
  const state = useRef<{ timer?: ReturnType<typeof setTimeout>; x: number; y: number; fired: boolean }>({ x: 0, y: 0, fired: false })
  const cancel = () => clearTimeout(state.current.timer)
  return {
    fired() {
      const f = state.current.fired
      state.current.fired = false
      return f
    },
    handlers: (e: Entry) => ({
      onPointerDown: (ev: PointerEvent) => {
        if (ev.pointerType === 'mouse') return
        cancel()
        state.current = { x: ev.clientX, y: ev.clientY, fired: false }
        state.current.timer = setTimeout(() => {
          state.current.fired = true
          onLong(e)
        }, 500)
      },
      onPointerMove: (ev: PointerEvent) => {
        if (Math.abs(ev.clientX - state.current.x) > 10 || Math.abs(ev.clientY - state.current.y) > 10) cancel()
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
    }),
  }
}

/** Short form of the attachments for the overview, like `previewText` of the app („📷 Foto“, „🎤 Sprachnachricht“). */
function attachmentPreview(list: { type: string; name: string }[]): string {
  const a = list[0]
  if (!a) return ''
  if (a.type === 'jpg') return `📷 ${texts.attachment.photo}`
  if (a.type === 'm4a') return `🎤 ${texts.attachment.voice}`
  return `📎 ${a.name || (a.type === 'pdf' ? texts.attachment.pdf : texts.attachment.file)}`
}

