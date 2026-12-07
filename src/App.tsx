import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { gsap } from 'gsap'
import { ArrowDown, ArrowUp, ArrowUpRight, Copy, Focus, RotateCcw } from 'lucide-react'
import AccessibilitySettings from './components/AccessibilitySettings'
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

const STORAGE_KEYS = {
  theme: 'sanskar-swiss-theme',
  motion: 'sanskar-swiss-motion',
  textSize: 'sanskar-swiss-text-size',
} as const

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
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
  const heroPhotoRef = useRef<HTMLImageElement>(null)
  const heroEntranceRef = useRef<gsap.Context | null>(null)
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

  const playHeroEntrance = useCallback((gsap: MotionEngine['gsap']) => {
    const hero = heroRef.current
    const photo = heroPhotoRef.current
    if (!hero || !photo) return

    heroIntroPlayedRef.current = true
    heroEntranceRef.current?.revert()
    heroEntranceRef.current = gsap.context(() => {
      const select = gsap.utils.selector(hero)
      const guides = select('[data-hero-guides]')
      const scan = select('[data-hero-scan]')

      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(select('[data-hero-heading]'), {
          x: -16, opacity: 0.72, duration: 0.55, stagger: 0.08, clearProps: 'transform,opacity',
        }, 0)
        .from(select('[data-hero-rule]'), { scaleX: 0, duration: 0.65, clearProps: 'transform' }, 0.16)
        .from(select('[data-hero-reveal]'), {
          y: 12, duration: 0.48, stagger: 0.08, clearProps: 'transform',
        }, 0.2)
        .fromTo(
          photo,
          { scale: 1.12, filter: 'saturate(0.15)' },
          { scale: 1, filter: 'saturate(1)', duration: 1.55, clearProps: 'transform,filter' },
          0,
        )
        .fromTo(guides, { scale: 1.12, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.38 }, 0.05)
        .addLabel('scan', 0.12)
        .fromTo(scan, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18 }, 'scan')
        .fromTo(scan, { yPercent: -7 }, { yPercent: 100, duration: 1.75, ease: 'power1.inOut' }, 'scan')
        .set(scan, { clearProps: 'visibility,opacity,transform' }, '>')
        .to(guides, { autoAlpha: 0, duration: 0.24, clearProps: 'visibility,opacity,transform' }, '<')
    }, hero)
  }, [])

  useEffect(() => {
    const photo = heroPhotoRef.current
    if (!motionEnabled || !motion || heroIntroPlayedRef.current || !photo) return

    let cancelled = false
    void photo.decode().catch(() => undefined).then(() => {
      if (!cancelled && !heroIntroPlayedRef.current) playHeroEntrance(motion.gsap)
    })
    return () => { cancelled = true }
  }, [motionEnabled, motion, playHeroEntrance])

  useEffect(() => () => {
    heroEntranceRef.current?.revert()
    heroEntranceRef.current = null
  }, [motionEnabled])

  const replayHeroEntrance = () => {
    void import('./motion').then(({ gsap }) => playHeroEntrance(gsap), () => {})
  }

  // Draw the dividers and experience timeline as they scroll into view.
  useEffect(() => {
    const root = rootRef.current
    if (!root || !motionEnabled || !motion) return

    const { gsap } = motion
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add(
        {
          reduced: '(prefers-reduced-motion: reduce)',
          animate: '(prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const shouldAnimate = motionEnabled && !context.conditions?.reduced
          const experienceProgress = root.querySelector<HTMLElement>('[data-experience-progress]')
          const hairlines = gsap.utils.toArray<HTMLElement>('[data-hairline]')

          if (!shouldAnimate) {
            gsap.set(hairlines, { scaleX: 1, clearProps: 'transform' })
            return
          }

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
  }, [motionEnabled, motion])

  const handleCopyEmail = async () => {
    const copied = await copyToClipboard(SITE_PROFILE.email)
    setEmailCopyStatus(copied ? 'copied' : 'failed')
    window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setEmailCopyStatus('idle')
    }, 2200)
  }

  const handleBackToTop = () => {
    if (motionEnabled && motion && !window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      motion.gsap.to(window, {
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
            className="font-display w-fit text-base font-bold tracking-[-0.025em] text-[var(--ink)] transition-colors hover:text-[var(--accent-text)] sm:text-lg"
          >
            {SITE_PROFILE.name}
          </a>

          <nav
            aria-label="Primary"
            data-landmark="nav"
            className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-sm font-medium text-[var(--muted)] sm:gap-x-6"
          >
            {auditMode && <span className="landmark-label" aria-hidden="true">&lt;nav&gt;</span>}
            <a href="#experience" className="hover:text-[var(--ink)]">Experience</a>
            <a href="#qa" className="hover:text-[var(--ink)]">Case Studies</a>
            <a href="#work" className="hover:text-[var(--ink)]">Projects</a>
            <a href="#about" className="hover:text-[var(--ink)]">About</a>
            <a href="#contact" className="font-semibold text-[var(--ink)] hover:underline">Contact</a>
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

              <div data-hero-reveal className="mt-6">
                <a
                  href="#qa"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--action-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--action-text)] transition-colors hover:bg-[var(--action-hover)]"
                >
                  View QA case studies
                  <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="w-full max-w-[8rem] justify-self-start sm:max-w-[11rem] md:max-w-[19rem] md:justify-self-end lg:max-w-[22rem]">
              <figure className="portfolio-portrait">
                <div className="portfolio-portrait-image overflow-hidden">
                  <img
                    ref={heroPhotoRef}
                    src={`${import.meta.env.BASE_URL}hero-portrait.webp`}
                    srcSet={[
                      `${import.meta.env.BASE_URL}hero-portrait-420.webp 420w`,
                      `${import.meta.env.BASE_URL}hero-portrait-720.webp 720w`,
                      `${import.meta.env.BASE_URL}hero-portrait.webp 1085w`,
                    ].join(', ')}
                    sizes="(min-width: 1024px) 22rem, (min-width: 768px) 19rem, (min-width: 640px) 11rem, 8rem"
                    alt="Portrait of Sanskar Bhusal"
                    width="1085"
                    height="1450"
                    fetchPriority="high"
                    className="size-full object-cover object-top"
                  />
                  <span data-hero-guides className="portrait-corner-guides" aria-hidden="true" />
                  <span data-hero-scan className="portrait-scan" aria-hidden="true" />
                </div>
              </figure>
              <button
                type="button"
                onClick={replayHeroEntrance}
                className="mt-2 inline-flex min-h-8 items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] underline underline-offset-4"
              >
                <RotateCcw size={14} aria-hidden="true" />
                Replay animation
              </button>
            </div>
          </section>

          <section
            id="experience"
            aria-labelledby="experience-heading"
            className="portfolio-section border-t border-[var(--hairline)]"
          >
            <h2 id="experience-heading" className="section-heading mb-6 sm:mb-8">QA Experience</h2>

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
            <h2 id="work-heading" className="section-heading mb-6">Personal Projects</h2>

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
            <h2 id="about-heading" className="section-heading mb-6 sm:mb-8">Background and Skills</h2>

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
            <div className="grid gap-5 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-5 sm:p-8 md:grid-cols-2 md:items-start md:gap-8">
              <div>
                <h2 id="contact-heading" className="section-heading">Contact</h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                  For QA opportunities or questions about my work, email me or reach out on LinkedIn.
                </p>
              </div>
              <div className="min-w-0 space-y-2 md:justify-self-end">
                <a
                  href={`mailto:${SITE_PROFILE.email}`}
                  className="block font-semibold text-[var(--ink)] underline decoration-[var(--accent)] underline-offset-4 [overflow-wrap:anywhere]"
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
                  <a href={SITE_PROFILE.linkedin} target="_blank" rel="noreferrer" className="arrow-link inline-flex min-h-9 items-center gap-1 hover:underline">
                    LinkedIn
                    <ArrowUpRight className="arrow-icon" size={13} aria-hidden="true" />
                  </a>
                  <a href={SITE_PROFILE.github} target="_blank" rel="noreferrer" className="arrow-link inline-flex min-h-9 items-center gap-1 hover:underline">
                    GitHub
                    <ArrowUpRight className="arrow-icon" size={13} aria-hidden="true" />
                  </a>
                </div>
                <p role="status" className={emailCopyStatus === 'idle' ? 'sr-only' : 'text-sm text-[var(--muted)]'}>
                  {emailCopyStatus === 'copied' && 'Email address copied.'}
                  {emailCopyStatus === 'failed' && 'Could not copy the email address. You can select and copy it above.'}
                </p>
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
        gsapEngine={motionEnabled ? motion?.gsap : undefined}
        viewport={viewport}
      />
    </div>
  )
}
