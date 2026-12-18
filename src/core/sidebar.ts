// Sidebar of the desktop messenger (ADR 0131 §3): one list with sections instead of tabs. Pure logic, no UI.
import { local } from './storage'

export type SideSection = 'unread' | 'circles' | 'direct' | 'channels' | 'files'

export interface SideConv {
  key: string
  name: string
  kind: 'circle' | 'person'
  unread: number
}

/**
 * Conversations by section: what has something new on top, in the order given (newest first); below that the circles
 * by name and the direct conversations in the order given. A conversation is in one section only.
 */
export function groupConvs<T extends SideConv>(list: readonly T[], compare: (a: string, b: string) => number = (a, b) => a.localeCompare(b)): { unread: T[]; circles: T[]; direct: T[] } {
  const rest = list.filter((e) => e.unread === 0)
  return {
    unread: list.filter((e) => e.unread > 0),
    circles: rest.filter((e) => e.kind === 'circle').sort((a, b) => compare(a.name, b.name)),
    direct: rest.filter((e) => e.kind === 'person'),
  }
}

export interface SwitchItem {
  /** Conversation key, or `channel:<id>` for a channel. */
  key: string
  name: string
  kind: 'circle' | 'person' | 'channel'
}

/** Hits of the quick switcher: names that start with the query first, then names that contain it; without a query the first ones. */
export function switchHits<T extends SwitchItem>(items: readonly T[], query: string, max = 8): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return items.slice(0, max)
  const starts: T[] = []
  const contains: T[] = []
  for (const item of items) {
    const name = item.name.toLowerCase()
    if (name.startsWith(q) || name.split(/\s+/).some((w) => w.startsWith(q))) starts.push(item)
    else if (name.includes(q)) contains.push(item)
  }
  return [...starts, ...contains].slice(0, max)
}

const COLLAPSED_KEY = 'sidebar.collapsed'
const SECTIONS: readonly SideSection[] = ['unread', 'circles', 'direct', 'channels', 'files']

/** Sections folded in this browser. */
export function loadCollapsed(): SideSection[] {
  return parseCollapsed(local.get(COLLAPSED_KEY))
}

export function parseCollapsed(saved: string | null): SideSection[] {
  if (!saved) return []
  return saved.split(',').filter((s): s is SideSection => (SECTIONS as readonly string[]).includes(s))
}

export function saveCollapsed(list: readonly SideSection[]) {
  local.set(COLLAPSED_KEY, list.length ? list.join(',') : null)
}

/** The conversation before ([step] -1) or after (+1) [current] in [order]; from nothing open the first or last one; `null` at the end. */
export function neighbour(order: readonly string[], current: string | null, step: 1 | -1): string | null {
  if (order.length === 0) return null
  const at = current ? order.indexOf(current) : -1
  if (at < 0) return step > 0 ? order[0] : order[order.length - 1]
  return order[at + step] ?? null
}
