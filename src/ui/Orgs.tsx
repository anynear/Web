// Organisations of the person in the settings and „Gehört zu“ on the page of a circle or contact (ADR 0130 §4), as in
// the app (ui/OrganisationsUi.kt). There may be several organisations; each has its own row and is left on its own.
import { useSignal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import { texts } from '../i18n'
import { assignSide, channelSide, circleSide, leaveOrg, organisations, personSide, refreshOrgs, type OrgView } from '../core/orgs'
import { Button, Dialog, Row, Section, Spinner } from './components'
import * as Icons from './icons'
import { Avatar } from './Avatar'
import { dialog } from './nav'

export function OrganisationsSection() {
  const leaving = useSignal<OrgView | null>(null)
  useEffect(() => void refreshOrgs(), [])
  const none = organisations.value.length === 0
  return (
    <Section id="organisations" title={texts.login.orgsTitle} footer={none ? texts.login.orgsNoneFooter : texts.login.orgsFooter}>
      {organisations.value.map((o) => (
        <Row
          key={o.org}
          icon={<Avatar id={o.org} kind="circle" size={32} />}
          title={o.name}
          text={o.gone ? texts.login.orgGone : [o.memberName, o.memberEmail].filter(Boolean).join(' · ') || undefined}
          right={
            <Button kind="quiet" onClick={() => (leaving.value = o)}>
              {o.gone ? texts.login.orgRemove : texts.login.orgLeave}
            </Button>
          }
        />
      ))}
      <Row icon={<Icons.Plus />} title={texts.login.orgLinkRow} text={texts.login.orgLinkHint} onClick={() => (dialog.value = 'linkOrg')} />
      {leaving.value && <LeaveOrg o={leaving.value} onClose={() => (leaving.value = null)} />}
    </Section>
  )
}

/** Where organisations are run (ADR 0130); VITE_ORG_CONSOLE_URL for local tests. */
const ORG_CONSOLE_URL: string = import.meta.env.VITE_ORG_CONSOLE_URL ?? 'https://org.anynear.app'

/**
 * „Organisation verknüpfen“: the link is made with the app on the phone, which scans the code the organisation shows
 * after signing in there. The organisation then appears here by itself, it belongs to the person, not to one device.
 */
export function LinkOrg({ close }: { close: () => void }) {
  return (
    <Dialog title={texts.login.orgLinkRow} onClose={close}>
      <div class="dialog-body">
        <p>{texts.login.orgLinkText}</p>
        <p class="muted">{texts.login.orgLinkAfter}</p>
        <div class="dialog-actions">
          <Button kind="quiet" onClick={close}>
            {texts.nav.close}
          </Button>
          <Button
            kind="main"
            onClick={() => {
              window.open(ORG_CONSOLE_URL, '_blank', 'noopener')
              close()
            }}
          >
            {texts.login.orgLinkOpen}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

function LeaveOrg({ o, onClose }: { o: OrgView; onClose: () => void }) {
  const busy = useSignal(false)
  const error = useSignal('')
  async function leave() {
    busy.value = true
    error.value = ''
    const r = await leaveOrg(o.org).catch(() => 'offline' as const)
    busy.value = false
    if (r === 'ok') return onClose()
    error.value =
      r === 'locked' ? texts.login.locked : r === 'rejected' ? texts.login.orgLeaveRejected : r === 'too-many' ? texts.login.tooMany : r === 'no-chain' ? texts.login.noChain : texts.login.orgLeaveOffline
  }
  return (
    <Dialog title={texts.login.orgLeaveTitle(o.name)} onClose={() => !busy.value && onClose()}>
      <div class="dialog-body">
        <p>{o.gone ? texts.login.orgGoneText : texts.login.orgLeaveText}</p>
        {busy.value && <Spinner />}
        {error.value && <p class="error">{error.value}</p>}
        <div class="dialog-actions">
          <Button kind="quiet" onClick={onClose} disabled={busy.value}>
            {texts.common.cancel}
          </Button>
          <Button kind="danger" onClick={() => void leave()} disabled={busy.value}>
            {o.gone ? texts.login.orgRemove : texts.login.orgLeave}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

/** „Gehört zu“: private or one of the organisations. Hidden for a person without an organisation. */
export function SideRow({ kind, id }: { kind: 'c' | 'p' | 'a'; id: string }) {
  const picking = useSignal(false)
  if (organisations.value.length === 0) return null
  const options = [{ org: '', name: texts.shell.personal }, ...organisations.value.map((o) => ({ org: o.org, name: o.name }))]
  const side = kind === 'c' ? circleSide(id) : kind === 'a' ? channelSide(id) : personSide(id)
  return (
    <Section>
      <Row icon={<Icons.Circle />} title={texts.login.sideRow} text={options.find((o) => o.org === side)?.name} onClick={() => (picking.value = true)} />
      {picking.value && (
        <Dialog title={texts.login.sideTitle} onClose={() => (picking.value = false)}>
          <div class="dialog-body">
            {options.map((o) => (
              <Row
                key={o.org}
                title={o.name}
                right={o.org === side ? <Icons.Details /> : undefined}
                onClick={() => {
                  void assignSide(kind, id, o.org)
                  picking.value = false
                }}
              />
            ))}
            <p class="muted">{texts.login.sideFooter}</p>
          </div>
        </Dialog>
      )}
    </Section>
  )
}
