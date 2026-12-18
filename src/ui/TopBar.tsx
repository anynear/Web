// Top bar of the desktop messenger (ADR 0131 §3, §4): one search that jumps to a conversation, circle, contact or channel
// (⌘K or Ctrl+K) and finds messages in all conversations, and the own picture with the menu for profile, devices and help.
import { useSignal } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import { texts } from '../i18n'
import { rows as channelRows } from '../core/channels'
import { chatMatches, circleKey, directKey, parseKey, searchable, type ConvKey, type Msg } from '../core/messages'
import { switchHits, type SwitchItem } from '../core/sidebar'
import { me, messages, ownImage, personName } from '../core/session'
import { Avatar } from './Avatar'
import * as Icons from './icons'
import { Menu } from './Menu'
import { goChannel, goConv, goMessage, goRequests, goSettings, goSupport } from './go'
import { Snippet } from './Chat'
import { formatListTime } from './format'
import { shortcutsShown } from './nav'
import { pickHits } from './People'
import { entries } from './Sidebar'

const CHANNEL = 'channel:'
const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Everything one can jump to: the conversations (newest first), then circles and contacts without one, then the channels. */
function switchItems(): (SwitchItem & { image?: Parameters<typeof Avatar>[0]['image'] })[] {
  const listed = entries.value.map((e) => ({ key: e.key as string, name: e.name, kind: e.kind, image: e.image }))
  const more = pickHits('', new Set(listed.map((e) => e.key)))
  return [
    ...listed,
    ...more.circles.map((c) => ({ key: circleKey(c.id) as string, name: c.name, kind: 'circle' as const, image: c.image })),
    ...more.people.map((p) => ({ key: directKey(p.id) as string, name: p.name || texts.system.someone, kind: 'person' as const, image: p.image })),
    ...channelRows.value.map((r) => ({ key: CHANNEL + r.channel.id, name: r.channel.name, kind: 'channel' as const })),
  ]
}

/** Shown hits in messages; more would push the conversations out of sight. */
const MAX_MESSAGE_HITS = 6

/** Newest messages of the listed conversations that contain [query] (two characters or more). */
function messageHits(query: string): { m: Msg; name: string }[] {
  if (query.trim().length < 2) return []
  const names = new Map(entries.value.map((e) => [e.key as string, e.name]))
  return chatMatches(messages.value.filter((m) => names.has(m.conv)), query)
    .slice(0, MAX_MESSAGE_HITS)
    .map((m) => ({ m, name: names.get(m.conv)! }))
}

