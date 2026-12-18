// A place someone sent along (a call for help, a spot in a chat). The browser has no map of its own and shares no
// place (ADR 0131); it only shows what arrived and opens it on a map by a button.
import { texts } from '../i18n'

export interface MapPlace {
  latitude: number
  longitude: number
  at: number
  accuracy: number | null
}

/** „10 m“, „250 m“, „3 km“ (as formatAccuracy in the app): rounded so that it does not look more exact than it is. */
export function accuracyText(meters: number): string {
  return meters < 1000 ? texts.location.metres(Math.max(10, Math.floor((meters + 5) / 10) * 10)) : texts.location.kilometres(String(Math.floor((meters + 500) / 1000)))
}

/** The place on a map. The browser has no maps app, so it is OpenStreetMap; opened only by a button. */
export function mapLink(p: MapPlace): string {
  const lat = p.latitude.toFixed(5)
  const lon = p.longitude.toFixed(5)
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`
}
