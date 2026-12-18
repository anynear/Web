// The levels of sharing a place (ADR 0121 §24), as the cards in a chat carry them. The web app only reads them: who
// sees whom is set in the app on the phone (ADR 0131).

/** The four levels: every level includes the ones before. */
export type Level = 'off' | 'when' | 'area' | 'exact'

export const LEVELS: Level[] = ['off', 'when', 'area', 'exact']

/** The level in ANMP (`AnmpPlace`). */
export function wireOf(level: Level): number {
  return LEVELS.indexOf(level)
}

export function levelOfWire(wire: number): Level {
  return LEVELS[wire] ?? 'off'
}
