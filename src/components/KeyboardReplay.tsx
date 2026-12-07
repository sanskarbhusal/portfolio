import { useLayoutEffect, useRef, useState } from 'react'
import type { gsap } from 'gsap'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import QaOutput, { type QaResult } from './QaOutput'

const phases = {
  ready: { label: 'READY', message: 'Replay both versions to see where focus goes.' },
  before: { label: 'RUN', message: 'Before the fix. The project opens.' },
  link: { label: 'RUN', message: 'Tab moves focus to the link inside.' },
  lost: { label: 'FAIL', message: 'Escape closes the panel. Focus is lost.' },
  after: { label: 'RUN', message: 'After the fix. Focus starts on the link again.' },
  restored: { label: 'PASS', message: 'Escape closes the panel. Focus returns to the project button.' },
} satisfies Record<string, QaResult>

interface KeyboardReplayProps {
  playing: boolean
  gsapEngine?: typeof gsap
}

export default function KeyboardReplay({ playing, gsapEngine }: KeyboardReplayProps) {
  const scene = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const outline = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<keyof typeof phases>('ready')

  useLayoutEffect(() => {
    const container = scene.current
    const content = panel.current
    const focusRing = outline.current
    if (!playing || !gsapEngine || !container || !content || !focusRing) return

    const context = gsapEngine.context(() => {
      const timeline = gsapEngine.timeline({ defaults: { ease: 'power2.inOut' } })
      timeline
        .set(content, { autoAlpha: 0, y: -5 })
        .set(focusRing, { y: 0, autoAlpha: 1 })
        .call(() => setPhase('before'))
        .to(content, { autoAlpha: 1, y: 0, duration: 0.24 }, 0.18)
        .call(() => setPhase('link'), [], 0.55)
        .to(focusRing, { y: () => content.offsetTop, duration: 0.46 }, 0.55)
        .to(content, { autoAlpha: 0, y: -5, duration: 0.23 }, 1.27)
        .to(focusRing, { autoAlpha: 0, duration: 0.23 }, 1.27)
        .call(() => setPhase('lost'), [], 1.5)
        .call(() => setPhase('after'), [], 2.02)
        .to([content, focusRing], { autoAlpha: 1, duration: 0.24 }, 2.02)
        .set(content, { y: 0 }, 2.02)
        .to(content, { autoAlpha: 0, y: -5, duration: 0.24 }, 2.72)
        .to(focusRing, { y: 0, duration: 0.46 }, 2.72)
        .call(() => setPhase('restored'), [], 3.18)
    }, container)

    return () => context.revert()
  }, [playing, gsapEngine])

  if (!playing) {
    return <p className="text-sm leading-relaxed text-[var(--muted)]">Watch where the focus outline goes when the project closes.</p>
  }

  if (!gsapEngine) {
    return (
      <QaOutput results={[
        { ...phases.lost, message: `Before the fix. ${phases.lost.message}` },
        { ...phases.restored, message: `After the fix. ${phases.restored.message}` },
      ]} />
    )
  }

  return (
    <>
      <div ref={scene} aria-hidden="true" className="relative grid gap-3 rounded-md">
        <div className="qa-replay-row">
          Project notes <ChevronDown size={16} />
        </div>
        <div ref={panel} className="qa-replay-row text-[var(--muted)]">
          Link inside the project <ArrowUpRight size={15} />
        </div>
        <div ref={outline} data-restored={phase === 'restored'} className="qa-replay-focus" />
      </div>
      <QaOutput results={[phases[phase]]} />
    </>
  )
}
