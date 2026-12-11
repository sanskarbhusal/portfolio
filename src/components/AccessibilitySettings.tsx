import { useEffect, useId, useRef, useState } from 'react'
import { Accessibility } from 'lucide-react'

interface AccessibilitySettingsProps {
  reducedMotion: boolean
  systemReducedMotion: boolean
  darkTheme: boolean
  largerText: boolean
  onToggleMotion: () => void
  onToggleTheme: () => void
  onToggleTextSize: () => void
}

export default function AccessibilitySettings({
  reducedMotion,
  systemReducedMotion,
  darkTheme,
  largerText,
  onToggleMotion,
  onToggleTheme,
  onToggleTextSize,
}: AccessibilitySettingsProps) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const systemNoteId = useId()

  useEffect(() => {
    if (!open) return

    const handleOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePress)
    return () => document.removeEventListener('pointerdown', handleOutsidePress)
  }, [open])

  const options = [
    { label: 'Reduce motion', enabled: reducedMotion, disabled: systemReducedMotion, toggle: onToggleMotion },
    { label: 'Dark theme', enabled: darkTheme, toggle: onToggleTheme },
    { label: 'Larger text', enabled: largerText, toggle: onToggleTextSize },
  ]

  return (
    <div
      ref={wrapper}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        trigger.current?.focus({ preventScroll: true })
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="nav-control"
        aria-label="Accessibility settings"
        title="Accessibility settings"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <Accessibility size={19} aria-hidden="true" />
      </button>

      <div id={panelId} className="accessibility-settings-panel" role="group" aria-label="Accessibility settings" hidden={!open}>
        <p className="px-2 pt-1 pb-2 font-semibold">Accessibility settings</p>
        {options.map(({ label, enabled, disabled, toggle }) => (
          <button
            key={label}
            type="button"
            className="accessibility-option"
            aria-pressed={enabled}
            aria-describedby={disabled ? systemNoteId : undefined}
            disabled={disabled}
            onClick={toggle}
          >
            {label}
            <span aria-hidden="true">{enabled ? 'On' : 'Off'}</span>
          </button>
        ))}
        {systemReducedMotion && (
          <p id={systemNoteId} className="px-2 pt-2 text-xs text-[var(--muted)]">
            Your device has reduced motion turned on.
          </p>
        )}
      </div>
    </div>
  )
}
