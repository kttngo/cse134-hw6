# Katie Ngo's Portfolio (CSE 134B HW6)

My portfolio, built with [Astro](https://astro.build). One build produces the whole site.

## Build and preview

Requires **Node.js 22.12 or newer** (Astro 7's minimum) and npm. Tested with Node.js 22.23.5 and npm 10.9.9.

```bash
npm ci            # install the exact versions in package-lock.json
npm run build     # generate the site into the dist/ folder
npm run preview   # serve dist/ at http://localhost:4321/
```

Pages to check in the preview:

- Home: http://localhost:4321/
- About: http://localhost:4321/about/
- Projects: http://localhost:4321/projects/
- A project page: http://localhost:4321/projects/manta-issue-tracker/
- Contact: http://localhost:4321/contact/

The generated output folder is **`dist/`**. To host the site anywhere, upload the contents of `dist/`, or point the host at this repository with build command `npm run build` and output folder `dist`.

**Deployed site:** https://cse134-hw6.netlify.app/

## Rebuild checks

### Part 1: shared layout

Every page uses `src/layouts/BaseLayout.astro`, which includes the shared header (`src/components/Header.astro`) and footer (`src/components/Footer.astro`). To check it, change the text in `Footer.astro`, run `npm run build`, and the change appears on every page:

- https://cse134-hw6.netlify.app/
- https://cse134-hw6.netlify.app/about/
- https://cse134-hw6.netlify.app/projects/
- https://cse134-hw6.netlify.app/projects/manta-issue-tracker/
- https://cse134-hw6.netlify.app/contact/

### Part 2: adding a collection entry

The projects collection comes from one source: the Markdown files in `src/content/projects/` (required fields are defined in `src/content.config.js`). The third entry, `portfolio-site.md`, was added through that folder alone. After rebuilding, it appeared on the index and got its own page:

- Index: https://cse134-hw6.netlify.app/projects/
- New detail page: https://cse134-hw6.netlify.app/projects/portfolio-site/

To repeat the check, copy any file in `src/content/projects/` to a new name (for example `test-project.md`), change its `title`, and run `npm run build`. A new card appears on `/projects/`, and the page is generated at `/projects/test-project/`.

## Project structure

| Path | What it is |
|---|---|
| `src/layouts/BaseLayout.astro` | Page shell for every page: `<head>`, skip link, header, footer |
| `src/components/Header.astro` | Site name, main navigation, theme toggle (edit the nav here once) |
| `src/components/Footer.astro` | Shared footer with contact links |
| `src/pages/` | One file per page; each holds only that page's main content |
| `src/content/projects/` | **The projects collection**: one Markdown file per project |
| `src/content.config.js` | Defines the projects collection and the front matter each file needs |
| `src/pages/projects/index.astro` | Generated projects index (`/projects/`) |
| `src/pages/projects/[slug].astro` | One template that generates every project page (`/projects/<file-name>/`) |
| `src/components/ProjectCard.astro` | Project summary card used on the index and the home page |
| `src/components/RepoActivity.astro` | "Recent activity on GitHub" section on project pages that have a `repo` |
| `public/repo-activity.js` | The `<repo-activity>` Web Component and its "Commits to show" page control |
| `src/utils/url.js` | Builds links and asset paths from the site's base path |
| `public/` | Copied as-is into the build: `styles.css`, `theme.js`, `form.js`, `images/` |
| `astro.config.mjs` | Astro configuration |

## Adding a project

Projects come from one source: the Markdown files in `src/content/projects/`. To add one, create a new file there and rebuild. Nothing else needs to change.

```markdown
---
title: My New Project
summary: One or two sentences shown on the projects index.
role: Developer
stack: [Python, SQL]
timeline: 4 weeks
order: 4                 # position on the index (lower = first)
featured: false          # true also shows it on the home page

---

## About

What the project is and why we built it.
```

After `npm run build`, the project has a card on `/projects/` and its own page at `/projects/my-new-project/` (the URL comes from the file name). Changing a title or summary in a file updates the index, the detail page, and the home page together.

## Hosting under a sub-path

Links and assets are built from Astro's base path. On a host that serves the site from a sub-path (for example GitHub Pages at `/repo-name/`), build with:

```bash
BASE_PATH=/repo-name/ npm run build
```

## Portfolio Walkthrough

> **Deployed site:** https://cse134-hw6.netlify.app

### 1. Visitor task and design decisions

**Who the site is for and their task.** The site is for recruiters and hiring managers looking at me for machine learning, software engineering, or research roles. One task they come to do is **check that my project work is real**: read what I built, then see the actual code and what was worked on recently.

**Route from the homepage.** On `/`, the intro says who I am and what I'm looking for, with two links: **See my projects** and **Get in touch**. The visitor can:

1. Click a project title in **Featured Projects**, or **See my projects** / **Projects** in the nav to browse all of them at `/projects/`.
2. On `/projects/manta-issue-tracker/`, read the role, stack, timeline, and About / My Role / Result sections.
3. Scroll to **Recent activity on GitHub**. The `<repo-activity>` component shows the repo's language, last update, stars/forks, and the latest commits, each linking to GitHub.
4. Use **← Back to all projects** to compare another project, or **Contact** in the nav to reach out.

**Why the component is there:** Right after reading my description of a project, visitors can check it against the real repository without leaving the page or searching GitHub. That's why it's on the project detail pages and not the homepage.

**Files and their Roles**

| Role | Files |
|---|---|
| Shared layout | `src/layouts/BaseLayout.astro` (`<head>`, skip link, `<main>`), `src/components/Header.astro` (nav, theme toggle), `src/components/Footer.astro` |
| Page content | `src/pages/index.astro`, `about.astro`, `contact.astro`; projects come from `src/content/projects/*.md`, rendered by `src/pages/projects/index.astro` and `src/pages/projects/[slug].astro` through `src/components/ProjectCard.astro` |
| Component | `public/repo-activity.js` (the custom element and the page control), `src/components/RepoActivity.astro` (heading, intro, select, no-JS fallback), `repo-activity` rules in `public/styles.css` |

**Build time vs. browser:**

- **At build time,** Astro turns the pages and the project Markdown files into plain HTML in `dist/`, including the project index, one page per project, and the component's heading and fallback link.
- **In the browser,** `public/repo-activity.js` makes two network requests to the GitHub API and fills in the latest activity without reloading the page. The "Commits to show" select only re-renders data that's already loaded and saves the choice in `localStorage`.

### 2. Testing and failure recovery

**Success:** On `/projects/manta-issue-tracker/`, the status line first reads "⏳ Loading recent activity from GitHub…" and the list is dimmed. Then it fills in the language, last-updated date, number of forks, "View the repository on GitHub · Project website", and the latest commits. The status reads "Loaded 10 recent commits from GitHub."

**Blocked:** I loaded the page, then set DevTools → Network to **Offline** and pressed **Refresh**. The status turned red: "✖ Couldn't load recent activity. Couldn't reach GitHub. Check your internet connection. The last activity that loaded is still shown. Press Try again to retry." The button changed to **Try again**, and the commits from the earlier load stayed on screen. The rest of the page (nav, theme toggle, project text) kept working.

**Unblocked and retried:** I set the network back to **No throttling** and pressed **Try again**. The error cleared, the status went back to "Loaded _N_ recent commits from GitHub.", and the button went back to **Refresh**, all without reloading the page.

**With JavaScript disabled:** Every page and nav link still works, because they are plain HTML from the build. On the project page, the full write-up is there, the **Commits to show** select stays hidden, and the component shows its fallback.

**Where the code handles each case:**

- **Loading and success.** `load()` in `public/repo-activity.js` sets the status and `aria-busy`, then calls `readRepo()` and `readCommits()`, which check every field (strings, dates, and `https:`-only links via `safeWebUrl()`) before `showRepo()` and `showCommits()` write them with `textContent`.
- **Failure.** The `catch` in `load()` explains offline errors (`TypeError`) and the 10-second timeout (`AbortError`). `describeHttpError()` handles 404 and GitHub's rate limit. `getJson()` catches invalid JSON. The button becomes **Try again**, the last good data stays, and `finally` always clears the busy state.
- **No JavaScript.** The fallback `<p>` inside `<repo-activity>` and the `hidden` select are in `src/components/RepoActivity.astro`. The script only replaces them once it runs.
- **Status announcements.** The status line has `role="status"`, so screen readers announce each message.

### 3. Technical explanation: progressive enhancement (Option C)

**The difference.** Progressive enhancement starts from a baseline that works everywhere (HTML content, links, and forms without scripts) and adds features on top when the browser supports them. Graceful degradation starts from the full experience and makes sure it fails when something is missing.

**Where my site uses progressive enhancement:**

- **Content and navigation are built HTML.** Astro writes every page, nav link, project card, and detail page into `dist/` at build time. All of them work with JavaScript disabled.
- **The contact form.** `src/pages/contact.astro` uses `required`, `minlength`/`maxlength`, and `type="email"`, so the browser validates without scripts. `public/form.js` adds the live error list and character counter.
- **The theme toggle.** `#theme-toggle` in `Header.astro` starts `hidden`, and `theme.js` only shows it once it can actually switch themes.

**Where it also degrades gracefully:** Inside the component, when the API fails after JavaScript has loaded, the component keeps the last data it loaded, explains the failure, and offers **Try again** instead of breaking.

**How I verified it:** I disabled JavaScript in the browser and followed Home → Projects → each project → back, checking that the fallback link appears and the select stays hidden.

### 4. Changed requirement: a teammate who knows Markdown adds entries (Option B)

A project is one file in `src/content/projects/`, and the README shows a template. The required fields are already defined in one place, in `src/content.config.js`. When a field is missing, the build stops. I tested this by deleting `summary` from `reddit-post-popularity.md`:

```text
[InvalidContentEntryDataError] projects → reddit-post-popularity data does not match collection schema.
  summary: Required
```

That catches the mistake, but only when the teammate runs a build, and it doesn't catch valid but unhelpful entries (an image with no alt text, a one-word summary).

**Technical approach:**

1. **Template file.** Add `src/content/projects/_template.md` with every field and a comment saying what each one is for. Change the loader pattern in `src/content.config.js` to `"[!_]*.md"` so files starting with `_` aren't published.
2. **Stricter schema in `src/content.config.js`.**
   - `summary: z.string().min(40).max(220)` keeps index cards consistent.
   - `timeline` and `role` must not be empty.
   - A `.refine()` makes `imageAlt` required whenever `image` is set.
   - Each rule gets a custom message, e.g. "Add imageAlt describing the image for screen reader users."
3. **Image check.** A small check in the schema or a script confirms `image` points to a file that exists in `public/images/`, so a typo doesn't become a broken image.
4. **Docs.** Expand the README's "Adding a project" section into short `CONTRIBUTING.md` steps: copy the template, rename it, fill in the fields, open a pull request.

**What changes:**

- **The teammate** never touches `.astro` files, sees every field in the template, and gets error messages written for them.

**Tradeoffs.**

- Stricter rules can block a legitimate entry.
- A file-exists check for images adds logic outside Astro's schema.

**How I'd test it.**

- Keep a few broken fixtures (missing `summary`, `image` without `imageAlt`) and confirm `npm run build` fails on each with the expected message.
- Add a new valid entry, rebuild, and check that it appears on `/projects/` and gets its own page.

### 5. Evaluating an AI code review

I gave an AI assistant the "Commits to show" page control from the end of `public/repo-activity.js` (`LIMIT_OPTIONS`, `readSavedLimit()`, `saveLimit()`, and the `change` handler) with the review prompt.

![AI code review, part 1](docs/ai-review-1.png)
![AI code review, part 2](docs/ai-review-2.png)
![AI code review, part 3](docs/ai-review-3.png)

**What it recommended:** It said the code is easy to maintain because the storage logic is split into small functions. It suggested adding one `normalizeLimit()` function, since `readSavedLimit()` checks the saved value against `LIMIT_OPTIONS` but the `change` handler uses `Number(limitControl.value)` without checking it.

**Checking it against my code:**

- **It's right that the handler doesn't check the value.** I tested this by adding a "7" option to the select in DevTools and choosing it. The component got `limit="7"`, `7` was saved to `localStorage`, and the select said 7 while the list showed 5 commits. After a reload, it went back to 5.
- **It missed that the component already checks the value.** `get limit()` in the `RepoActivity` class does the same `LIMIT_OPTIONS.includes(...)` check, so a bad value never breaks the list. The real problem is only that the select and the list can disagree. The AI only saw the excerpt, so it couldn't know this.

**Its tradeoff and tests:** The tradeoff it named is fair and small. Its test table matches what I'd check, and its "user selects an invalid value → falls back to 5" row is exactly the case that fails today, since the select still shows 7.

**My decision - Revise:** I'd add `normalizeLimit()` and use it in `readSavedLimit()`, the `change` handler, and `get limit()`, so the check really lives in one place. I'd also add a comment in `RepoActivity.astro` saying the options must match `LIMIT_OPTIONS`.

**What I'd test before making the change:**

- Choosing 3, 5, and 10 with the keyboard updates the list, and the choice is restored after a reload.
- Setting `localStorage` to `"7"` or `"abc"` falls back to 5.
