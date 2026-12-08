import type { ReactNode } from 'react'
import type { ProjectItem } from '../data/projects'

const illustrations: Record<ProjectItem['id'], ReactNode> = {
  jmessenger: (
    <span className="relative block h-24 w-52">
      <span className="project-art-panel absolute top-1 left-3 grid h-12 w-32 content-center gap-1.5 rounded-xl rounded-bl-sm px-4">
        <span className="project-art-stroke w-11" />
        <span className="project-art-stroke w-16 opacity-45" />
      </span>
      <span className="project-art-panel project-art-highlight absolute right-3 bottom-1 grid h-12 w-32 content-center gap-1.5 rounded-xl rounded-br-sm px-4">
        <span className="project-art-stroke w-14" />
        <span className="project-art-stroke w-9 opacity-45" />
      </span>
    </span>
  ),
  'tcp-server-testing': (
    <span className="flex w-52 items-center px-3">
      <span className="grid grow gap-3">
        {[0, 1, 2].map((request) => (
          <span key={request} className="flex items-center gap-1.5">
            <span className="project-art-dot" />
            <span className="project-art-stroke grow" />
          </span>
        ))}
      </span>
      <span className="project-art-panel grid h-16 w-14 shrink-0 place-content-center gap-1.5 rounded-md">
        <span className="project-art-stroke w-6" />
        <span className="project-art-stroke w-6 opacity-45" />
      </span>
    </span>
  ),
  'armbian-tv-box': (
    <span className="relative block w-40">
      <span className="project-art-panel project-art-highlight absolute inset-x-0 bottom-1.5 h-10 rounded-lg" />
      <span className="project-art-panel relative flex h-12 items-center justify-between rounded-lg px-4">
        <span className="h-4 w-9 rounded-sm border border-current" />
        <span className="flex gap-1.5"><span className="project-art-dot" /><span className="project-art-dot opacity-45" /></span>
      </span>
    </span>
  ),
  'number-guessing': (
    <span className="flex items-center gap-1.5">
      <span className="project-art-panel block size-10 -rotate-12 rounded-lg" />
      <span className="project-art-panel project-art-highlight grid size-[3.75rem] place-items-center rounded-xl font-display text-3xl font-bold">?</span>
      <span className="project-art-panel block size-10 rotate-12 rounded-lg" />
    </span>
  ),
  clarity: (
    <span className="project-art-panel grid w-44 grid-cols-[1fr_auto] items-end gap-3 rounded-lg p-4">
      <span className="grid gap-2">
        <span className="project-art-stroke w-10" />
        <span className="project-art-stroke w-14 opacity-40" />
        <span className="project-art-stroke w-12 opacity-40" />
      </span>
      <span className="flex h-10 items-end gap-1">
        <span className="project-art-bar h-4" />
        <span className="project-art-bar h-6" />
        <span className="project-art-bar h-5" />
        <span className="project-art-bar h-10" />
      </span>
    </span>
  ),
  'space-invaders': (
    <span className="relative grid h-20 w-36 grid-cols-5 justify-items-center gap-x-2 gap-y-1">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((target) => (
        <span key={target} className="mt-1 block size-2.5 rotate-45 border border-current" />
      ))}
      <span className="project-art-stroke absolute bottom-0 left-1/2 w-8 -translate-x-1/2" />
      <span className="project-art-dot absolute bottom-3.5 left-1/2 -translate-x-1/2" />
    </span>
  ),
  'bash-address-book': (
    <span className="project-art-panel flex w-44 items-start gap-3 rounded-lg p-4">
      <span className="font-mono text-lg leading-none">$</span>
      <span className="grid gap-2 pt-1.5">
        <span className="project-art-stroke w-14" />
        <span className="project-art-stroke w-20 opacity-45" />
        <span className="project-art-stroke w-11 opacity-45" />
      </span>
    </span>
  ),
  'figma-design-challenge': (
    <span className="project-art-panel grid h-20 w-44 grid-cols-[0.6fr_1.4fr] gap-1.5 rounded-lg p-2.5">
      <span className="project-art-highlight col-span-2 rounded-sm border border-current" />
      <span className="row-span-2 rounded-sm border border-current" />
      <span className="rounded-sm border border-current opacity-50" />
      <span className="rounded-sm border border-current opacity-50" />
    </span>
  ),
}

export default function ProjectIllustration({ project }: { project: ProjectItem['id'] }) {
  return (
    <span className="project-illustration" data-project-illustration={project} aria-hidden="true">
      <span className="relative">{illustrations[project]}</span>
    </span>
  )
}
