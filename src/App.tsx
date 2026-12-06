import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { ArrowDown, ArrowUp, ArrowUpRight, Copy } from 'lucide-react'
import AuditOverlay from './components/AuditOverlay'
import ProjectPreviewCard from './components/ProjectPreviewCard'
import WorkRow from './components/WorkRow'
import {
  EDUCATION,
  EXPERIENCE,
  PROJECTS,
  SITE_PROFILE,
  STACK_GROUPS,
  type ProjectItem,
} from './data/projects'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin)

const STORAGE_KEYS = {
  theme: 'sanskar-swiss-theme',
  motion: 'sanskar-swiss-motion',
} as const

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

function subscribeSystemReducedMotion(callback: () => void) {
  const media = window.matchMedia(REDUCED_MOTION_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getSystemReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

function formatNepalTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    } finally {
      document.body.removeChild(field)
    }
    return ok
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    readStorage(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light',
  )
  const [userReducedMotion, setUserReducedMotion] = useState<boolean>(
    () => readStorage(STORAGE_KEYS.motion) === 'reduced',
  )
  const systemReducedMotion = useSyncExternalStore(
    subscribeSystemReducedMotion,
    getSystemReducedMotion,
    () => false,
  )
  const motionEnabled = !systemReducedMotion && !userReducedMotion

  const [auditMode, setAuditMode] = useState(false)
  const [openProjectId, setOpenProjectId] = useState<ProjectItem['id'] | null>(null)
  const [hoveredProject, setHoveredProject] = useState<ProjectItem | null>(null)
  const [emailCopied, setEmailCopied] = useState(false)
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }))
  const [nepalTime, setNepalTime] = useState(() => formatNepalTime(new Date()))

  const rootRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | undefined>(undefined)
  const heroAnimatedRef = useRef(false)

  // Sync Light/Dark theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    writeStorage(STORAGE_KEYS.theme, theme)
  }, [theme])

  // Persist user motion preference
  useEffect(() => {
    writeStorage(STORAGE_KEYS.motion, userReducedMotion ? 'reduced' : 'on')
  }, [userReducedMotion])

  // Live viewport dimensions
  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Live Nepal time (NPT)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNepalTime(formatNepalTime(new Date()))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Clean up email copy timeout
  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  // Keyboard Escape handling: collapse open accordion row first, or exit Audit UI
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (openProjectId !== null) {
        setOpenProjectId(null)
      } else if (auditMode) {
        setAuditMode(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [openProjectId, auditMode])

  // GSAP Animation #1 (Hero Mask Reveal) & #2 (ScrollTrigger Hairline Draw-In)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add(
        {
          reduced: '(prefers-reduced-motion: reduce)',
          animate: '(prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const shouldAnimate = motionEnabled && !context.conditions?.reduced
          const heroLines = gsap.utils.toArray<HTMLElement>('.hero-mask-line')
          const hairlines = gsap.utils.toArray<HTMLElement>('[data-hairline]')

          if (!shouldAnimate) {
            gsap.set(heroLines, { yPercent: 0, clearProps: 'transform' })
            gsap.set(hairlines, { scaleX: 1, clearProps: 'transform' })
            heroAnimatedRef.current = true
            return
          }

          // 1. Hero Mask Reveal (runs once on initial load)
          if (!heroAnimatedRef.current) {
            gsap.fromTo(
              heroLines,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: 0.9,
                stagger: 0.08,
                ease: 'power4.out',
                clearProps: 'transform',
              },
            )
            heroAnimatedRef.current = true
          } else {
            gsap.set(heroLines, { yPercent: 0, clearProps: 'transform' })
          }

          // 2. Hairline Draw-In via ScrollTrigger
          hairlines.forEach((line) => {
            gsap.fromTo(
              line,
              { scaleX: 0, transformOrigin: 'left center' },
              {
                scaleX: 1,
                duration: 0.8,
                ease: 'power3.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: line,
                  start: 'top 88%',
                  once: true,
                },
              },
            )
          })
        },
      )
    }, root)

    return () => ctx.revert()
  }, [motionEnabled])

  const handleCopyEmail = async () => {
    await copyToClipboard(SITE_PROFILE.email)
    setEmailCopied(true)
    window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setEmailCopied(false)
    }, 2200)
  }

  const handleBackToTop = () => {
    if (motionEnabled && !window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      gsap.to(window, {
        scrollTo: { y: 0 },
        duration: 0.75,
        ease: 'power3.out',
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  return (
    <div
      id="top"
      ref={rootRef}
      data-audit={auditMode ? 'true' : 'false'}
      data-motion={motionEnabled ? 'on' : 'reduced'}
      className="min-h-screen border-t-4 border-[var(--accent)] bg-[var(--bg)] text-[var(--ink)]"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:border focus:border-[var(--accent)] focus:bg-[var(--bg)] focus:px-3 focus:py-1.5 focus:font-mono focus:text-xs focus:text-[var(--ink)]"
      >
        Skip to content
      </a>

      <div className="mx-auto max-w-[960px] px-5 sm:px-8">
        {/* 1. Minimal Top Bar */}
        <header
          data-landmark="header"
          className="flex flex-col justify-between gap-4 border-b border-[var(--hairline)] py-6 md:flex-row md:items-center"
        >
          {auditMode && (
            <span className="landmark-label" aria-hidden="true">
              &lt;header&gt;
            </span>
          )}

          <a
            href="#top"
            className="w-fit text-sm font-semibold tracking-[-0.02em] text-[var(--accent-text)] transition-colors hover:text-[var(--ink)]"
          >
            {SITE_PROFILE.wordmark}
          </a>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <nav
              aria-label="Primary"
              data-landmark="nav"
              className="flex items-center gap-5 text-sm text-[var(--muted)]"
            >
              {auditMode && (
                <span className="landmark-label" aria-hidden="true">
                  &lt;nav&gt;
                </span>
              )}
              <a
                href="#work"
                className="transition-colors hover:text-[var(--ink)]"
              >
                work
              </a>
              <a
                href="#experience"
                className="transition-colors hover:text-[var(--ink)]"
              >
                experience
              </a>
              <a
                href="#about"
                className="transition-colors hover:text-[var(--ink)]"
              >
                about
              </a>
              <a
                href="#contact"
                className="transition-colors hover:text-[var(--ink)]"
              >
                contact
              </a>
            </nav>

            <span
              className="hidden h-3.5 w-px bg-[var(--hairline)] sm:inline-block"
              aria-hidden="true"
            />

            <div
              className="tabular-mono flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs"
              role="group"
              aria-label="Interface controls"
            >
              <button
                type="button"
                aria-pressed={auditMode}
                onClick={() => setAuditMode((prev) => !prev)}
                className={`transition-colors ${
                  auditMode
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                [Audit UI{auditMode ? ': On' : ''}]
              </button>

              <button
                type="button"
                aria-pressed={!motionEnabled}
                disabled={systemReducedMotion}
                title={
                  systemReducedMotion
                    ? 'Operating system prefers reduced motion'
                    : undefined
                }
                onClick={() => setUserReducedMotion((prev) => !prev)}
                className="text-[var(--muted)] transition-colors hover:text-[var(--ink)] disabled:opacity-60"
              >
                [Motion: {motionEnabled ? 'On' : 'Reduced'}]
              </button>

              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() =>
                  setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
                }
                className="text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                [Theme: {theme === 'light' ? 'Light' : 'Dark'}]
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" data-landmark="main" tabIndex={-1}>
          {auditMode && (
            <span className="landmark-label" aria-hidden="true">
              &lt;main&gt;
            </span>
          )}

          {/* 2. Hero */}
          <section
            aria-labelledby="hero-heading"
            className="grid items-center gap-9 py-16 sm:py-24 md:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)] md:gap-8 lg:gap-12 lg:py-28"
          >
            <div>
              <h1
                id="hero-heading"
                className="text-[clamp(2.25rem,5.4vw,4rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--ink)]"
              >
                <span className="block overflow-hidden pb-[0.06em]">
                  <span className="hero-mask-line block">{SITE_PROFILE.name}</span>
                </span>
                <span className="block overflow-hidden pb-[0.08em] text-[var(--accent-text)]">
                  <span className="hero-mask-line block">
                    {SITE_PROFILE.role}
                  </span>
                </span>
              </h1>

              <p className="mt-6 max-w-[540px] text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                I work in quality assurance at Recruitable ATS in Nepal. I focus on
                practical software testing and test automation, and I build with
                TypeScript and JavaScript.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm font-medium">
                <a
                  href="#work"
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--action-bg)] px-4 py-2.5 text-white transition-colors hover:bg-[var(--action-hover)]"
                >
                  View selected work
                  <ArrowDown size={16} aria-hidden="true" />
                </a>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <a
                    href={SITE_PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="arrow-link inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="arrow-icon" size={14} aria-hidden="true" />
                  </a>

                  <a
                    href={SITE_PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="arrow-link inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="arrow-icon" size={14} aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label={`Copy email address ${SITE_PROFILE.email}`}
                    className="inline-flex items-center gap-1 text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
                  >
                    <span className={emailCopied ? 'text-[var(--accent-text)]' : ''}>
                      {emailCopied ? 'Copied' : 'Email'}
                    </span>
                    {!emailCopied && <Copy size={13} aria-hidden="true" />}
                  </button>
                </div>

                <span className="sr-only" role="status" aria-live="polite">
                  {emailCopied ? `Copied ${SITE_PROFILE.email} to clipboard.` : ''}
                </span>
              </div>
            </div>

            <div className="aspect-square w-full max-w-[15rem] justify-self-center overflow-hidden rounded-full border border-[var(--hairline)] bg-[radial-gradient(circle_at_50%_70%,var(--accent-tint),var(--surface)_75%)] md:max-w-[20rem] md:justify-self-end">
              <img
                src={`${import.meta.env.BASE_URL}version-0.1/assets/me.png`}
                alt="Portrait of Sanskar Bhusal"
                className="size-full object-cover"
              />
            </div>
          </section>

          {/* 4. Experience (Verified Timeline) */}
          <section
            id="experience"
            aria-labelledby="experience-heading"
            className="py-16 sm:py-20"
          >
            <h2
              id="experience-heading"
              className="mb-8 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent-text)]"
            >
              Experience
            </h2>

            <div className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
              {EXPERIENCE.map((item) => (
                <article
                  key={item.id}
                  className="grid grid-cols-1 gap-5 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-10"
                >
                  <div>
                    <p className="tabular-mono text-xs text-[var(--muted)]">
                      {item.dates}
                    </p>
                    <h3 className="mt-2 text-base font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-[17px]">
                      {item.role}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {item.company}
                    </p>
                  </div>

                  <div className="space-y-2 text-sm leading-relaxed text-[var(--muted)]">
                    <p className="tabular-mono text-xs">{item.location}</p>
                    {item.details.map((detail) => (
                      <p key={detail}>{detail}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Animated 1px Hairline Divider */}
          <div
            data-hairline
            className="h-px w-full bg-[var(--hairline)]"
            aria-hidden="true"
          />

          {/* 3. Selected Work (Numbered Interactive Index Rows) */}
          <section
            id="work"
            aria-labelledby="work-heading"
            className="py-16 sm:py-20"
          >
            <h2
              id="work-heading"
              className="mb-8 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent-text)]"
            >
              Selected Work
            </h2>

            <div className="border-t border-[var(--hairline)]">
              {PROJECTS.map((project, index) => (
                <WorkRow
                  key={project.id}
                  project={project}
                  index={index + 1}
                  isOpen={openProjectId === project.id}
                  motionEnabled={motionEnabled}
                  onToggle={() =>
                    setOpenProjectId((prev) =>
                      prev === project.id ? null : project.id,
                    )
                  }
                  onHoverStart={(item) => setHoveredProject(item)}
                  onHoverEnd={() => setHoveredProject(null)}
                />
              ))}
            </div>
          </section>

          {/* Animated 1px Hairline Divider */}
          <div
            data-hairline
            className="h-px w-full bg-[var(--hairline)]"
            aria-hidden="true"
          />

          {/* 4. About & Stack (Compact 2-Column Editorial Split) */}
          <section
            id="about"
            aria-labelledby="about-heading"
            className="py-16 sm:py-20"
          >
            <h2
              id="about-heading"
              className="mb-10 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent-text)]"
            >
              About &amp; Stack
            </h2>

            <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-10">
              <div className="space-y-6 text-sm leading-relaxed text-[var(--muted)] md:col-span-6 sm:text-[15px]">
                <p className="text-[var(--ink)]">
                  Outside work, I build small web applications and Java tools,
                  explore open-source software, and experiment with Linux on
                  inexpensive hardware.
                </p>

                <div className="border-t border-[var(--hairline)] pt-5">
                  <h3 className="tabular-mono text-xs text-[var(--accent-text)]">
                    Education
                  </h3>
                  <p className="mt-2 font-medium text-[var(--ink)]">
                    {EDUCATION.qualification}
                  </p>
                  <p>
                    {EDUCATION.institution} · {EDUCATION.dates}
                  </p>
                  <p className="mt-2">{EDUCATION.description}</p>
                </div>
              </div>

              {/* Right Column: Clean typographic index */}
              <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)] md:col-span-6">
                {STACK_GROUPS.map((group) => (
                  <div
                    key={group.category}
                    className="grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4"
                  >
                    <h3 className="tabular-mono text-xs text-[var(--muted)]">
                      {group.category}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--ink)]">
                      {group.items.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>

        {/* Animated 1px Hairline Divider */}
        <div
          data-hairline
          className="h-px w-full bg-[var(--hairline)]"
          aria-hidden="true"
        />

        {/* 5. Minimal Footer */}
        <footer
          id="contact"
          data-landmark="footer"
          className="flex flex-col justify-between gap-4 py-10 text-xs text-[var(--muted)] md:flex-row md:items-center"
        >
          {auditMode && (
            <span className="landmark-label" aria-hidden="true">
              &lt;footer&gt;
            </span>
          )}

          <p>© 2026 {SITE_PROFILE.name} — {SITE_PROFILE.location}</p>

          <p className="tabular-mono" aria-label="Local Nepal time and viewport dimensions">
            <span>{nepalTime} NPT</span>
            <span className="mx-2 text-[var(--hairline)]" aria-hidden="true">
              /
            </span>
            <span>
              {viewport.width}×{viewport.height}
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-5 text-[var(--ink)]">
            <a
              href={SITE_PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="arrow-link inline-flex items-center gap-0.5 transition-colors hover:text-[var(--accent-text)]"
            >
              <span>GitHub</span>
              <ArrowUpRight className="arrow-icon" size={12} aria-hidden="true" />
            </a>

            <a
              href={SITE_PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="arrow-link inline-flex items-center gap-0.5 transition-colors hover:text-[var(--accent-text)]"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="arrow-icon" size={12} aria-hidden="true" />
            </a>

            <a
              href={`${import.meta.env.BASE_URL}version-0.1/index.html`}
              aria-label="View version 0.1 of this portfolio"
              className="transition-colors hover:text-[var(--accent-text)]"
            >
              Version 0.1
            </a>

            <button
              type="button"
              onClick={handleBackToTop}
              className="inline-flex items-center gap-1 transition-colors hover:text-[var(--accent-text)]"
            >
              <span>Back to top</span>
              <ArrowUp size={13} aria-hidden="true" />
            </button>
          </div>
        </footer>
      </div>

      {/* Desktop Floating Magnetic Preview (GSAP quickTo) */}
      <ProjectPreviewCard
        project={hoveredProject}
        motionEnabled={motionEnabled}
      />

      {/* QA Stress-Test [Audit UI] Overlay */}
      <AuditOverlay
        active={auditMode}
        motionEnabled={motionEnabled}
        viewport={viewport}
      />
    </div>
  )
}
