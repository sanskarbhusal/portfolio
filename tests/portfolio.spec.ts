import { resolve, sep } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const dist = resolve('dist')

test.beforeEach(async ({ context, page }) => {
  // Exercise the Vite production output without starting another server.
  await context.route('https://portfolio.test/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const file = resolve(dist, pathname === '/' ? 'index.html' : `.${pathname}`)
    if (!file.startsWith(`${dist}${sep}`)) return route.abort()
    await route.fulfill({ path: file })
  })
  await page.goto('/')
})

test('plays the loading animation on the first mobile visit and skips it on reload', async ({ context }) => {
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })

  const { promise, resolve: releaseScripts } = Promise.withResolvers<void>()
  await page.route('**/assets/*.js', async (route) => {
    await promise
    await route.fallback()
  })

  const screen = page.locator('#opening-screen')
  const heading = page.getByRole('heading', { level: 1 })
  let phaseTimes
  try {
    await page.goto('/', { waitUntil: 'commit' })
    await expect(screen.getByRole('status')).toContainText('Loading portfolio')
    await expect(screen).toBeVisible()
    expect(await screen.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 })
    await expect(heading).toBeHidden()

    phaseTimes = await page.evaluateHandle(() => {
      const times: Record<string, number> = {}
      const root = document.documentElement
      const observer = new MutationObserver(() => {
        const phase = root.dataset.opening
        times[phase ?? 'complete'] = performance.now()
        if (!phase) observer.disconnect()
      })
      observer.observe(root, { attributeFilter: ['data-opening'] })
      return times
    })
  } finally {
    releaseScripts()
  }

  await expect(screen.getByText('PASS · Portfolio ready')).toBeVisible()
  await page.waitForFunction(() => {
    const screen = document.getElementById('opening-screen')!
    const opacity = Number(getComputedStyle(screen).opacity)
    return document.documentElement.dataset.opening === 'revealing'
      && opacity > 0.1 && opacity < 0.9
      && getComputedStyle(document.getElementById('root')!).opacity === '1'
  })

  await expect(screen).toBeHidden()
  await expect(heading).toBeVisible()
  const times = await phaseTimes.jsonValue()
  expect(times.revealing - times.ready).toBeGreaterThanOrEqual(1150)
  expect(times.complete - times.revealing).toBeGreaterThanOrEqual(550)

  await page.reload()
  await expect(heading).toBeVisible()
  await expect(screen).toBeHidden()
  expect(await page.evaluate(() => performance.getEntriesByName('portfolio-opening'))).toEqual([])

  await page.goto('/?returning=1')
  await expect(heading).toBeVisible()
  expect(await page.evaluate(() => performance.getEntriesByName('portfolio-opening'))).toEqual([])
})

test('publishes the canonical page with crawlable production metadata', async ({ page }) => {
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://sanskarbhusal.com.np/')
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)
  const robots = await page.goto('/robots.txt')
  expect(await robots?.text()).toMatch(/User-agent: \*\s+Allow: \//)
})

test('publishes social preview metadata with a decodable image at the advertised size', async ({ page }) => {
  const siteUrl = 'https://sanskarbhusal.com.np/'
  const imageUrl = new URL('portfolio-open-graph.jpg', siteUrl)
  const properties = {
    'og:type': 'website',
    'og:url': siteUrl,
    'og:title': 'Sanskar Bhusal — QA Engineer',
    'og:image': imageUrl.href,
    'og:image:type': 'image/jpeg',
    'og:image:width': '1200',
    'og:image:height': '630',
  }
  for (const [property, content] of Object.entries(properties)) {
    await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute('content', content)
  }
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /portrait.*sanskarbhusal\.com\.np/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', imageUrl.href)

  const dimensions = await page.evaluate(async (path) => {
    const image = new Image()
    image.src = path
    await image.decode()
    return [image.naturalWidth, image.naturalHeight]
  }, imageUrl.pathname)
  expect(dimensions).toEqual([1200, 630])
})

