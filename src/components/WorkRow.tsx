import { useEffect, useId, useRef } from 'react'
import { gsap } from 'gsap'
import { ArrowUpRight, Plus } from 'lucide-react'
import type { ProjectItem } from '../data/projects'

interface WorkRowProps {
  project: ProjectItem
  index: number
  isOpen: boolean
  motionEnabled: boolean
  onToggle: () => void
  onHoverStart: (project: ProjectItem) => void
  onHoverEnd: () => void
}

export default function WorkRow({
  project,
  index,
  isOpen,
  motionEnabled,
  onToggle,
  onHoverStart,
  onHoverEnd,
}: WorkRowProps) {
  const buttonId = useId()
  const panelId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLSpanElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const plusRef = useRef<HTMLSpanElement>(null)
  const hasMountedRef = useRef(false)
  const hasStack = project.stack.length > 0
  const hasLinks = Boolean(project.repoUrl || project.liveUrl)

  // Reset title transform cleanly if motion is turned off
  useEffect(() => {
    if (!motionEnabled && titleRef.current) {
      gsap.set(titleRef.current, { clearProps: 'x' })
    }
  }, [motionEnabled])

  // Animation #4: Smooth Expandable Case-Study Accordion (GSAP + matchMedia)
  useEffect(() => {
    const panel = panelRef.current
    const plus = plusRef.current
    if (!panel) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add(
        {
          reduced: '(prefers-reduced-motion: reduce)',
          animate: '(prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const shouldAnimate =
            motionEnabled && !context.conditions?.reduced && hasMountedRef.current

          if (!shouldAnimate) {
            if (isOpen) {
              panel.hidden = false
              gsap.set(panel, { height: 'auto', opacity: 1 })
              if (plus) gsap.set(plus, { rotation: 45 })
            } else {
              gsap.set(panel, { height: 0, opacity: 0 })
              panel.hidden = true
              if (plus) gsap.set(plus, { rotation: 0 })
            }
            return
          }

          if (isOpen) {
            panel.hidden = false
            gsap.killTweensOf(panel)
            gsap.fromTo(
              panel,
              { height: panel.offsetHeight, opacity: 0 },
              {
                height: 'auto',
                opacity: 1,
                duration: 0.45,
                ease: 'power3.inOut',
                onComplete: () => {
                  gsap.set(panel, { height: 'auto' })
                },
              },
            )
            if (plus) {
              gsap.to(plus, { rotation: 45, duration: 0.35, ease: 'power3.inOut' })
            }
          } else {
            gsap.killTweensOf(panel)
            gsap.to(panel, {
              height: 0,
              opacity: 0,
              duration: 0.4,
              ease: 'power3.inOut',
              onComplete: () => {
                panel.hidden = true
              },
            })
            if (plus) {
              gsap.to(plus, { rotation: 0, duration: 0.35, ease: 'power3.inOut' })
            }
          }
        },
      )
    }, rowRef)

    hasMountedRef.current = true
    return () => ctx.revert()
  }, [isOpen, motionEnabled])

  // Animation #3 (part A): Shift row title x: 8 on hover or keyboard focus
  const shiftTitle = (targetX: number) => {
    if (!titleRef.current) return
    if (!motionEnabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(titleRef.current, { x: 0 })
      return
    }
    gsap.to(titleRef.current, {
      x: targetX,
      duration: 0.3,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  }

  const handlePointerEnter = () => {
    shiftTitle(8)
    if (!isOpen) onHoverStart(project)
  }

  const handlePointerLeave = () => {
    shiftTitle(0)
    onHoverEnd()
  }

  return (
    <div
      ref={rowRef}
      className="border-b border-[var(--hairline)]"
      data-project-row={project.id}
    >
      <button
        id={buttonId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => {
          onHoverEnd()
          onToggle()
        }}
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
        onFocus={() => shiftTitle(8)}
        onBlur={() => shiftTitle(0)}
        className="group grid w-full grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-5 text-left transition-colors hover:bg-[var(--surface-hover)] sm:grid-cols-[3rem_minmax(0,1.1fr)_minmax(0,1fr)_3.5rem_1.75rem] sm:items-center sm:px-2"
      >
        <span
          className={`tabular-mono text-xs ${
            isOpen
              ? 'text-[var(--accent-text)]'
              : 'text-[var(--muted)] group-hover:text-[var(--accent-text)]'
          }`}
        >
          {String(index).padStart(2, '0')}
        </span>

        <span
          ref={titleRef}
          className="inline-block text-base font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-[17px]"
        >
          {project.title}
        </span>

        <span className="col-start-2 text-sm text-[var(--muted)] sm:col-start-auto">
          {project.focus}
        </span>

        <span className="tabular-mono hidden text-right text-xs text-[var(--muted)] sm:block">
          {project.year}
        </span>

        <span
          className={`col-start-3 row-start-1 flex h-6 w-6 items-center justify-center justify-self-end sm:col-start-auto sm:row-start-auto ${
            isOpen
              ? 'text-[var(--accent-text)]'
              : 'text-[var(--muted)] group-hover:text-[var(--accent-text)]'
          }`}
          aria-hidden="true"
        >
          <span ref={plusRef} className="inline-block leading-none">
            <Plus size={16} />
          </span>
        </span>
      </button>

      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!isOpen}
        className="overflow-hidden"
      >
        <div className="grid grid-cols-1 gap-6 pb-7 pt-2 sm:grid-cols-[3rem_minmax(0,1fr)] sm:px-2">
          <div className="hidden sm:block" aria-hidden="true" />

          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <h3 className="tabular-mono text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
                  What I built
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
                  {project.whatIBuilt}
                </p>
              </div>

              <div>
                <h3 className="tabular-mono text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
                  Testing &amp; takeaways
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
                  {project.takeaway}
                </p>
              </div>
            </div>

            {(hasStack || hasLinks) && (
              <div className="flex flex-col gap-4 border-t border-[var(--hairline)] pt-4 sm:flex-row sm:items-center">
                {hasStack && (
                  <p className="tabular-mono text-xs text-[var(--muted)]">
                    {project.stack.join(' · ')}
                  </p>
                )}

                {hasLinks && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium sm:ml-auto">
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="arrow-link inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
                      >
                        <span>Repository</span>
                        <ArrowUpRight className="arrow-icon" size={14} aria-hidden="true" />
                      </a>
                    )}

                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="arrow-link inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
                      >
                        <span>Live site</span>
                        <ArrowUpRight className="arrow-icon" size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
