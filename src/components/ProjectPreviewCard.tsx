import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import type { ProjectItem } from '../data/projects'

interface ProjectPreviewCardProps {
  project: ProjectItem | null
  motionEnabled: boolean
}

export default function ProjectPreviewCard({
  project,
  motionEnabled,
}: ProjectPreviewCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const quickXRef = useRef<((value: number) => gsap.core.Tween) | null>(null)
  const quickYRef = useRef<((value: number) => gsap.core.Tween) | null>(null)

  // Set up gsap.quickTo pointer tracking only on fine-pointer desktop when motion is enabled
  useEffect(() => {
    const card = cardRef.current
    if (!card) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add(
        '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
        () => {
          if (!motionEnabled) return

          gsap.set(card, { x: window.innerWidth * 0.55, y: 240 })
          quickXRef.current = gsap.quickTo(card, 'x', {
            duration: 0.34,
            ease: 'power3.out',
          })
          quickYRef.current = gsap.quickTo(card, 'y', {
            duration: 0.34,
            ease: 'power3.out',
          })

          const onPointerMove = (e: PointerEvent) => {
            const cardWidth = 312
            const cardHeight = 148
            const offsetX = 24
            const offsetY = -cardHeight / 2
            const clampedX = Math.min(
              window.innerWidth - cardWidth - 16,
              Math.max(16, e.clientX + offsetX),
            )
            const clampedY = Math.min(
              window.innerHeight - cardHeight - 16,
              Math.max(16, e.clientY + offsetY),
            )
            quickXRef.current?.(clampedX)
            quickYRef.current?.(clampedY)
          }

          window.addEventListener('pointermove', onPointerMove, { passive: true })
          return () => {
            window.removeEventListener('pointermove', onPointerMove)
            quickXRef.current = null
            quickYRef.current = null
          }
        },
      )
    })

    return () => ctx.revert()
  }, [motionEnabled])

  // Fade/scale preview in and out smoothly
  useEffect(() => {
    const card = cardRef.current
    if (!card) return

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!motionEnabled || prefersReduced || !isFinePointer || !project) {
      gsap.to(card, {
        opacity: 0,
        duration: motionEnabled && !prefersReduced ? 0.18 : 0,
        ease: 'power2.out',
        overwrite: 'auto',
      })
      return
    }

    gsap.to(card, {
      opacity: 1,
      duration: 0.24,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  }, [project, motionEnabled])

  return (
    <div
      ref={cardRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-30 hidden w-[312px] border border-[var(--hairline)] bg-[var(--bg)] p-4 opacity-0 lg:block"
    >
      {project && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-2">
            <span className="tabular-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent-text)]">
              {project.preview.label}
            </span>
            <span className="tabular-mono text-[10px] text-[var(--muted)]">
              {project.year}
            </span>
          </div>

          <div className="tabular-mono space-y-1 text-[11px] leading-snug text-[var(--ink)]">
            {project.preview.lines.map((line) => (
              <div key={line} className="truncate">
                {line}
              </div>
            ))}
          </div>

        </div>
      )}
    </div>
  )
}
