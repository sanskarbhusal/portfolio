import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { ArrowDown, ArrowUp, ArrowUpRight, Copy } from 'lucide-react'
import AuditOverlay from './components/AuditOverlay'
import ProjectCard from './components/ProjectCard'
import ProjectDialog from './components/ProjectDialog'
import QaCaseStudies from './components/QaCaseStudies'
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
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null)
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

  // The project dialog handles Escape while it is open.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeProject && auditMode) {
        setAuditMode(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeProject, auditMode])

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
          const heroDetails = gsap.utils.toArray<HTMLElement>('[data-hero-reveal]')
          const portrait = root.querySelector<HTMLElement>('[data-hero-portrait]')
          const experienceProgress = root.querySelector<HTMLElement>('[data-experience-progress]')
          const hairlines = gsap.utils.toArray<HTMLElement>('[data-hairline]')

          if (!shouldAnimate) {
            gsap.set(heroLines, { yPercent: 0, clearProps: 'transform' })
            gsap.set(hairlines, { scaleX: 1, clearProps: 'transform' })
            heroAnimatedRef.current = true
            return
          }

          // 1. Hero Mask Reveal (runs once on initial load)
          if (!heroAnimatedRef.current) {
            const entrance = gsap.timeline({
              onComplete: () => {
                heroAnimatedRef.current = true
              },
            })
            entrance
              .fromTo(heroLines, { yPercent: 110 }, {
                yPercent: 0,
                duration: 0.9,
                stagger: 0.08,
                ease: 'power4.out',
                clearProps: 'transform',
              })
              .fromTo(heroDetails, { opacity: 0, y: 14 }, {
                opacity: 1,
                y: 0,
                duration: 0.68,
                stagger: 0.1,
                ease: 'power2.out',
                clearProps: 'opacity,transform',
              }, 0.24)

            if (portrait) {
              entrance.fromTo(
                portrait,
                { clipPath: 'inset(11% 0 11% 22%)', x: 14, opacity: 0 },
                { clipPath: 'inset(0% 0% 0% 0%)', x: 0, opacity: 1, duration: 0.9, ease: 'power3.out', clearProps: 'clipPath,transform,opacity' },
                0.02,
              )
            }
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

          if (experienceProgress) {
            gsap.fromTo(experienceProgress, { scaleY: 0 }, {
              scaleY: 1,
              ease: 'none',
              transformOrigin: 'top',
              scrollTrigger: {
                trigger: experienceProgress.parentElement ?? undefined,
                start: 'top 82%',
                end: 'bottom 55%',
                scrub: 0.35,
              },
            })
          }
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

      <div className="portfolio-shell">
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
            className="font-display w-fit text-base font-bold tracking-[-0.025em] text-[var(--ink)] transition-colors hover:text-[var(--accent-text)] sm:text-lg"
          >
            {SITE_PROFILE.name}
          </a>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <nav
              aria-label="Primary"
              data-landmark="nav"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--muted)] sm:gap-x-5"
            >
              {auditMode && (
                <span className="landmark-label" aria-hidden="true">
                  &lt;nav&gt;
                </span>
              )}
              <a
                href="#experience"
                className="transition-colors hover:text-[var(--ink)]"
              >
                experience
              </a>
              <a
                href="#qa"
                className="transition-colors hover:text-[var(--ink)]"
              >
                QA work
              </a>
              <a
                href="#about"
                className="transition-colors hover:text-[var(--ink)]"
              >
                background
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
            className="grid items-center gap-8 py-10 sm:py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,0.66fr)] md:gap-9"
          >
            <div>
              <h1
                id="hero-heading"
                className="text-[clamp(2.65rem,6.3vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.045em] text-[var(--ink)]"
              >
                <span className="block overflow-hidden pb-[0.06em]">
                  <span className="hero-mask-line block">{SITE_PROFILE.name}</span>
                </span>
                <span className="block overflow-hidden pb-[0.08em] text-[0.78em] text-[var(--accent-text)]">
                  <span className="hero-mask-line block">
                    {SITE_PROFILE.role}
                  </span>
                </span>
              </h1>

              <div data-hero-reveal className="mt-5 max-w-[30rem] border-l border-[var(--accent)] pl-4 text-sm leading-relaxed sm:text-base">
                <p className="font-display text-lg font-bold sm:text-xl">I want to know what happens after it works once.</p>
                <p className="mt-2 text-[var(--muted)]">
                  I test an applicant tracking system at <strong className="font-semibold text-[var(--ink)]">Recruitable ATS</strong>.
                  I’ve worked on smoke checks, user flows, and test automation.
                </p>
              </div>

              <div data-hero-reveal className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm font-medium">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <a
                    href="#experience"
                    className="inline-flex items-center gap-2 rounded-md bg-[var(--action-bg)] px-4 py-2.5 text-[var(--action-text)] transition-colors hover:bg-[var(--action-hover)]"
                  >
                    View experience
                    <ArrowDown size={16} aria-hidden="true" />
                  </a>
                  <a
                    href="#qa"
                    className="inline-flex items-center gap-1.5 text-[var(--accent-text)] underline underline-offset-4 hover:text-[var(--ink)]"
                  >
                    Try a QA check
                    <ArrowDown size={14} aria-hidden="true" />
                  </a>
                </div>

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

            <figure data-hero-portrait className="portfolio-portrait w-full max-w-[10rem] justify-self-end sm:max-w-[14rem] md:max-w-[19rem] lg:max-w-[22rem]">
              <div className="portfolio-portrait-image overflow-hidden">
                <img
                  src={`${import.meta.env.BASE_URL}hero-portrait.webp`}
                  alt="Portrait of Sanskar Bhusal"
                  width="1085"
                  height="1450"
                  fetchPriority="high"
                  className="size-full object-cover object-top"
                />
              </div>
            </figure>
          </section>

          <section
            id="experience"
            aria-labelledby="experience-heading"
            className="border-t border-[var(--hairline)] py-10 sm:py-14"
          >
            <h2
              id="experience-heading"
              className="mb-7 text-3xl font-bold tracking-[-0.03em]"
            >
              Experience
            </h2>

            <div className="experience-timeline relative grid gap-5 sm:gap-6">
              <span aria-hidden="true" className="experience-line" />
              <span aria-hidden="true" data-experience-progress className="experience-line" />
              {EXPERIENCE.map((item, index) => (
                <article
                  key={item.id}
                  className="relative grid grid-cols-[3rem_minmax(0,1fr)] items-start gap-x-3.5 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-x-5"
                >
                  <span className="mt-2 block size-12 rounded-lg border border-[var(--hairline)] bg-white p-1.5 sm:size-14">
                    <img
                      src={item.companyLogo}
                      alt=""
                      width="42"
                      height="42"
                      loading="lazy"
                      className="size-full object-contain"
                    />
                  </span>
                  <div className={`grid gap-3 px-3 py-3 md:grid-cols-2 md:items-center md:px-5 ${
                    index === 0
                      ? 'rounded-xl border border-[var(--hairline)] bg-[var(--surface)] sm:py-5'
                      : 'border-t border-[var(--hairline)]'
                  }`}>
                    <div className="min-w-0">
                      <h3 className={`font-bold tracking-[-0.02em] ${index === 0 ? 'text-xl sm:text-2xl' : 'text-lg'}`}>
                        {item.company}
                      </h3>
                      <p className="mt-0.5 text-sm text-[var(--ink)]">{item.role}</p>
                      <p className="mt-1 tabular-mono text-xs text-[var(--muted)]">
                        {item.dates}
                      </p>
                    </div>

                    <div className="space-y-1 text-sm leading-relaxed text-[var(--muted)]">
                      {item.details.map((detail) => <p key={detail}>{detail}</p>)}
                      <p className="tabular-mono text-xs">{item.location}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <QaCaseStudies
            auditMode={auditMode}
            motionEnabled={motionEnabled}
            onToggleAudit={() => setAuditMode((prev) => !prev)}
          />

          <section
            id="work"
            aria-labelledby="work-heading"
            className="py-8 sm:py-11"
          >
            <h2
              id="work-heading"
              className="mb-4 text-3xl font-bold tracking-[-0.03em] sm:mb-5"
            >
              I built these to find out
            </h2>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3">
              {PROJECTS.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onOpen={() => setActiveProject(project)}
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

          <section
            id="about"
            aria-labelledby="about-heading"
            className="py-16 sm:py-20"
          >
            <h2
              id="about-heading"
              className="mb-8 text-3xl font-bold tracking-[-0.03em]"
            >
              From embedded code to browser tests
            </h2>

            <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-10">
              <div className="space-y-6 text-sm leading-relaxed text-[var(--muted)] md:col-span-6 sm:text-[15px]">
                <p className="text-[var(--ink)]">
                  What I look at depends on what failed. When keyboard focus disappears, I look in
                  the browser. When a balance is wrong, I want to see the entries behind it. Outside
                  work, I’ve tried running Linux on a TV box to see what it could handle.
                </p>

                <div className="border-t border-[var(--hairline)] pt-5">
                  <h3 className="text-base font-bold text-[var(--accent-text)]">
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

              <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)] md:col-span-6">
                {STACK_GROUPS.map((group) => (
                  <div
                    key={group.category}
                    className="grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4"
                  >
                    <h3 className="text-sm font-bold text-[var(--muted)]">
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

      {activeProject && (
        <ProjectDialog key={activeProject.id} project={activeProject} onClose={() => setActiveProject(null)} />
      )}

      {/* QA Stress-Test [Audit UI] Overlay */}
      <AuditOverlay
        active={auditMode}
        motionEnabled={motionEnabled}
        viewport={viewport}
      />
    </div>
  )
}