test('loads bundled fonts and fits desktop, tablet, and mobile without horizontal overflow', async ({
  page,
}) => {
  const fontsReady = await page.evaluate(async () => {
    await document.fonts.ready
    const loaded = Array.from(document.fonts).filter((f) => f.status === 'loaded')
    return {
      productSans: loaded.some((f) => f.family.includes('Product Sans')),
      inter: loaded.some((f) => f.family.includes('Inter')),
      mono: loaded.some((f) => f.family.includes('JetBrains Mono')),
    }
  })
  expect(fontsReady.productSans).toBe(true)
  expect(fontsReady.inter).toBe(true)
  expect(fontsReady.mono).toBe(true)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /^"?Product Sans/)

  const header = page.getByRole('banner')
  for (const width of [1920, 1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const bounds = (await header.boundingBox())!
    const baseGutter = Math.max(16, Math.min(width * 0.035, 56))
    const desktopContentWidth = Math.min(width - 2 * baseGutter, 1344)
    const expectedGutter = width < 768
      ? Math.max(16, Math.min(width * 0.05, 32))
      : (width - desktopContentWidth) / 2 + 45
    expect(bounds.x).toBeCloseTo(expectedGutter, 1)
    expect(width - (bounds.x + bounds.width)).toBeCloseTo(expectedGutter, 1)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${width}px viewport`,
    ).toBe(width)
    expect(await page.locator('#work h3, .qa-request').evaluateAll((nodes) =>
      nodes.every((node) => node.scrollWidth <= node.clientWidth + 1),
    )).toBe(true)
  }
})

test('shows the shell mark beside the accessible site name and loads the favicon and hero portrait', async ({ page }) => {
  const favicon = page.locator('head link[rel="icon"]')
  const name = page.getByRole('banner').getByRole('link', { name: 'Sanskar Bhusal', exact: true })
  const portrait = page.getByRole('img', { name: 'Portrait of Sanskar Bhusal' })

  await expect(name).toHaveText('Sanskar Bhusal')
  await expect(name.locator('[aria-hidden="true"] svg')).toBeVisible()
  await expect(favicon).toHaveCount(1)
  const iconWidth = await favicon.evaluate(async (link: HTMLLinkElement) => {
    const icon = new Image()
    icon.src = link.href
    await icon.decode()
    return icon.naturalWidth
  })
  expect(iconWidth).toBeGreaterThan(0)
  expect(await portrait.evaluate(async (image: HTMLImageElement) => {
    await image.decode()
    return image.naturalWidth
  })).toBe(1085)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.currentSrc))
    .toContain('hero-portrait-420.webp')
})

test('puts experience first and loads sharp local employer logos', async ({ page }) => {
  const firstNavLink = page.getByRole('navigation', { name: 'Primary' }).getByRole('link').first()
  await expect(firstNavLink).toHaveAttribute('href', '#experience')
  await firstNavLink.click()
  await expect(page).toHaveURL(/#experience$/)
  const sectionOrder = await page.locator('main > section').evaluateAll((sections) =>
    sections.map((section) => section.id).filter(Boolean),
  )
  expect(sectionOrder.slice(0, 3)).toEqual(['experience', 'qa', 'work'])

  const experience = page.getByRole('region', { name: 'QA Experience' })
  await experience.scrollIntoViewIfNeeded()
  const logos = experience.locator('article img')
  await expect(logos).toHaveCount(3)
  await expect.poll(() => logos.evaluateAll((images: HTMLImageElement[]) =>
    images.every((image) =>
      image.naturalWidth >= 3 * image.width &&
      (image.currentSrc.startsWith('data:') || new URL(image.currentSrc).origin === location.origin),
    ),
  )).toBe(true)
})

for (const portrait of [
  { device: 'desktop', viewportWidth: 1440, file: 'hero-portrait.webp' },
  { device: 'mobile', viewportWidth: 390, file: 'hero-portrait-420.webp' },
]) {
  test(`shows progressively finer pixels before revealing the ${portrait.device} portrait`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: portrait.viewportWidth, height: 900 })
    const { promise, resolve: releasePhoto } = Promise.withResolvers<void>()
    await page.route(`**/${portrait.file}`, async (route) => {
      await promise
      await route.fallback()
    })

    const photo = page.getByRole('img', { name: 'Portrait of Sanskar Bhusal' })
    const preview = page.locator('[data-hero-preview]')
    const frame = page.locator('[data-portrait-stage]')
    const pixels = frame.locator('canvas')
    try {
      await page.goto('/?hero=preview', { waitUntil: 'domcontentloaded' })
      await expect(preview).toBeVisible()
      await expect(preview).toHaveCSS('image-rendering', 'pixelated')
      await expect(preview).toHaveCSS('filter', 'none')
      await expect(preview).toHaveJSProperty('naturalWidth', 32)
      await expect(photo).toHaveJSProperty('naturalWidth', 0)
    } finally {
      releasePhoto()
    }
    await expect(frame).toHaveAttribute('data-portrait-stage', 'pixels')
    await expect(pixels).toBeVisible()
    const colorCount = () => pixels.evaluate((canvas: HTMLCanvasElement) => {
      const context = canvas.getContext('2d')!
      return new Set(new Uint32Array(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer)).size
    })
    const coarseColors = await colorCount()
    expect(coarseColors).toBeGreaterThan(1)
    await expect.poll(colorCount).toBeGreaterThan(coarseColors)
    await expect(frame).toHaveAttribute('data-portrait-stage', 'photo')
    await expect(pixels).toBeHidden()
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.currentSrc)).toContain(`/${portrait.file}`)
    await expect(photo).toHaveCSS('transform', 'none')
    await expect(photo).toHaveCSS('filter', 'none')
  })
}

test('loads the sharp portrait with reduced motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(page.locator('html')).not.toHaveAttribute('data-opening')
  const frame = page.locator('[data-portrait-stage]')
  await expect(frame).toHaveAttribute('data-portrait-stage', 'photo')
  await expect(frame.locator('canvas')).toBeHidden()
  await expect(page.locator('[data-hero-preview]')).toBeHidden()
  const photo = page.getByRole('img', { name: 'Portrait of Sanskar Bhusal' })
  await expect(photo).toHaveJSProperty('naturalWidth', 1085)
  await expect(photo).toHaveCSS('filter', 'none')
  await expect(page.locator('[data-hero-heading]').first()).toHaveCSS('transform', 'none')
  await page.getByRole('button', { name: 'Accessibility settings' }).click()
  await expect(page.getByRole('button', { name: 'Reduce motion' })).toBeDisabled()
})

test('opens accessibility settings by keyboard and persists all preferences', async ({
  page,
}) => {
  const nav = page.getByRole('navigation', { name: 'Primary' })
  const settings = nav.getByRole('button', { name: 'Accessibility settings' })
  const panel = nav.getByRole('group', { name: 'Accessibility settings' })
  const motion = panel.getByRole('button', { name: 'Reduce motion' })
  const theme = panel.getByRole('button', { name: 'Dark theme' })
  const textSize = panel.getByRole('button', { name: 'Larger text' })

  await settings.focus()
  await page.keyboard.press('Enter')
  await expect(settings).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(motion).toBeFocused()
  await page.keyboard.press('Space')
  await theme.click()
  await textSize.click()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(settings).toBeFocused()
  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveCSS('font-size', '18px')
  await settings.click()
  await expect(motion).toHaveAttribute('aria-pressed', 'true')
  await expect(theme).toHaveAttribute('aria-pressed', 'true')
  await expect(textSize).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('heading', { level: 1 }).click()
  await expect(panel).toBeHidden()
  await expect(page.locator('[data-hero-heading]').first()).toHaveCSS('transform', 'none')
  await expect(page.locator('[data-hero-preview]')).toBeHidden()
  await expect(page.locator('footer')).toContainText('NPT')
  await expect(page.locator('footer')).toContainText('1440×900')
})

test('keeps the three-column project grid compact when a blurred dialog opens', async ({
  page,
}) => {
  const work = page.getByRole('region', { name: 'Personal Projects' })
  const cards = work.getByRole('article')
  await expect(cards).toHaveCount(8)
  await expect(work.locator('[data-project-illustration]')).toHaveCount(8)
  const firstCard = await cards.nth(0).boundingBox()
  const secondCard = await cards.nth(1).boundingBox()
  const thirdCard = await cards.nth(2).boundingBox()
  const fourthCard = await cards.nth(3).boundingBox()
  expect(secondCard!.y).toBe(firstCard!.y)
  expect(secondCard!.x).toBeGreaterThan(firstCard!.x)
  expect(thirdCard!.y).toBe(firstCard!.y)
  expect(thirdCard!.x).toBeGreaterThan(secondCard!.x)
  expect(fourthCard!.y).toBeGreaterThan(firstCard!.y)

  await page.setViewportSize({ width: 390, height: 900 })
  const firstMobile = await cards.nth(0).boundingBox()
  const secondMobile = await cards.nth(1).boundingBox()
  expect(secondMobile!.x).toBeGreaterThan(firstMobile!.x)
  expect(secondMobile!.y).toBe(firstMobile!.y)
  await page.setViewportSize({ width: 1440, height: 900 })

  const chatCard = work.getByRole('button', { name: 'JMessenger', exact: true })
  const tcpCard = work.getByRole('button', { name: 'TCP Authentication Server Testing Tool', exact: true })
  const workSection = page.locator('#work')
  const sectionHeight = (await workSection.boundingBox())!.height
  expect(sectionHeight).toBeLessThan(750)

  await chatCard.press('Enter')
  const chatDialog = page.getByRole('dialog', { name: 'JMessenger', exact: true })
  await expect(chatDialog.getByRole('heading', { name: 'Desktop client and web version' })).toBeVisible()
  await expect(chatDialog.getByRole('button', { name: 'Close project details' })).toBeFocused()
  await expect(chatDialog.getByRole('link', { name: 'Live site' })).toBeVisible()
  expect(await chatDialog.evaluate((dialog) => getComputedStyle(dialog, '::backdrop').backdropFilter)).toBe('blur(7px)')
  expect((await workSection.boundingBox())!.height).toBe(sectionHeight)

  await chatDialog.getByRole('link', { name: 'Repository' }).press('Escape')
  await expect(chatDialog).toHaveCount(0)
  await expect(chatCard).toBeFocused()

  await tcpCard.click()
  const tcpDialog = page.getByRole('dialog', { name: 'TCP Authentication Server Testing Tool' })
  await expect(tcpDialog).toBeVisible()
  await expect(tcpDialog.getByRole('link')).toHaveCount(0)
  await page.mouse.click(8, 8)
  await expect(tcpDialog).toHaveCount(0)
  await expect(tcpCard).toBeFocused()

  await page.setViewportSize({ width: 390, height: 900 })
  const mobileHeight = (await workSection.boundingBox())!.height
  await chatCard.click()
  await expect(chatDialog).toBeVisible()
  expect((await workSection.boundingBox())!.height).toBe(mobileHeight)
  await chatDialog.getByRole('button', { name: 'Close project details' }).click()
  await expect(chatCard).toBeFocused()
})

test('uses SVG arrows and avoids emoji glyphs in the current portfolio', async ({ page }) => {
  const emojiOrArrow = /[\p{Emoji_Presentation}\u2190-\u21ff\ufe0f]/u
  const heroLinks = page.locator('section[aria-labelledby="hero-heading"]').getByRole('link')
  const workLink = page.getByRole('link', { name: 'View QA case studies' })
  const backToTop = page.getByRole('button', { name: 'Back to top' })
  await expect(heroLinks).toHaveText(['Contact me about a QA role', 'View QA case studies'])
  await expect(workLink.locator('svg')).toHaveCount(1)
  await expect(backToTop.locator('svg')).toHaveCount(1)
  await expect(page.locator('body')).not.toContainText(emojiOrArrow)
})

test('demonstrates keyboard focus returning to a disclosure in the QA case studies', async ({
  page,
}) => {
  await page.getByRole('link', { name: 'View QA case studies' }).click()
  await expect(page).toHaveURL(/#qa$/)
  const cases = page.getByRole('region', { name: 'QA Case Studies' })
  await expect(cases.getByRole('article')).toHaveCount(2)
  const keyboard = cases.getByRole('article').filter({ hasText: 'Restoring keyboard focus' })

  await keyboard.getByRole('button', { name: 'Track focus with Audit UI' }).click()
  await keyboard.getByRole('button', { name: 'Watch before and after' }).click()
  await expect(keyboard.getByRole('status')).toHaveText('FAIL Escape closes the panel. Focus is lost.')
  await expect(keyboard.getByRole('status')).toHaveText('PASS Escape closes the panel. Focus returns to the project button.')
  await keyboard.getByRole('button', { name: 'Try with your keyboard' }).click()
  await page.keyboard.press('Tab')
  const trigger = keyboard.getByRole('button', { name: 'Test notes' })
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(keyboard.getByRole('link', { name: 'Open the project cards' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
  await expect(keyboard.getByRole('status')).toHaveText('PASS Notes closed and focus returned to Test notes.')
  await expect(page.getByLabel('UI Audit telemetry').locator('[data-audit-focus]')).toHaveText(
    '<button> Test notes',
  )

  await trigger.click()
  await keyboard.getByRole('button', { name: 'Close and check focus' }).click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
})

test('shows both focus outcomes and the sample request results with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const keyboard = page.getByRole('article').filter({ hasText: 'Restoring keyboard focus' })
  await keyboard.getByRole('button', { name: 'Watch before and after' }).click()
  await expect(keyboard.getByRole('status')).toContainText('FAIL Before the fix. Escape closes the panel. Focus is lost.')
  await expect(keyboard.getByRole('status')).toContainText('PASS After the fix. Escape closes the panel. Focus returns to the project button.')

  const replay = page.getByRole('article').filter({ hasText: 'Testing concurrent server requests' })
  await replay.getByRole('button', { name: 'Run sample' }).click()
  await expect(replay.getByText('Success', { exact: true })).toHaveCount(2)
  await expect(replay.getByText('Server error', { exact: true })).toBeVisible()
  await expect(replay.getByRole('status')).toHaveText('STOP 2 successful responses. Stopped at the first error.')
})

test('reveals headings on scroll and clears motion when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const root = page.locator('html')
  const projects = page.getByRole('heading', { name: 'Personal Projects' })
  const cards = page.getByRole('region', { name: 'Personal Projects' }).getByRole('article')
  const about = page.getByRole('heading', { name: 'Background and Skills' })
  await expect(root).toHaveCSS('scroll-behavior', 'smooth')
  await expect(projects).not.toHaveCSS('transform', 'none')
  await expect(cards.first()).not.toHaveCSS('transform', 'none')

  await page.locator('#work').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await expect(projects).toBeInViewport()
  await expect(projects).toHaveCSS('transform', 'none')
  await expect(cards.first()).toHaveCSS('transform', 'none')
  await expect(projects).toHaveCSS('--heading-rule-progress', '1')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(root).toHaveCSS('scroll-behavior', 'auto')
  await expect(about).toHaveCSS('transform', 'none')
  await expect(cards.last()).toHaveCSS('transform', 'none')
})

test('preserves the published portfolio archive and its local assets', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('link', { name: 'View version 0.1 of this portfolio' }).click()
  await expect(page).toHaveURL(/\/version-0\.1\/index\.html$/)
  await expect(page.locator('.project-card')).toHaveCount(6)
  await expect(page.getByRole('heading', { name: 'Clarity: Expense Tracker' })).toBeVisible()
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', './assets/title-icon.png')
  await expect
    .poll(() =>
      page.evaluate(() => Array.from(document.images).every((image) => image.naturalWidth > 0)),
    )
    .toBe(true)
})

test('Audit UI in the navigation reveals live viewport, focus tracker, and landmark labels', async ({
  page,
}) => {
  const auditBtn = page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Audit UI', exact: true })
  await auditBtn.click()
  await expect(auditBtn).toHaveAttribute('aria-pressed', 'true')

  const hud = page.getByLabel('UI Audit telemetry')
  await expect(hud).toContainText('1440 × 900')
  await expect(page.getByText('<header>', { exact: true })).toBeVisible()
  await expect(page.getByText('<main>', { exact: true })).toBeVisible()
  await expect(page.getByText('<footer>', { exact: true })).toBeVisible()

  const header = (await page.getByRole('banner').boundingBox())!
  expect(header.width).toBeGreaterThan(1200)
  for (const section of [
    page.getByRole('main'),
    page.getByRole('contentinfo'),
    page.locator('[data-audit-ruler] .portfolio-shell'),
  ]) {
    const bounds = (await section.boundingBox())!
    expect(bounds.x).toBeCloseTo(header.x)
    expect(bounds.width).toBeCloseTo(header.width)
  }

  // Live active focus tracker updates on keyboard focus
  await page.getByRole('button', { name: 'JMessenger', exact: true }).focus()
  await expect(hud.locator('[data-audit-focus]')).toContainText('JMessenger')

  // Escape exits Audit UI when no project dialog is open.
  await page.keyboard.press('Escape')
  await expect(hud).not.toBeVisible()
})

test('navigates to Contact, copies the email address, and respects reduced motion', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' }).click()
  await expect(page).toHaveURL(/#contact$/)
  const contact = page.getByRole('region', { name: 'Contact' })
  await expect(contact).toBeInViewport()
  await expect(contact.getByRole('link', { name: 'contact@sanskarbhusal.com.np' })).toHaveAttribute(
    'href', 'mailto:contact@sanskarbhusal.com.np',
  )
  const emailBtn = contact.getByRole('button', { name: 'Copy email address' })
  await emailBtn.click()
  await expect(contact.getByRole('status')).toHaveText('Email address copied.')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'contact@sanskarbhusal.com.np',
  )

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Accessibility settings' }).click()
  await expect(page.getByRole('button', { name: 'Reduce motion' })).toBeDisabled()
})

test('reaches the contact form from the hero and requires a message before opening a draft', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'Contact me about a QA role' }).click()
  await expect(page).toHaveURL(/#contact$/)

  const form = page.getByRole('form', { name: 'Contact form' })
  const name = form.getByRole('textbox', { name: 'Name (optional)' })
  const message = form.getByRole('textbox', { name: 'Message' })
  const draft = form.getByRole('button', { name: 'Open email draft' })
  await expect(form).toBeInViewport()
  await expect(name).toBeVisible()
  await expect(draft).toHaveAccessibleDescription('Your email app opens the draft for you to send.')

  await draft.click()
  await expect(message).toBeFocused()
  await message.fill('   ')
  await draft.click()
  await expect(message).toBeFocused()
  expect(await message.evaluate((field: HTMLTextAreaElement) => field.validity.customError)).toBe(true)
  await message.fill('Hello, I have a question about your QA work.')
  expect(await message.evaluate((field: HTMLTextAreaElement) => field.validity.valid)).toBe(true)
})

async function auditA11y(page: Page, contextLabel: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    })),
    contextLabel,
  ).toEqual([])
}

test('passes WCAG 2.2 AA axe-core checks in light, dark, dialog, and Audit UI states', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await auditA11y(page, 'Light default')

  const audit = page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Audit UI', exact: true })
  await audit.click()
  await page.getByRole('button', { name: 'JMessenger', exact: true }).click()
  await auditA11y(page, 'Light + Project dialog + Audit UI')
  await page.keyboard.press('Escape')
  await expect(audit).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Accessibility settings' }).click()
  await page.getByRole('button', { name: 'Dark theme' }).click()
  await auditA11y(page, 'Dark + accessibility settings open + Audit UI')
  await page.getByRole('button', { name: 'Try with your keyboard' }).click()
  await page.getByRole('button', { name: 'Test notes' }).click()
  await auditA11y(page, 'Dark + Keyboard check open + Audit UI')
})