export function TopBar() {
  const query = useSignal('')
  const shown = useSignal(false)
  const at = useSignal(0)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
        input.current?.select()
      }
    }
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) shown.value = false
    }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', away)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', away)
    }
  }, [])
  const hits = shown.value ? switchHits(switchItems(), query.value) : []
  const found = shown.value ? messageHits(query.value) : []
  const count = hits.length + found.length
  const goFound = (m: Msg) => {
    shown.value = false
    query.value = ''
    input.current?.blur()
    goMessage(m.conv, m.id)
  }
  const go = (key: string) => {
    shown.value = false
    query.value = ''
    input.current?.blur()
    if (key.startsWith(CHANNEL)) goChannel(key.slice(CHANNEL.length))
    else goConv(key as ConvKey)
  }
  const kindLabel = (k: SwitchItem['kind']) => (k === 'circle' ? texts.shell.kindCircle : k === 'channel' ? texts.shell.kindChannel : texts.chat.direct)
  const own = me.value?.personId
  return (
    <header class="top-bar">
      <div class="switcher" ref={box}>
        <label class="switcher-field">
          <Icons.Search size={18} />
          <input
            ref={input}
            type="search"
            aria-expanded={shown.value}
            aria-controls="switcher-hits"
            aria-label={texts.shell.search}
            placeholder={texts.shell.searchAll}
            value={query.value}
            onFocus={() => (shown.value = true)}
            onInput={(e) => {
              query.value = e.currentTarget.value
              shown.value = true
              at.value = 0
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                shown.value = false
                query.value = ''
                e.currentTarget.blur()
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                shown.value = true
                if (count) at.value = (at.value + (e.key === 'ArrowDown' ? 1 : count - 1)) % count
              } else if (e.key === 'Enter') {
                const hit = hits[at.value]
                const msg = found[at.value - hits.length]
                if (hit) go(hit.key)
                else if (msg) goFound(msg.m)
              }
            }}
          />
          <kbd aria-hidden="true">{mac ? '⌘K' : texts.shell.ctrlK}</kbd>
        </label>
        {shown.value && (
          <div class="switcher-hits" id="switcher-hits" role="listbox" aria-label={texts.shell.search}>
            {!query.value.trim() && hits.length > 0 && <div class="menu-heading">{texts.shell.recent}</div>}
            {count === 0 && <p class="muted small switcher-none">{texts.people.noResults}</p>}
            {hits.map((h, i) => (
              <button key={h.key} type="button" role="option" aria-selected={i === at.value} class={`side-row ${i === at.value ? 'active' : ''}`} onPointerEnter={() => (at.value = i)} onClick={() => go(h.key)}>
                {h.kind === 'channel' ? (
                  <span class="side-icon">
                    <Icons.Bell size={18} />
                  </span>
                ) : (
                  <Avatar id={parseKey(h.key as ConvKey).id} kind={h.kind} size={26} image={h.image} />
                )}
                <span class="side-name">{h.name}</span>
                <span class="switcher-kind">{kindLabel(h.kind)}</span>
              </button>
            ))}
            {found.length > 0 && <div class="menu-heading">{texts.shell.inMessages}</div>}
            {found.map(({ m, name }, i) => {
              const n = hits.length + i
              return (
                <button key={m.id} type="button" role="option" aria-selected={n === at.value} class={`search-match ${n === at.value ? 'active' : ''}`} onPointerEnter={() => (at.value = n)} onClick={() => goFound(m)}>
                  <span class="search-match-top">
                    <span class="search-match-from">
                      {name}
                      {m.conv.startsWith('c') || m.outgoing ? ` · ${m.outgoing ? texts.list.you : personName(m.fromPerson, m.fromName)}` : ''}
                    </span>
                    <span class="muted small">{formatListTime(m.ts)}</span>
                  </span>
                  <span class="search-match-text">
                    <Snippet text={searchable(m)} query={query.value} />
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
      <Menu
        label={texts.shell.menu}
        class="top-me"
        button={ownImage.value ? <img class="avatar" src={ownImage.value} width="32" height="32" alt="" /> : own ? <Avatar id={own} kind="person" size={32} /> : <Icons.Person />}
        items={[
          { label: texts.nav.profile, icon: <Icons.Person size={20} />, action: () => goSettings('profile') },
          { label: texts.settings.devices, icon: <Icons.Device size={20} />, action: () => goSettings('devices') },
          { label: texts.nav.internet, icon: <Icons.Globe size={20} />, action: () => goSettings('connections') },
          // Everything open in one list (ADR 0123 §6), also when nothing waits.
          { label: texts.people.requestsPage, icon: <Icons.Person size={20} />, action: goRequests, split: true },
          { label: texts.nav.settings, icon: <Icons.Settings size={20} />, action: () => goSettings(), split: true },
          { label: texts.settings.reportProblem, icon: <Icons.Wrench size={20} />, action: () => goSupport('bug') },
          { label: texts.shortcuts.title, icon: <Icons.Key size={20} />, action: () => (shortcutsShown.value = true) },
          { label: texts.settings.help, icon: <Icons.Help size={20} />, action: () => goSettings('help') },
          { label: texts.settings.about, icon: <Icons.Circle size={20} />, action: () => goSettings('about') },
        ]}
      />
    </header>
  )
}
