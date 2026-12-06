import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowUpRight, Check, ChevronDown, Focus, Play } from 'lucide-react'
import KeyboardReplay from './KeyboardReplay'
import TcpReplay from './TcpReplay'

interface QaCaseStudiesProps {
  auditMode: boolean
  motionEnabled: boolean
  onToggleAudit: () => void
}

export default function QaCaseStudies({ auditMode, motionEnabled, onToggleAudit }: QaCaseStudiesProps) {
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
    ? 'Waiting for the Escape check.'
    : focusReturned
      ? 'Passed. Notes closed and focus returned.'
      : 'Focus did not return to the project button.'

  return (
    <section id="qa" aria-labelledby="qa-heading" className="border-y border-[var(--hairline)] py-10 sm:py-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 id="qa-heading" className="text-lg font-bold tracking-[-0.02em]">QA case studies</h2>
        <a href="#work" className="text-sm text-[var(--accent-text)] underline underline-offset-4">
          All projects
        </a>
      </div>

      <article className="mt-5 grid overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--surface)] md:grid-cols-[0.9fr_1.1fr]">
        <div className="p-5 sm:p-8">
          <h3 className="text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl">Where did focus go?</h3>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            I opened a project on this site, tabbed to a link, and pressed Escape. The panel closed.
            Focus disappeared with the link, so I lost my place in the list.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            I fixed it by returning focus to the project button. A Playwright check repeats those
            keystrokes and verifies which element has focus at the end.
          </p>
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

        <div className="qa-demo min-w-0 border-t border-[var(--hairline)] p-5 sm:p-7 md:border-t-0 md:border-l">
          <div role="group" aria-label="Keyboard example" className="mb-4 flex flex-wrap gap-2">
            <button type="button" aria-pressed={showReplay} onClick={startReplay} className="qa-demo-option inline-flex items-center gap-1.5">
              <Play size={13} aria-hidden="true" />
              Replay the bug
            </button>
            <button type="button" aria-pressed={!showReplay} onClick={() => setShowReplay(false)} className="qa-demo-option">
              Try it yourself
            </button>
          </div>

          {showReplay ? (
            <KeyboardReplay key={replayRun} playing={replayRun > 0} motionEnabled={motionEnabled} />
          ) : (
            <div onKeyDown={closeNotesOnEscape}>
              <p className="mb-3 text-sm leading-relaxed text-[var(--muted)]">
                Press <kbd>Tab</kbd> to reach Test notes, then <kbd>Enter</kbd> to open it. Tab to the
                link and press <kbd>Escape</kbd>.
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
                <ChevronDown size={16} aria-hidden="true" className={notesOpen ? 'rotate-180' : undefined} />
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

      <article className="mt-5 grid gap-x-8 gap-y-5 rounded-xl border border-[var(--hairline)] p-5 sm:p-8 md:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h3 className="text-2xl font-bold tracking-[-0.025em] sm:text-3xl">When requests arrive together</h3>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            I wanted to see how an authentication server handled overlapping requests. I wrote a Java
            tool that sends them together, counts the replies that succeed, and stops at the first error.
          </p>
          <p className="mt-3 text-sm text-[var(--muted)]">The replay runs through three sample responses.</p>
        </div>
        <TcpReplay motionEnabled={motionEnabled} />
      </article>

      <details className="mt-5 text-sm text-[var(--muted)]">
        <summary className="w-fit cursor-pointer font-medium text-[var(--ink)]">Other checks I can repeat</summary>
        <p className="mt-2 max-w-prose leading-relaxed">
          Playwright checks five viewport widths for horizontal scrolling. axe-core scans the light,
          dark, expanded, and Audit UI views for selected accessibility rules.
        </p>
      </details>
    </section>
  )
}
