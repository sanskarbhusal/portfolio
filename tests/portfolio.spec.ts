import { resolve, sep } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const dist = resolve('dist')

test.beforeEach(async ({ page }) => {
  // Exercise the Vite production output without starting another server.
  await page.route('https://portfolio.test/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const file = resolve(dist, pathname === '/' ? 'index.html' : `.${pathname}`)
    if (!file.startsWith(`${dist}${sep}`)) return route.abort()
    await route.fulfill({ path: file })
  })
  await page.goto('/')
})

test('loads bundled fonts and fits desktop, tablet, and mobile without horizontal overflow', async ({
  page,
}) => {
  const fontsReady = await page.evaluate(async () => {
    await document.fonts.ready
    const loaded = Array.from(document.fonts).filter((f) => f.status === 'loaded')
    return {
      inter: loaded.some((f) => f.family.includes('Inter')),
      mono: loaded.some((f) => f.family.includes('JetBrains Mono')),
    }
  })
  expect(fontsReady.inter).toBe(true)
  expect(fontsReady.mono).toBe(true)

  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${width}px viewport`,
    ).toBe(width)
  }
})

test('persists theme and motion controls and renders live NPT + viewport footer telemetry', async ({
  page,
}) => {
  await expect(page.getByRole('button', { name: '[Theme: Light]' })).toBeVisible()
  await page.getByRole('button', { name: '[Theme: Light]' }).click()
  await page.getByRole('button', { name: '[Motion: On]' }).click()
  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: '[Motion: Reduced]' })).toBeVisible()
  await expect(page.locator('.hero-mask-line').first()).toHaveCSS('transform', 'none')
  await expect(page.locator('footer')).toContainText('NPT')
  await expect(page.locator('footer')).toContainText('1440×900')
})

test('expands and collapses project accordion rows cleanly with click and Escape', async ({
  page,
}) => {
  const row1 = page.getByRole('button', { name: /01\s+JMessenger/ })
  const row2 = page.getByRole('button', {
    name: /02\s+TCP Authentication Server Testing Tool/,
  })

  await row1.click()
  await expect(row1).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: /Repo/ })).toHaveCount(1)
  await expect(page.getByRole('link', { name: /Live/ })).toHaveCount(1)

  // Expanding row 2 collapses row 1
  await row2.click()
  await expect(row2).toHaveAttribute('aria-expanded', 'true')
  await expect(row1).toHaveAttribute('aria-expanded', 'false')
  const tcpPanel = page.getByRole('region', { name: /TCP Authentication Server/ })
  await expect(tcpPanel.getByRole('link')).toHaveCount(0)

  // Escape collapses the open row
  await page.keyboard.press('Escape')
  await expect(row2).toHaveAttribute('aria-expanded', 'false')
})

test('uses SVG arrows and avoids emoji glyphs in the current portfolio', async ({ page }) => {
  const emojiOrArrow = /[\p{Emoji_Presentation}\u2190-\u21ff\ufe0f]/u
  const workLink = page.getByRole('link', { name: 'View selected work' })
  const backToTop = page.getByRole('button', { name: 'Back to top' })
  await expect(workLink.locator('svg')).toHaveCount(1)
  await expect(backToTop.locator('svg')).toHaveCount(1)
  await expect(page.locator('body')).not.toContainText(emojiOrArrow)
})

test('preserves the published portfolio archive and its local assets', async ({ page }) => {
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

test('[Audit UI] reveals live viewport, focus tracker, and landmark labels', async ({
  page,
}) => {
  const auditBtn = page.getByRole('button', { name: '[Audit UI]' })
  await auditBtn.click()
  await expect(page.getByRole('button', { name: '[Audit UI: On]' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  const hud = page.getByLabel('UI Audit telemetry')
  await expect(hud).toContainText('1440 × 900')
  await expect(page.getByText('<header>', { exact: true })).toBeVisible()
  await expect(page.getByText('<main>', { exact: true })).toBeVisible()
  await expect(page.getByText('<footer>', { exact: true })).toBeVisible()

  // Live active focus tracker updates on keyboard focus
  await page.getByRole('button', { name: /01\s+JMessenger/ }).focus()
  await expect(hud.locator('[data-audit-focus]')).toContainText('JMessenger')

  // Escape exits Audit UI when no accordion row is open
  await page.keyboard.press('Escape')
  await expect(hud).not.toBeVisible()
})

test('copies email inline and respects OS prefers-reduced-motion', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const emailBtn = page.getByRole('button', { name: /Copy email address/ })
  await emailBtn.click()
  await expect(emailBtn).toHaveText('Copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'contact@sanskarbhusal.com.np',
  )

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('button', { name: '[Motion: Reduced]' })).toBeDisabled()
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

test('passes WCAG 2.2 AA axe-core checks in Light, Dark, Expanded, and Audit modes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await auditA11y(page, 'Light default')

  await page.getByRole('button', { name: /01\s+JMessenger/ }).click()
  await page.getByRole('button', { name: '[Audit UI]' }).click()
  await auditA11y(page, 'Light + Expanded + Audit UI')

  await page.getByRole('button', { name: '[Theme: Light]' }).click()
  await auditA11y(page, 'Dark + Expanded + Audit UI')
})
