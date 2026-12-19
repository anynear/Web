// Sides (ADR 0130 §4): a circle or a contact belongs to exactly one side, private ('') or one organisation. Pure
// logic, as in the app (AppController.sideOfPerson): the assignments come from the core, known without a connection.

/** `c:<circle ID>` or `p:<person ID>` → ID of the organisation; what is missing is private. */
export type Assignments = ReadonlyMap<string, string>

export interface SidePerson {
  id: string
  circles: readonly string[]
  contact: boolean
}

export function sideOfCircle(assign: Assignments, circleId: string): string {
  return assign.get(`c:${circleId}`) ?? ''
}

/**
 * A contact is on the side it was put on. One never put anywhere is private when added as a contact, otherwise on
 * the side of its circles if they all are on the same one.
 */
export function sideOfPerson(assign: Assignments, p: SidePerson | undefined, id: string): string {
  const put = assign.get(`p:${id}`)
  if (put !== undefined) return put
  if (!p || p.contact || p.circles.length === 0) return ''
  const sides = new Set(p.circles.map((c) => sideOfCircle(assign, c)))
  return sides.size === 1 ? [...sides][0] : ''
}

/** Side of a conversation key (`c:<circle>` or `d:<person>`). */
export function sideOfConv(assign: Assignments, key: string, person: (id: string) => SidePerson | undefined): string {
  const id = key.slice(2)
  return key.startsWith('c:') ? sideOfCircle(assign, id) : sideOfPerson(assign, person(id), id)
}

/** The side to show: [wanted] if the person still has that organisation, otherwise private. */
export function validSide(wanted: string, orgs: readonly { org: string }[]): string {
  return wanted && orgs.some((o) => o.org === wanted) ? wanted : ''
}
