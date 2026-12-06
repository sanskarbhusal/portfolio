import { useId } from 'react'
import { Expand } from 'lucide-react'
import type { ProjectItem } from '../data/projects'
import ProjectIllustration from './ProjectIllustration'

interface ProjectCardProps {
  project: ProjectItem
  onOpen: () => void
}

export default function ProjectCard({ project, onOpen }: ProjectCardProps) {
  const summaryId = useId()

  return (
    <article className="project-card-header relative min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]">
      <ProjectIllustration project={project.id} />
      <div className="flex items-start justify-between gap-2 px-2.5 py-2.5 sm:px-3.5 sm:py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold leading-tight tracking-[-0.02em] sm:text-lg">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-describedby={summaryId}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                onOpen()
              }}
              className="project-card-toggle text-left"
            >
              {project.title}
            </button>
          </h3>
          <p id={summaryId} className="mt-1 hidden text-xs leading-relaxed text-[var(--muted)] sm:block">
            {project.focus}
          </p>
        </div>
        <Expand size={14} aria-hidden="true" className="mt-0.5 hidden shrink-0 text-[var(--accent-text)] sm:block" />
      </div>
    </article>
  )
}
