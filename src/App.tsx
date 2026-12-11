import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, Copy, Focus, Mail, Terminal } from 'lucide-react'
import AccessibilitySettings from './components/AccessibilitySettings'
import AuditOverlay from './components/AuditOverlay'
import ContactForm from './components/ContactForm'
import HeroPortrait from './components/HeroPortrait'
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

const STORAGE_KEYS = {
  theme: 'sanskar-swiss-theme',
  motion: 'sanskar-swiss-motion',
  textSize: 'sanskar-swiss-text-size',
} as const

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const OPENING_MIN_LOADING_MS = 1350
const OPENING_READY_HOLD_MS = 1200
type OpeningPhase = 'loading' | 'ready' | 'revealing'
type MotionEngine = typeof import('./motion')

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
  const [largerText, setLargerText] = useState(() => readStorage(STORAGE_KEYS.textSize) === 'large')
  const systemReducedMotion = useSyncExternalStore(
    subscribeSystemReducedMotion,
    getSystemReducedMotion,
    () => false,
  )
  const motionEnabled = !systemReducedMotion && !userReducedMotion
  const [motion, setMotion] = useState<MotionEngine | null>(null)
  const [opening, setOpening] = useState<OpeningPhase | null>(() =>
    document.documentElement.hasAttribute('data-opening') ? 'loading' : null,
  )
  const portfolioVisible = opening === 'revealing' || opening === null

  const [auditMode, setAuditMode] = useState(false)
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null)
  const [emailCopyStatus, setEmailCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }))
  const [nepalTime, setNepalTime] = useState(() => formatNepalTime(new Date()))

  const rootRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const copyTimerRef = useRef<number | undefined>(undefined)
  const heroIntroPlayedRef = useRef(false)

  // Sync Light/Dark theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    writeStorage(STORAGE_KEYS.theme, theme)
  }, [theme])

  // Persist user motion preference
  useEffect(() => {
    writeStorage(STORAGE_KEYS.motion, userReducedMotion ? 'reduced' : 'on')
  }, [userReducedMotion])

  useEffect(() => {
    const textSize = largerText ? 'large' : 'default'
    document.documentElement.dataset.textSize = textSize
    writeStorage(STORAGE_KEYS.textSize, textSize)
  }, [largerText])

  useEffect(() => {
    if (!motionEnabled || motion) return

    let cancelled = false
    let frame = window.requestAnimationFrame(() => {
      // Let the first frame paint before fetching the animation code.
      frame = window.requestAnimationFrame(() => {
        void import('./motion').then((engine) => {
          if (!cancelled) setMotion(engine)
        }, () => {})
      })
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
    }
  }, [motionEnabled, motion])

  useEffect(() => {
    motion?.ScrollTrigger.refresh()
  }, [largerText, motion])

  useLayoutEffect(() => {
    const { dataset } = document.documentElement
    if (opening) dataset.opening = opening
    else delete dataset.opening
  }, [opening])

  useEffect(() => {
    if (!opening) return

    const finish = () => setOpening(null)
    if (!motionEnabled || window.location.hash) {
      finish()
      return
    }

    let cancelled = false
    let timer: number | undefined
    if (opening === 'loading') {
      const started = performance.getEntriesByName('portfolio-opening', 'mark')[0]?.startTime ?? 0
      const remaining = Math.max(0, OPENING_MIN_LOADING_MS - (performance.now() - started))
      timer = window.setTimeout(() => setOpening('ready'), remaining)
    } else if (opening === 'ready') {
      timer = window.setTimeout(() => setOpening('revealing'), OPENING_READY_HOLD_MS)
    } else {
      const fade = document.getElementById('opening-screen')?.getAnimations()[0]
      const finishFade = () => {
        if (!cancelled) finish()
      }
      if (fade) void fade.finished.then(finishFade, finishFade)
      else finish()
    }

    window.addEventListener('hashchange', finish)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('hashchange', finish)
    }
  }, [motionEnabled, opening])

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

  useEffect(() => {
    const hero = heroRef.current
    if (!hero || !portfolioVisible || !motionEnabled || !motion || heroIntroPlayedRef.current) return

    heroIntroPlayedRef.current = true
    const { gsap } = motion
    const context = gsap.context(() => {
      const select = gsap.utils.selector(hero)
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(select('[data-hero-heading]'), {
          x: -16, opacity: 0.72, duration: 0.55, stagger: 0.08, clearProps: 'transform,opacity',
        }, 0)
        .from(select('[data-hero-rule]'), { scaleX: 0, duration: 0.65, clearProps: 'transform' }, 0.16)
        .from(select('[data-hero-reveal]'), {
          y: 12, duration: 0.48, stagger: 0.08, clearProps: 'transform',
        }, 0.2)
    }, hero)
    return () => context.revert()
  }, [motionEnabled, motion, portfolioVisible])

  useEffect(() => {
    const root = rootRef.current
    if (!root || opening || !motionEnabled || !motion) return

    const { gsap, ScrollTrigger } = motion
    const ctx = gsap.context((context) => {
      const select = gsap.utils.selector(root)

      select('[data-scroll-reveal]').forEach((element) => {
        const heading = element.matches('.section-heading')
        const reveal = gsap.timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: { trigger: element, start: 'top 90%', once: true },
        })
        reveal.from(element, { y: 36, duration: 0.62, clearProps: 'transform' }, 0)
        if (heading) {
          reveal.from(element, { '--heading-rule-progress': 0, duration: 0.55, clearProps: '--heading-rule-progress' }, 0.12)
        }
      })

      const projectCards = select('.project-card-header')
      gsap.set(projectCards, { y: 38, scale: 0.97 })
      const revealProjectCards = context.add('revealProjectCards', (cards: Element[]) => {
        gsap.to(cards, {
          y: 0,
          scale: 1,
          duration: 0.62,
          ease: 'power3.out',
          stagger: 0.09,
          clearProps: 'transform',
        })
      })
      ScrollTrigger.batch(projectCards, {
        start: 'top 90%',
        interval: 0.06,
        once: true,
        onEnter: (cards) => revealProjectCards(cards),
      })

      select('[data-hairline]').forEach((line) => {
        gsap.from(line, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,transformOrigin',
          scrollTrigger: { trigger: line, start: 'top 88%', once: true },
        })
      })

      const experienceProgress = root.querySelector<HTMLElement>('[data-experience-progress]')
      if (experienceProgress) {
        gsap.from(experienceProgress, {
          scaleY: 0,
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
    }, root)

    return () => ctx.revert()
  }, [motionEnabled, motion, opening])

  const handleCopyEmail = async () => {
    const copied = await copyToClipboard(SITE_PROFILE.email)
    setEmailCopyStatus(copied ? 'copied' : 'failed')
    window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setEmailCopyStatus('idle')
    }, 2200)
  }

  return (
    <div
      id="top"
      ref={rootRef}
      inert={opening !== null}
      aria-hidden={opening !== null || undefined}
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
        <header
          data-landmark="header"
          className="flex flex-col justify-between gap-4 border-b border-[var(--hairline)] py-5 md:flex-row md:items-center md:py-6"
        >
          {auditMode && (
            <span className="landmark-label" aria-hidden="true">
              &lt;header&gt;
            </span>
          )}

          <a
            href="#top"
            className="font-display inline-flex w-fit items-center gap-2.5 text-base font-bold tracking-[-0.025em] text-[var(--ink)] transition-colors hover:text-[var(--accent-text)] sm:text-lg"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-[var(--accent-text)]" aria-hidden="true">
              <Terminal size={18} focusable="false" />
            </span>
            {SITE_PROFILE.name}
          </a>

          <nav
            aria-label="Primary"
            data-landmark="nav"
            className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-sm font-medium text-[var(--muted)] sm:gap-x-6"
          >
            {auditMode && <span className="landmark-label" aria-hidden="true">&lt;nav&gt;</span>}
            <a href="#experience" className="text-link nav-link">Experience</a>
            <a href="#qa" className="text-link nav-link">Case Studies</a>
            <a href="#work" className="text-link nav-link">Projects</a>
            <a href="#about" className="text-link nav-link">About</a>
            <a href="#contact" className="text-link nav-link font-semibold text-[var(--ink)]">Contact</a>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <button
                type="button"
                className="nav-control"
                aria-pressed={auditMode}
                onClick={() => setAuditMode((current) => !current)}
              >
                <Focus size={16} aria-hidden="true" />
                Audit UI
              </button>
              <AccessibilitySettings
                reducedMotion={!motionEnabled}
                systemReducedMotion={systemReducedMotion}
                darkTheme={theme === 'dark'}
                largerText={largerText}
                onToggleMotion={() => setUserReducedMotion((current) => !current)}
                onToggleTheme={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
                onToggleTextSize={() => setLargerText((current) => !current)}
              />
            </div>
          </nav>
        </header>

        <main id="main-content" data-landmark="main" tabIndex={-1}>
          {auditMode && (
            <span className="landmark-label" aria-hidden="true">
              &lt;main&gt;
            </span>
          )}

          <section
            ref={heroRef}
            aria-labelledby="hero-heading"
            className="grid items-center gap-6 py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,0.66fr)] md:gap-12"
          >
            <div>
              <h1
                id="hero-heading"
                className="text-[clamp(2.65rem,6.3vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.045em] text-[var(--ink)]"
              >
                <span data-hero-heading className="block pb-[0.06em]">{SITE_PROFILE.name}</span>
                <span data-hero-heading className="block pb-[0.08em] text-[0.78em] text-[var(--accent-text)]">
                  {SITE_PROFILE.role}
                </span>
              </h1>
              <span data-hero-rule className="hero-role-rule" aria-hidden="true" />

              <p data-hero-reveal className="mt-5 max-w-[31rem] text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                I test an applicant tracking system at <strong className="font-semibold text-[var(--ink)]">Recruitable ATS</strong>.
                My QA experience includes smoke testing, checking user flows, and test automation.
              </p>

              <div data-hero-reveal className="mt-6 flex flex-wrap items-center gap-4">
                <a href="#contact" className="portfolio-action">
                  <Mail size={16} aria-hidden="true" />
                  Contact me about a QA role
                </a>
                <a href="#qa" className="text-link inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold">
                  View QA case studies
                  <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <HeroPortrait motionEnabled={motionEnabled} opening={!portfolioVisible} />
          </section>

          <section
            id="experience"
            aria-labelledby="experience-heading"
            className="portfolio-section border-t border-[var(--hairline)]"
          >
            <h2 id="experience-heading" data-scroll-reveal className="section-heading mb-6 sm:mb-8">QA Experience</h2>

            <div className="experience-timeline relative grid gap-5 sm:gap-6">
              <span aria-hidden="true" className="experience-line" />
              <span aria-hidden="true" data-experience-progress className="experience-line" />
              {EXPERIENCE.map((item, index) => (
                <article
                  key={item.id}
                  data-scroll-reveal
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
                  <div className={`grid gap-x-8 gap-y-2 px-3 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] ${
                    index === 0
                      ? 'rounded-xl border border-[var(--hairline)] bg-[var(--surface)]'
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
                      <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{item.location}</p>
                    </div>

                    <div className="text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
                      <p>{item.summary}</p>
                      {item.details && (
                        <ul className="mt-2 list-disc space-y-1 pl-4">
                          {item.details.map((detail) => <li key={detail}>{detail}</li>)}
                        </ul>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <QaCaseStudies
            auditMode={auditMode}
            motionEnabled={motionEnabled}
            gsapEngine={motionEnabled ? motion?.gsap : undefined}
            onToggleAudit={() => setAuditMode((prev) => !prev)}
          />

          <section
            id="work"
            aria-labelledby="work-heading"
            className="portfolio-section"
          >
            <h2 id="work-heading" data-scroll-reveal className="section-heading mb-6">Personal Projects</h2>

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
            className="portfolio-section"
          >
            <h2 id="about-heading" data-scroll-reveal className="section-heading mb-6 sm:mb-8">Background and Skills</h2>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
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

          <section id="contact" aria-labelledby="contact-heading" className="portfolio-section border-t border-[var(--hairline)]">
            <div data-scroll-reveal className="grid gap-6 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-8 md:grid-cols-2 md:items-start md:gap-8">
              <div>
                <h2 id="contact-heading" className="section-heading">Contact</h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  Get in touch about QA opportunities or questions about my work.
                </p>
                <a
                  href={`mailto:${SITE_PROFILE.email}`}
                  className="text-link mt-5 block w-fit max-w-full font-semibold text-[var(--ink)] [overflow-wrap:anywhere]"
                >
                  {SITE_PROFILE.email}
                </a>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-[var(--accent-text)]">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="inline-flex min-h-9 items-center gap-1.5 hover:underline"
                  >
                    <Copy size={14} aria-hidden="true" />
                    Copy email
                  </button>
                  <a href={SITE_PROFILE.linkedin} target="_blank" rel="noreferrer" className="text-link arrow-link inline-flex min-h-9 items-center gap-1">
                    LinkedIn
                    <ArrowUpRight className="arrow-icon" size={13} aria-hidden="true" />
                  </a>
                  <a href={SITE_PROFILE.github} target="_blank" rel="noreferrer" className="text-link arrow-link inline-flex min-h-9 items-center gap-1">
                    GitHub
                    <ArrowUpRight className="arrow-icon" size={13} aria-hidden="true" />
                  </a>
                </div>
                <p role="status" className={emailCopyStatus === 'idle' ? 'sr-only' : 'text-sm text-[var(--muted)]'}>
                  {emailCopyStatus === 'copied' && 'Email address copied.'}
                  {emailCopyStatus === 'failed' && 'Could not copy the email address. You can select and copy it above.'}
                </p>
              </div>
              <ContactForm email={SITE_PROFILE.email} />
            </div>
          </section>
        </main>

        {/* Animated 1px Hairline Divider */}
        <div
          data-hairline
          className="h-px w-full bg-[var(--hairline)]"
          aria-hidden="true"
        />

        <footer
          data-landmark="footer"
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-7 text-xs text-[var(--muted)]"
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
              href={`${import.meta.env.BASE_URL}version-0.1/index.html`}
              aria-label="View version 0.1 of this portfolio"
              className="text-link"
            >
              Version 0.1
            </a>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0 })}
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
        gsapEngine={motionEnabled ? motion?.gsap : undefined}
        viewport={viewport}
      />
    </div>
  )
}
