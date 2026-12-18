// Small menu behind a button: closes on a click elsewhere and on Escape.
import { useSignal } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import type { ComponentChildren } from 'preact'

export interface MenuEntry {
  label: string
  icon?: ComponentChildren
  action: () => void
  /** A line above this entry. */
  split?: boolean
}

export function Menu({ label, button, items, class: cls = 'icon-btn' }: { label: string; button: ComponentChildren; items: MenuEntry[]; class?: string }) {
  const shown = useSignal(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!shown.value) return
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) shown.value = false
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') shown.value = false
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [shown.value])
  return (
    <div class="menu-box" ref={box}>
      <button type="button" class={cls} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={shown.value} onClick={() => (shown.value = !shown.value)}>
        {button}
      </button>
      {shown.value && (
        <div class="menu" role="menu">
          {items.map((it) => (
            <>
              {it.split && <hr />}
              <button
                type="button"
                role="menuitem"
                class="menu-item"
                onClick={() => {
                  shown.value = false
                  it.action()
                }}
              >
                {it.icon}
                <span>{it.label}</span>
              </button>
            </>
          ))}
        </div>
      )}
    </div>
  )
}
