# Katie Ngo's Portfolio (CSE 134B HW6)

My portfolio, built with [Astro](https://astro.build). One build produces the whole site.

## Build and preview

Requires Node.js 18+ and npm.

```bash
npm ci            # install the exact versions in package-lock.json
npm run build     # generate the site into dist/
npm run preview   # serve dist/ at http://localhost:4321/
```

Pages to check in the preview:

- Home: http://localhost:4321/
- About: http://localhost:4321/about/
- Projects: http://localhost:4321/projects/
- Contact: http://localhost:4321/contact/

## Project structure

| Path | What it is |
|---|---|
| `src/layouts/BaseLayout.astro` | Page shell for every page: `<head>`, skip link, header, footer |
| `src/components/Header.astro` | Site name, main navigation, theme toggle (edit the nav here once) |
| `src/components/Footer.astro` | Shared footer with contact links |
| `src/pages/` | One file per page; each holds only that page's main content |
| `src/utils/url.js` | Builds links and asset paths from the site's base path |
| `public/` | Copied as-is into the build: `styles.css`, `theme.js`, `form.js`, `images/` |
| `astro.config.mjs` | Astro configuration |

## Hosting under a sub-path

Links and assets are built from Astro's base path, not hard-coded. On a host that serves the site from a sub-path (for example GitHub Pages at `/repo-name/`), build with:

```bash
BASE_PATH=/repo-name/ npm run build
```
