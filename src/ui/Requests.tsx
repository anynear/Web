// Requests after one pattern (ADR 0123), as RequestsUi in the app: the list „Anfragen“ with the open contact requests,
// and the card for a step about SOS contacts in the chat. Questions about places and SOS contacts are answered in the
// app (ADR 0131); here they only show as cards.
import { useState } from 'preact/hooks'
import { texts } from '../i18n'
import { acceptRequest, contactRequests, declineRequest, messages, open, people, requestOrigin, sentRequests } from '../core/session'
import type { Msg } from '../core/messages'
import { directKey, parseKey } from '../core/messages'
import { SOS_CARD, sosAsks } from '../core/sos'
import { Avatar } from './Avatar'
import { Button, Row, Section } from './components'
import type { ComponentChildren } from 'preact'
import { GoodTick, SystemCard } from './SystemCard'
import * as Icons from './icons'
import { pane } from './nav'

/** One open request (ADR 0123 §6): who, and whether the own person asked. */
type OpenRequest = { kind: 'contact'; person: string; name: string; origin: string; byUs: false } | { kind: 'sentContact'; person: string; name: string; byUs: true }

/** Everything open, to the person and by it. */
export function openRequests(): OpenRequest[] {
  const out: OpenRequest[] = []
  for (const r of contactRequests.value) out.push({ kind: 'contact', person: r.person, name: r.name, origin: requestOrigin(r), byUs: false })
  for (const r of sentRequests.value) out.push({ kind: 'sentContact', person: r.person, name: r.name, byUs: true })
  return out
}

/** How many requests wait for the own answer. */
export function requestsToMe(): number {
  return openRequests().filter((r) => !r.byUs).length
}

function toChat(person: string) {
  pane.value = 'chat'
  open(directKey(person))
}

/** One request: picture, name, what it is about and its buttons. */
function RequestRow({ r }: { r: OpenRequest }) {
  const pt = texts.people
  const t = texts.place
  const [busy, setBusy] = useState(false)
  const known = people.value.get(r.person)
  return (
    <div class="request-row">
      <Row
        icon={<Avatar id={r.person} kind="person" size={40} image={known?.image ?? null} />}
        title={r.name}
        text={r.byUs ? `${pt.requestAboutContact} · ${t.sharingWaiting}` : pt.requestAboutContact}
      />
      <div class="spot-actions">
        {r.kind === 'contact' && (
          <>
            <Button
              kind="secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                const conv = await acceptRequest(r.person)
                setBusy(false)
                if (conv) {
                  pane.value = 'chat'
                  open(conv)
                }
              }}
            >
              {t.sharingAccept}
            </Button>
            <Button kind="quiet" disabled={busy} onClick={() => void declineRequest(r.person)}>
              {t.sharingDecline}
            </Button>
          </>
        )}
        {known && r.kind !== 'contact' && (
          <Button kind="quiet" onClick={() => toChat(r.person)}>
            {texts.contact.write}
          </Button>
        )}
      </div>
    </div>
  )
}

/** „Anfragen“ (ADR 0123 §6): the open contact requests in one list. „An dich“ above, „Von dir“ below. */
export function RequestsPage() {
  const pt = texts.people
  const all = openRequests()
  const toMe = all.filter((r) => !r.byUs)
  const mine = all.filter((r) => r.byUs)
  return (
    <section class="page">
      <header class="page-head">
        <button type="button" class="icon-btn back-btn" aria-label={texts.nav.back} onClick={() => (pane.value = 'chat')}>
          <Icons.Back />
        </button>
        <h1>{pt.requestsPage}</h1>
      </header>
      <div class="page-body">
        {all.length === 0 && <p class="muted">{pt.requestsNone}</p>}
        {toMe.length > 0 && (
          <Section title={pt.requestsToYou}>
            {toMe.map((r) => (
              <RequestRow key={`${r.kind}-${r.person}`} r={r} />
            ))}
          </Section>
        )}
        {mine.length > 0 && (
          <Section title={pt.requestsFromYou}>
            {mine.map((r) => (
              <RequestRow key={`${r.kind}-${r.person}`} r={r} />
            ))}
          </Section>
        )}
      </div>
    </section>
  )
}

/** Requests wait for the own answer: their number; a click opens the list „Anfragen“. */
export function RequestsLine() {
  const n = requestsToMe()
  if (!n) return null
  return (
    <div class="nav-note crash-card">
      <Row icon={<Icons.Person />} title={texts.people.requestsRow(n)} right={<Icons.Forward size={18} />} onClick={() => (pane.value = 'requests')} />
    </div>
  )
}

/** A step about SOS contacts with the person of the chat (ADR 0123 §5); an open question is answered in the app. */
export function SosEventCard({ m, meta }: { m: Msg; meta?: ComponentChildren }) {
  const { id } = parseKey(m.conv)
  const good = m.sos === SOS_CARD.THEY_YES || m.sos === SOS_CARD.WE_YES
  const newest = !messages.value.some((x) => x.conv === m.conv && x.sos === SOS_CARD.ASKED_US && x.ts > m.ts)
  const open = m.sos === SOS_CARD.ASKED_US && newest && sosAsks.value.some((a) => a.person === id)
  return (
    <SystemCard icon={good ? <GoodTick /> : <Icons.Person size={20} />} title={m.text} good={good} meta={meta}>
      {open && <span class="muted small">{texts.place.answerInApp}</span>}
    </SystemCard>
  )
}
