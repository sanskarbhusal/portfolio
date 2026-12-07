export interface QaResult {
  label: 'READY' | 'RUN' | 'PASS' | 'FAIL' | 'STOP'
  message: string
}

export default function QaOutput({ results }: { results: QaResult[] }) {
  return (
    <div role="status" className="qa-output">
      {results.map(({ label, message }) => (
        <p key={label} className="qa-output-line" data-result={label}>
          <strong>{label}</strong>{' '}
          <span>{message}</span>
        </p>
      ))}
    </div>
  )
}
