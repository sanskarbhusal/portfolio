import { useEffect, useState } from 'react'
import { Check, Circle, Play, X } from 'lucide-react'
import QaOutput, { type QaResult } from './QaOutput'

const responses = ['Success', 'Success', 'Server error'] as const

export default function TcpReplay({ motionEnabled }: { motionEnabled: boolean }) {
  const [{ run, received }, setReplay] = useState({ run: 0, received: -1 })
  const finished = received === responses.length
  const result: QaResult = finished
    ? { label: 'STOP', message: '2 successful responses. Stopped at the first error.' }
    : received < 0
      ? { label: 'READY', message: 'Three requests will be sent together.' }
      : { label: 'RUN', message: 'Requests sent. Waiting for responses.' }

  useEffect(() => {
    if (received < 0 || finished) return

    const timer = window.setTimeout(
      () => setReplay((current) => current.run === run
        ? { run, received: motionEnabled ? received + 1 : responses.length }
        : current),
      motionEnabled ? 430 : 0,
    )
    return () => window.clearTimeout(timer)
  }, [run, received, finished, motionEnabled])

  return (
    <div className="qa-request-replay min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-base font-bold">Simulated request replay</h4>
        <button
          type="button"
          onClick={() => setReplay((current) => ({
            run: current.run + 1,
            received: motionEnabled ? 0 : responses.length,
          }))}
          className="portfolio-action"
        >
          <Play size={16} aria-hidden="true" />
          {received < 0 ? 'Run sample' : 'Replay sample'}
        </button>
      </div>

      <ol key={run} aria-label="Simulated requests" className="space-y-2 font-mono text-xs">
        {responses.map((response, index) => {
          const settled = received > index
          const failed = settled && response === 'Server error'
          const Icon = failed ? X : settled ? Check : Circle
          const state = failed ? 'error' : settled ? 'success' : received >= 0 ? 'sent' : 'idle'

          return (
            <li key={index} data-request={state} className="qa-request grid items-center gap-2">
              <span>Request {index + 1}</span>
              <span className="qa-request-line" aria-hidden="true" />
              <span className="qa-request-status inline-flex min-w-[5.5rem] items-center justify-end gap-1 whitespace-nowrap">
                <Icon size={13} aria-hidden="true" />
                {settled ? response : received >= 0 ? 'Sent' : 'Ready'}
              </span>
            </li>
          )
        })}
      </ol>

      <QaOutput results={[result]} />
    </div>
  )
}
