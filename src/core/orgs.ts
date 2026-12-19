// Organisations of the person (ADR 0130 §4), as in the app (ui/OrganisationsUi.kt): the list and the sides come
// from the core (`AnmpCoreWeb.organisations`, `orgAssignments`) and are there without a connection; asking an
// organisation and leaving need one. Which side this browser shows is kept here, per browser.
import { computed, signal } from '@preact/signals'
import type { Organisation } from 'anmp-core'
import { hasLock, unlock } from './lock'
import { coreRef, people } from './session'
import { local } from './storage'
import { sideOfCircle, sideOfConv, sideOfPerson, validSide, type Assignments } from './sides'

export interface OrgView {
  org: string
  name: string
  memberName: string
  memberEmail: string
  gone: boolean
}

export const organisations = signal<OrgView[]>([])
export const assignments = signal<Assignments>(new Map())

const SIDE_KEY = 'side'
const wantedSide = signal(local.get(SIDE_KEY) ?? '')

/** The side shown: '' for private, otherwise the ID of an organisation. */
export const activeOrg = computed(() => validSide(wantedSide.value, organisations.value))

export function setActiveOrg(org: string) {
  wantedSide.value = org
  local.set(SIDE_KEY, org || null)
}

const view = (o: Organisation): OrgView => ({ org: o.org, name: o.name || o.org.slice(0, 8), memberName: o.memberName, memberEmail: o.memberEmail, gone: o.gone })

/** Reads organisations and sides as the core keeps them; needs no connection. */
export async function loadOrgs() {
  const core = coreRef()
  if (!core) return
  const [orgs, assigned] = await Promise.all([core.organisations(), core.orgAssignments()])
  organisations.value = Array.from(orgs).map(view)
  assignments.value = new Map(Array.from(assigned).map((a) => [`${a.kind}:${a.id}`, a.org]))
}

/** Asks the organisations whether this person still is a member; without a connection the known state stays. */
export async function refreshOrgs() {
  await loadOrgs()
  const core = coreRef()
  if (!core || organisations.value.length === 0) return
  await core.refreshOrganisations('')
  await loadOrgs()
}

export type LeaveStatus = 'ok' | 'offline' | 'rejected' | 'too-many' | 'no-chain' | 'locked'

/** Leaves after the computer lock, where this browser has one, like a login. */
export async function leaveOrg(org: string): Promise<LeaveStatus> {
  const core = coreRef()
  if (!core) return 'offline'
  if (hasLock() && typeof (await unlock()) === 'string') return 'locked'
  const r = (await core.leaveOrganisation(org)).status
  await loadOrgs()
  return r === 'ok' || r === 'invalid' ? 'ok' : r === 'rejected' || r === 'too-many' || r === 'no-chain' ? r : 'offline'
}

/** Shows the side of what is being opened, e.g. from a notification: the whole app follows (ADR 0130 §4). */
export function showSide(org: string) {
  if (org !== activeOrg.value) setActiveOrg(org)
}

export const circleSide = (circleId: string) => sideOfCircle(assignments.value, circleId)
export const channelSide = (id: string) => assignments.value.get(`a:${id}`) ?? ''
export const personSide = (id: string) => sideOfPerson(assignments.value, people.value.get(id), id)
export const convSide = (key: string) => sideOfConv(assignments.value, key, (id) => people.value.get(id))

/** Puts a circle (`c`), a contact (`p`) or a channel (`a`) on the side of [org], '' for private. */
export async function assignSide(kind: 'c' | 'p' | 'a', id: string, org: string) {
  const core = coreRef()
  if (!core) return
  await core.assignToOrganisation(kind, id, org)
  await loadOrgs()
}
