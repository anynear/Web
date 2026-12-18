// Cards in the chat about places (ADR 0121 §26, §28; SpotCard, MutualPlaceCard of the app). The web app shares no
// place and answers no question about it (ADR 0131): the cards stay readable and point to the app on the phone. A
// place someone sent opens on a map by a button.
import { texts } from '../i18n'
import { messages, personName } from '../core/session'
import { mapLink } from '../core/mapPlace'
import { wireOf } from '../core/sharing'
import { SPOT, answerTo, answersQuestion, newestShare } from '../core/spots'
import type { Msg } from '../core/messages'
import { parseKey } from '../core/messages'
import { formatTime } from './format'
import type { ComponentChildren } from 'preact'
import { GoodTick, SystemCard } from './SystemCard'
import * as Icons from './icons'

// --- Cards in the chat (ADR 0121 §26) ----------------------------------------------------------------------------

/**
 * A message about a place as a card in the middle, the same for sender and reader; it names who it is from. The
 * browser shows no map: a place opens on OpenStreetMap over the button, as before.
 */
export function SpotEvent({ m, meta }: { m: Msg; meta?: ComponentChildren }) {
  const s = m.spot!
  const t = texts.place
  const who = personName(m.fromPerson, m.fromName)
  const all = messages.value
  if (s.kind >= SPOT.SHARE && s.kind <= SPOT.WITHDRAWN) return <MutualCard m={m} who={who} all={all} meta={meta} />
  if (s.kind === SPOT.ALL) {
    const over = !!s.until && s.until <= Date.now()
    return (
      <SystemCard icon={<Icons.Circle size={20} />} title={over ? t.shareAllOver : s.until ? t.shareAllUntil(formatTime(s.until)) : t.shareAll} meta={meta}>
        <span class="muted small">{m.outgoing ? t.spotByOwn : t.spotBy(who)}</span>
        {!over && !m.outgoing && <span class="muted small">{t.shareAllHint}</span>}
      </SystemCard>
    )
  }
  const arrived = s.kind === SPOT.ARRIVED
  const ask = s.kind === SPOT.ASK
  const title =
    s.kind === SPOT.MEET
      ? s.label
        ? t.spotMeetText(s.label)
        : t.spotMeet
      : ask
        ? m.outgoing
          ? t.spotAskOwn
          : t.spotAskBy(who)
        : arrived
          ? m.outgoing
            ? t.arrivedOwn
            : t.arrivedBy(who)
          : m.outgoing
            ? t.spotHereOwn
            : t.spotHere(who)
  const place = s.latitude != null && s.longitude != null
  const answer = ask ? answerTo(m, all) : undefined
  const direct = parseKey(m.conv).kind === 'direct'
  return (
    <SystemCard icon={arrived ? <GoodTick /> : <Icons.Map size={20} />} title={title} good={arrived} meta={meta}>
      {s.kind === SPOT.MEET && <span class="muted small">{m.outgoing ? t.spotByOwn : t.spotBy(who)}</span>}
      {arrived && s.label && <span>{s.label}</span>}
      {place && (
        <a
          class={`btn btn-secondary spot-map ${arrived ? 'done' : ''}`}
          href={mapLink({ latitude: s.latitude!, longitude: s.longitude!, at: s.at ?? 0, accuracy: null })}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icons.Map size={18} /> {t.showOnMap}
        </a>
      )}
      {place && !arrived && !!s.at && <span class="muted small">{t.spotFrom(formatTime(s.at))}</span>}
      {arrived && <span class="muted small">{t.arrivedDone}</span>}
      {ask &&
        (answer && !m.outgoing ? (
          <span class="muted small">{t.spotAnsweredOwn(formatTime(answer.ts))}</span>
        ) : answer && direct ? (
          <span class="muted small">{t.spotAnsweredBy(personName(answer.fromPerson, answer.fromName), formatTime(answer.ts))}</span>
        ) : (
          <>
            {(!m.outgoing || direct) && <div class="spot-empty">{t.spotNoPlaceYet}</div>}
            {!m.outgoing && <span class="muted small">{t.spotAnswerHint}</span>}
          </>
        ))}
    </SystemCard>
  )
}

/** The question to see each other and its answer as cards (ADR 0121 §28). */
function MutualCard({ m, who, all, meta }: { m: Msg; who: string; all: Msg[]; meta?: ComponentChildren }) {
  const t = texts.place
  const s = m.spot!
  const { kind: convKind, id } = parseKey(m.conv)
  const other = convKind === 'direct' ? personName(id) : who
  const exact = s.level === wireOf('exact')
  let title: string
  let good = false
  if (s.kind === SPOT.SHARE) title = m.outgoing ? t.sharingAskedOwn(other, exact) : t.mutualAskBy(who, exact)
  else if (s.kind === SPOT.SHARED) {
    const yes = (s.level ?? 0) > 0
    // An answer follows a question of the other side; older apps also sent it later to lower or end.
    if (!answersQuestion(m, all)) title = m.outgoing ? t.mutualLoweredOwn(other, yes) : t.mutualLoweredBy(who, yes)
    else if (yes) {
      good = true
      title = m.outgoing ? t.sharingAcceptedOwn(exact) : t.sharingAcceptedBy(who, exact)
    } else title = m.outgoing ? t.sharingDeclinedOwn : t.sharingDeclinedBy(who)
  } else if (s.kind === SPOT.ENDED) title = m.outgoing ? t.sharingEndedOwn : t.sharingEndedBy(who)
  else title = m.outgoing ? t.sharingWithdrawnOwn : t.sharingWithdrawnBy(who)
  // The newest question still without an answer: it is answered or taken back in the app.
  const open = s.kind === SPOT.SHARE && newestShare(m, all) && !all.some((x) => x.conv === m.conv && x.ts > m.ts && x.spot && x.spot.kind > SPOT.SHARE && x.spot.kind <= SPOT.WITHDRAWN)
  return (
    <SystemCard icon={good ? <GoodTick /> : s.kind === SPOT.SHARE ? <Icons.Map size={20} /> : <Icons.Close size={20} />} title={title} good={good} meta={meta}>
      {open && <span class="muted small">{m.outgoing ? t.sharingWaiting : t.answerInApp}</span>}
    </SystemCard>
  )
}
