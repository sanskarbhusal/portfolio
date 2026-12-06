import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

interface AuditOverlayProps {
  active: boolean
  motionEnabled: boolean
  viewport: { width: number; height: number }
}

function describeElement(el: Element | null): string {
  if (!el || el === document.body || el === document.documentElement) {
    return 'none (document.body)'
  }
  const tag = el.tagName.toLowerCase()
  const role = el.getAttribute('role')
  const ariaLabel = el.getAttribute('aria-label')
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 28)
  const label = ariaLabel || text
  const roleSuffix = role ? `[role="${role}"]` : ''
  return label ? `<${tag}${roleSuffix}> ${label}` : `<${tag}${roleSuffix}>`
}

export default function AuditOverlay({
  active,
  motionEnabled,
  viewport,
}: AuditOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const [focusedLabel, setFocusedLabel] = useState<string>(() =>
    typeof document !== 'undefined' ? describeElement(document.activeElement) : 'none',
  )

  useEffect(() => {
    if (!active) return

    const updateFocus = () => {
      setFocusedLabel(describeElement(document.activeElement))
    }
    const handleFocusOut = () => {
      window.requestAnimationFrame(updateFocus)
    }

    updateFocus()
    document.addEventListener('focusin', updateFocus)
    document.addEventListener('focusout', handleFocusOut)
    return () => {
      document.removeEventListener('focusin', updateFocus)
      document.removeEventListener('focusout', handleFocusOut)
    }
  }, [active])

  // Animation #5: Smooth GSAP fade/slide for architectural rulers and audit HUD
  useEffect(() => {
    if (!active || !overlayRef.current) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add(
        {
          reduced: '(prefers-reduced-motion: reduce)',
          animate: '(prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const shouldAnimate = motionEnabled && !context.conditions?.reduced
          if (!shouldAnimate) {
            gsap.set('[data-audit-piece]', { opacity: 1, y: 0, clearProps: 'transform' })
            return
          }

          gsap.fromTo(
            '[data-audit-ruler]',
            { opacity: 0, y: -8 },
            { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform' },
          )
          gsap.fromTo(
            '[data-audit-hud]',
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform' },
          )
        },
      )
    }, overlayRef)

    return () => ctx.revert()
  }, [active, motionEnabled])

  if (!active) return null

  return (
    <div ref={overlayRef} className="pointer-events-none fixed inset-0 z-40">
      {/* Subtle top architectural width ruler */}
      <div
        data-audit-piece
        data-audit-ruler
        aria-hidden="true"
        className="fixed inset-x-0 top-0 h-5 border-b border-[var(--accent)] bg-[var(--bg)]"
      >
        <div className="mx-auto flex h-full max-w-[960px] items-center justify-between border-x border-dashed border-[var(--accent)] px-2 tabular-mono text-[10px] text-[var(--accent-text)]">
          <span>0px</span>
          <span>col: max-w 960px</span>
          <span>{viewport.width}px</span>
        </div>
      </div>

      {/* Live DOM QA Audit Readout */}
      <aside
        data-audit-piece
        data-audit-hud
        aria-label="UI Audit telemetry"
        className="fixed right-4 bottom-4 max-w-[calc(100vw-2rem)] border border-[var(--accent)] bg-[var(--bg)] px-3.5 py-2.5 tabular-mono text-[11px] text-[var(--ink)]"
      >
        <div className="flex items-center justify-between gap-6 border-b border-[var(--hairline)] pb-1.5 text-[10px] uppercase tracking-[0.06em] text-[var(--accent-text)]">
          <span>Audit UI Active</span>
          <span>Esc to exit</span>
        </div>

        <dl className="mt-2 space-y-1">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[var(--muted)]">viewport</dt>
            <dd className="text-[var(--ink)]">
              {viewport.width} × {viewport.height}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[var(--muted)]">focus</dt>
            <dd
              data-audit-focus
              className="max-w-[220px] truncate text-[var(--accent-text)]"
              title={focusedLabel}
            >
              {focusedLabel}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[var(--muted)]">landmarks</dt>
            <dd className="text-[var(--ink)]">header · nav · main · footer</dd>
          </div>
        </dl>
      </aside>
    </div>
  )
}
