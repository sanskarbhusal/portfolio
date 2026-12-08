import { useId, useLayoutEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { ProjectItem } from '../data/projects'

interface ProjectDialogProps {
  project: ProjectItem
  onClose: () => void
}

export default function ProjectDialog({ project, onClose }: ProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrollbarWidthRef = useRef<number | null>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const root = document.documentElement
    scrollbarWidthRef.current ??= window.innerWidth - root.clientWidth
    root.style.setProperty('--project-dialog-scrollbar', `${scrollbarWidthRef.current}px`)
    if (!dialog.open) dialog.showModal()

    return () => {
      root.style.removeProperty('--project-dialog-scrollbar')
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      className="project-dialog"
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline)] pb-4">
          <div>
            <h2 id={titleId} className="text-2xl font-bold leading-tight tracking-[-0.025em] sm:text-3xl">
              {project.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{project.focus}</p>
            {project.year && <p className="mt-1.5 font-mono text-xs text-[var(--muted)]">{project.year}</p>}
          </div>
          <button
            type="button"
            aria-label="Close project details"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] hover:bg-[var(--surface-hover)]"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 py-4">
          {project.details.map(({ heading, text }) => (
            <div key={heading}>
              <h3 className="text-base font-bold">{heading}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{text}</p>
            </div>
          ))}
        </div>

        {(project.stack.length > 0 || project.repoUrl || project.liveUrl) && (
          <div className="space-y-3 border-t border-[var(--hairline)] pt-4">
            {project.stack.length > 0 && (
              <p className="tabular-mono text-xs leading-relaxed text-[var(--muted)]">{project.stack.join(' · ')}</p>
            )}
            {(project.repoUrl || project.liveUrl) && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
                {project.repoUrl && (
                  <a href={project.repoUrl} target="_blank" rel="noreferrer" className="arrow-link inline-flex items-center gap-1 underline underline-offset-4">
                    Repository <ArrowUpRight className="arrow-icon" size={14} aria-hidden="true" />
                  </a>
                )}
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noreferrer" className="arrow-link inline-flex items-center gap-1 underline underline-offset-4">
                    Live site <ArrowUpRight className="arrow-icon" size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}
