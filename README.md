# Sanskar Bhusal — Portfolio

Personal portfolio for Sanskar Bhusal, a QA Engineer in Nepal. The site uses React, TypeScript, Vite, Tailwind CSS 4, and GSAP. [Live portfolio](https://sanskarbhusal.com.np)

## Portfolio features

- The hero’s hiring link opens the Contact section. The contact form prepares a draft in the visitor’s email app for them to send.
- Scroll reveals and animated demo feedback respect both the system and in-site reduced-motion settings. Text links use stronger underlines on hover and keyboard focus.
- The QA case studies include keyboard-focus and simulated TCP request demos. Playwright checks six viewport widths, and axe-core checks four interface states.

## Develop

Use the Node.js and pnpm versions pinned in [.mise.toml](.mise.toml).

```sh
pnpm install
pnpm dev
```

Vite compiles the React and TypeScript source and serves it at `http://localhost:5500/` by default.

## Build and test

```sh
pnpm build
pnpm exec tsc --noEmit
pnpm exec playwright install chromium
pnpm test
```

Install Chromium once per environment. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use a local Chromium-compatible browser. Playwright tests the files in `dist/` directly, so build before testing. Run `pnpm preview` to browse the production build locally.

## File map

| Path | Role |
| --- | --- |
| [src/App.tsx](src/App.tsx) and [src/components/](src/components/) | Page sections, project panels, theme, motion, and audit controls |
| [src/components/ContactForm.tsx](src/components/ContactForm.tsx) | Contact form validation and email draft |
| [src/data/projects.ts](src/data/projects.ts) | Profile, experience, education, projects, and skills |
| [src/index.css](src/index.css) | Tailwind entry point, bundled fonts, theme colors, and interaction styles |
| [tests/portfolio.spec.ts](tests/portfolio.spec.ts) | Responsive layout, interaction, and accessibility checks |
| [public/version-0.1/](public/version-0.1/) | Original static Tailwind 3 site and its assets, served at `/version-0.1/index.html` |
| [.figma/make/](.figma/make/) and [vite.config.ts](vite.config.ts) | Site metadata, developer preview, and static publishing setup |

## Maintenance

- Keep profile and project claims grounded in verified source material. Consult the local `linkedIn.txt` planning notes when available.
- Use the portrait-inspired charcoal and warm gray palette in the current portfolio. Preserve the published design in the version 0.1 archive.
- Start routine edits in `src/`. Skip dependencies, build output, lockfiles, binary assets, and the archived site's compiled CSS during routine source reviews.
- Vite copies the version 0.1 archive into `dist/` as static files. Its own `csswatch` script is available for changes to the archived stylesheet.
- Keep the Figma Make scripts and configuration in version control so Code Layers can reuse the install, preview, and publish setup on reimport. [Figma Git workflow](https://help.figma.com/hc/en-us/articles/44220165255063-Use-Git-with-Figma-Make-and-code-layers#h_01M5X47F86RN1RW0F8565KZHB8)
- The custom domain is `sanskarbhusal.com.np`. [CNAME](CNAME)
