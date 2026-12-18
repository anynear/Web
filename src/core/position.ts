// Approximate position of the browser, only for the radio area when setting up a radio (ADR 0054 §1b). The web app
// itself shares no location (ADR 0131).
import { signal } from '@preact/signals'

/** May the page read the location? `unknown`: the browser does not say beforehand (without Permissions API). */
export const locationPermission = signal<PermissionState | 'unknown'>('unknown')

let watching = false

/** Follows the permission from the first call on. */
export async function watchLocationPermission() {
  if (watching) return
  watching = true
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' })
    locationPermission.value = status.state
    status.addEventListener('change', () => (locationPermission.value = status.state))
  } catch {
    // Without Permissions API: only asking shows whether it works.
  }
}

/** Asks only if not yet decided. */
export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('geolocation'))
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, maximumAge: 10 * 60_000, timeout: 20_000 })
  })
}
