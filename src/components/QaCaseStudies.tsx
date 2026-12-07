import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowUpRight, Check, ChevronDown, Focus, Keyboard, Play } from 'lucide-react'
import type { gsap } from 'gsap'
import KeyboardReplay from './KeyboardReplay'
import TcpReplay from './TcpReplay'

interface QaCaseStudiesProps {
  auditMode: boolean
  motionEnabled: boolean
  gsapEngine?: typeof gsap
  onToggleAudit: () => void
}

export default function QaCaseStudies({ auditMode, motionEnabled, gsapEngine, onToggleAudit }: QaCaseStudiesProps) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [showReplay, setShowReplay] = useState(true)
  const [replayRun, setReplayRun] = useState(0)
  const [notesOpen, setNotesOpen] = useState(false)
  const [focusReturned, setFocusReturned] = useState<boolean | null>(null)

  const startReplay = () => {
    setShowReplay(true)
    setReplayRun((run) => run + 1)
    setNotesOpen(false)
    setFocusReturned(null)
  }

  const closeAndCheckFocus = () => {
    setNotesOpen(false)
    trigger.current?.focus()
    setFocusReturned(document.activeElement === trigger.current)
  }

  const closeNotesOnEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !notesOpen) return

    event.preventDefault()
    event.stopPropagation()
    closeAndCheckFocus()
  }

  const focusMessage = focusReturned === null
    ? 'Run the check to see where focus returns.'
    : focusReturned
      ? 'Passed. Notes closed and focus returned.'
      : 'Focus did not return to the project button.'

  return (
    <section id="qa" aria-labelledby="qa-heading" className="portfolio-section border-y border-[var(--hairline)]">
      <h2 id="qa-heading" data-scroll-reveal className="section-heading mb-6 sm:mb-8">QA Case Studies</h2>

      <article data-scroll-reveal className="grid rounded-xl border border-[var(--hairline)] bg-[var(--surface)] lg:grid-cols-2">
        <div className="min-w-0 p-5 sm:p-7">
          <h3 className="text-2xl font-bold leading-tight tracking-[-0.025em] sm:text-3xl">Restoring keyboard focus</h3>
          <dl className="qa-findings">
            <div>
              <dt>Problem</dt>
              <dd>Pressing Escape closed a project dialog, but the keyboard highlight disappeared. I lost my place in the project list.</dd>
            </div>
            <div>
              <dt>Fix</dt>
              <dd>Return keyboard focus to the project button that opened the dialog.</dd>
            </div>
            <div>
              <dt>How I verified it</dt>
              <dd>A Playwright test opens a project, presses Escape from a link inside, and checks that the project button gets focus again.</dd>
            </div>
          </dl>
          <button
            type="button"
            aria-pressed={auditMode}
            onClick={onToggleAudit}
            className="mt-5 inline-flex items-center gap-2 text-left text-sm font-medium text-[var(--accent-text)] underline underline-offset-4"
          >
            <Focus size={16} aria-hidden="true" />
            Track focus with Audit UI
          </button>
        </div>

        <div className="qa-demo min-w-0 rounded-b-xl border-t border-[var(--hairline)] p-5 sm:p-7 lg:rounded-l-none lg:rounded-tr-xl lg:border-t-0 lg:border-l">
          <h4 className="mb-3 text-base font-bold">Keyboard focus demo</h4>
          <div role="group" aria-label="Keyboard demo options" className="mb-4 flex flex-wrap gap-2">
            <button type="button" aria-pressed={showReplay} onClick={startReplay} className="qa-demo-option">
              <Play size={16} aria-hidden="true" />
              Watch before and after
            </button>
            <button type="button" aria-pressed={!showReplay} onClick={() => setShowReplay(false)} className="qa-demo-option">
              <Keyboard size={16} aria-hidden="true" />
              Try with your keyboard
            </button>
          </div>

          {showReplay ? (
            <KeyboardReplay key={replayRun} playing={replayRun > 0} gsapEngine={gsapEngine} />
          ) : (
            <div onKeyDown={closeNotesOnEscape}>
              <p className="mb-3 text-sm leading-relaxed text-[var(--muted)]">
                Press <kbd>Tab</kbd> to reach Test notes, then <kbd>Enter</kbd> to open it. Tab to the
                link and press <kbd>Escape</kbd>. The focus outline should return to Test notes.
              </p>
              <button
                ref={trigger}
                type="button"
                aria-expanded={notesOpen}
                aria-controls="qa-test-notes"
                data-restored={focusReturned === true}
                onClick={() => {
                  setNotesOpen((open) => !open)
                  setFocusReturned(null)
                }}
                className="qa-demo-trigger flex w-full items-center justify-between gap-3 rounded-md border border-[var(--hairline)] bg-[var(--bg)] px-4 py-3 text-left text-sm font-medium"
              >
                Test notes
                <ChevronDown size={16} aria-hidden="true" className={notesOpen ? 'qa-demo-chevron rotate-180' : 'qa-demo-chevron'} />
              </button>
              <div id="qa-test-notes" inert={!notesOpen} data-open={notesOpen} className="portfolio-disclosure grid">
                <div className="min-h-0 overflow-hidden">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-2 py-3 text-sm">
                    <a href="#work" className="inline-flex items-center gap-1 text-[var(--accent-text)] underline underline-offset-4">
                      Open the project cards
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                    <button type="button" className="text-[var(--accent-text)] underline underline-offset-4" onClick={closeAndCheckFocus}>
                      Close and check focus
                    </button>
                  </div>
                </div>
              </div>
              <p role="status" data-passed={focusReturned === true} className="qa-demo-result mt-3 flex min-h-5 items-center gap-2 text-sm">
                {focusReturned === true && <Check size={16} aria-hidden="true" />}
                {focusMessage}
              </p>
            </div>
          )}
        </div>
      </article>

      <article data-scroll-reveal className="mt-5 grid rounded-xl border border-[var(--hairline)] bg-[var(--surface)] lg:grid-cols-2">
        <div className="min-w-0 p-5 sm:p-7">
          <h3 className="text-2xl font-bold leading-tight tracking-[-0.025em] sm:text-3xl">Testing concurrent server requests</h3>
          <dl className="qa-findings">
            <div>
              <dt>Goal</dt>
              <dd>Find out how a TCP authentication server handles multiple requests at the same time.</dd>
            </div>
            <div>
              <dt>Test method</dt>
              <dd>I built a Java tool that sends overlapping requests, counts successful replies, and stops when the server returns an error.</dd>
            </div>
            <div>
              <dt>Sample result</dt>
              <dd>In the simulation, two requests succeed and the third returns an error. The tool ends the run with a count of two.</dd>
            </div>
          </dl>
        </div>
        <div className="qa-demo min-w-0 rounded-b-xl border-t border-[var(--hairline)] p-5 sm:p-7 lg:rounded-l-none lg:rounded-tr-xl lg:border-t-0 lg:border-l">
          <TcpReplay motionEnabled={motionEnabled} />
        </div>
      </article>

      <div data-scroll-reveal className="mt-6 border-t border-[var(--hairline)] pt-5">
        <h3 className="text-base font-bold">Automated checks on this portfolio</h3>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold">6 viewport widths</dt>
            <dd className="mt-1 leading-relaxed text-[var(--muted)]">Playwright checks for horizontal overflow from 320 to 1920 px.</dd>
          </div>
          <div>
            <dt className="font-semibold">4 accessibility test states</dt>
            <dd className="mt-1 leading-relaxed text-[var(--muted)]">axe-core checks combinations of light and dark themes, Audit UI, the project dialog, and the keyboard demo.</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
