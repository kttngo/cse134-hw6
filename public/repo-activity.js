// <repo-activity> web component: recent GitHub activity for a project's repository
"use strict";

const GITHUB_API = "https://api.github.com/repos";
const REQUEST_TIMEOUT_MS = 10000;
const COMMITS_TO_FETCH = 10;
const LIMIT_OPTIONS = [3, 5, 10];
const DEFAULT_LIMIT = 5;

const dateFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" });

function safeWebUrl(value) {
  if (typeof value !== "string" || value === "") {
    return "";
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch (error) {
    return "";
  }
}

function readDate(value) {
  const date = new Date(value);
  return typeof value === "string" && !Number.isNaN(date.getTime()) ? date : null;
}

function readCount(value) {
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

// Checks the repository response and keeps only the fields we use
function readRepo(data) {
  if (typeof data !== "object" || data === null) {
    throw new Error("GitHub's response wasn't a repository.");
  }
  if (typeof data.full_name !== "string" || data.full_name === "") {
    throw new Error("The repository was missing its name.");
  }
  const htmlUrl = safeWebUrl(data.html_url);
  if (!htmlUrl) {
    throw new Error("The repository was missing its link.");
  }

  return {
    name: data.full_name,
    url: htmlUrl,
    homepage: safeWebUrl(data.homepage),
    language: typeof data.language === "string" && data.language !== "" ? data.language : "Not listed",
    stars: readCount(data.stargazers_count),
    forks: readCount(data.forks_count),
    pushedAt: readDate(data.pushed_at),
  };
}

// Checks the commits response & skips any commit that is missing what we show
function readCommits(data) {
  if (!Array.isArray(data)) {
    throw new Error("GitHub's response wasn't a list of commits.");
  }

  const commits = [];
  for (const item of data) {
    const details = item && item.commit;
    const message = details && typeof details.message === "string" ? details.message.split("\n")[0].trim() : "";
    const url = safeWebUrl(item && item.html_url);
    if (!message || !url || typeof item.sha !== "string") {
      continue;
    }
    const author = details.author || {};
    commits.push({
      sha: item.sha.slice(0, 7),
      message,
      url,
      author: typeof author.name === "string" && author.name !== "" ? author.name : "Unknown author",
      date: readDate(author.date),
    });
  }
  return commits;
}

// Turns a failed response into a message a visitor can act on
function describeHttpError(response) {
  if (response.status === 404) {
    return "GitHub couldn't find this repository. It may be private or renamed.";
  }
  if ((response.status === 403 || response.status === 429) && response.headers.get("x-ratelimit-remaining") === "0") {
    return "GitHub's hourly limit for visitors was reached. Try again in a few minutes.";
  }
  return `GitHub responded with an error (status ${response.status}).`;
}

async function getJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(describeHttpError(response));
  }
  try {
    return await response.json();
  } catch (error) {
    throw new Error("GitHub sent a response that wasn't valid JSON.");
  }
}

class RepoActivity extends HTMLElement {
  static observedAttributes = ["limit"];

  constructor() {
    super();
    this.repo = null;
    this.commits = [];
    this.loading = false;
    this.built = false;
  }

  connectedCallback() {
    const repoName = this.getAttribute("repo") || "";
    if (!/^[\w.-]+\/[\w.-]+$/.test(repoName)) {
      return;
    }
    this.repoName = repoName;

    if (!this.built) {
      this.buildInterface();
      this.built = true;
    }
    this.load();
  }

  attributeChangedCallback(name) {
    if (name === "limit" && this.built) {
      this.showCommits();
    }
  }

  get limit() {
    const value = Number(this.getAttribute("limit"));
    return LIMIT_OPTIONS.includes(value) ? value : DEFAULT_LIMIT;
  }

  buildInterface() {
    this.replaceChildren();

    this.summary = document.createElement("dl");
    this.summary.className = "repo-summary";
    this.languageValue = this.addDetail("Language");
    this.updatedValue = this.addDetail("Last updated");
    this.popularityValue = this.addDetail("Stars / forks");
    this.summary.hidden = true;

    this.commitHeading = document.createElement("h3");
    this.commitHeading.className = "repo-commits-heading";
    this.commitHeading.textContent = "Latest commits";

    this.commitList = document.createElement("ol");
    this.commitList.className = "repo-commits";

    // Hidden until the first successful load
    this.commitHeading.hidden = true;
    this.commitList.hidden = true;

    this.links = document.createElement("p");
    this.links.className = "repo-links";
    this.repoLink = document.createElement("a");
    this.repoLink.href = `https://github.com/${this.repoName}`;
    this.repoLink.textContent = "View the repository on GitHub";
    this.links.appendChild(this.repoLink);

    const controls = document.createElement("div");
    controls.className = "repo-controls";
    this.refreshButton = document.createElement("button");
    this.refreshButton.type = "button";
    this.refreshButton.textContent = "Refresh";
    this.refreshButton.addEventListener("click", () => this.load());
    controls.appendChild(this.refreshButton);

    this.status = document.createElement("p");
    this.status.className = "repo-status";
    this.status.setAttribute("role", "status");

    this.append(this.summary, this.commitHeading, this.commitList, this.links, controls, this.status);
  }

  addDetail(label) {
    const term = document.createElement("dt");
    term.textContent = label;
    const value = document.createElement("dd");
    this.summary.append(term, value);
    return value;
  }

  setStatus(message, state) {
    this.status.textContent = message;
    this.status.dataset.state = state;
  }

  showRepo() {
    const { repo } = this;
    this.languageValue.textContent = repo.language;
    this.updatedValue.textContent = repo.pushedAt ? dateFormat.format(repo.pushedAt) : "Unknown";
    this.popularityValue.textContent = `${repo.stars} / ${repo.forks}`;
    this.summary.hidden = false;

    this.repoLink.href = repo.url;
    const docs = this.links.querySelector(".repo-docs");
    if (repo.homepage && !docs) {
      const link = document.createElement("a");
      link.className = "repo-docs";
      link.href = repo.homepage;
      link.textContent = "Project website";
      this.links.append(" · ", link);
    }
  }

  showCommits() {
    const shown = this.commits.slice(0, this.limit);
    this.commitHeading.textContent = shown.length
      ? `Latest ${shown.length} commit${shown.length === 1 ? "" : "s"}`
      : "Latest commits";

    const items = shown.map((commit) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = commit.url;
      link.textContent = commit.message;
      const meta = document.createElement("span");
      meta.className = "repo-commit-meta";
      const when = commit.date ? ` on ${dateFormat.format(commit.date)}` : "";
      meta.textContent = `${commit.author}${when} · ${commit.sha}`;
      item.append(link, meta);
      return item;
    });
    this.commitList.replaceChildren(...items);
    this.commitHeading.hidden = !this.repo;
    this.commitList.hidden = !this.repo;
  }

  async load() {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.refreshButton.setAttribute("aria-disabled", "true");
    this.setAttribute("aria-busy", "true");
    this.setStatus("Loading recent activity from GitHub…", "loading");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const base = `${GITHUB_API}/${this.repoName}`;

    try {
      const [repoData, commitData] = await Promise.all([
        getJson(base, controller.signal),
        getJson(`${base}/commits?per_page=${COMMITS_TO_FETCH}`, controller.signal),
      ]);

      this.repo = readRepo(repoData);
      this.commits = readCommits(commitData);
      this.showRepo();
      this.showCommits();

      const count = this.commits.length;
      this.setStatus(
        count ? `Loaded ${count} recent commits from GitHub.` : "Loaded the repository. It has no commits to show yet.",
        "ok"
      );
      this.refreshButton.textContent = "Refresh";
    } catch (error) {
      let reason = error.message;
      if (error.name === "AbortError") {
        reason = "The request took too long.";
      } else if (error instanceof TypeError) {
        reason = "Couldn't reach GitHub. Check your internet connection.";
      }
      const kept = this.repo ? " The last activity that loaded is still shown." : "";
      this.setStatus(`Couldn't load recent activity. ${reason}${kept} Press Try again to retry.`, "error");
      this.refreshButton.textContent = "Try again";
    } finally {
      clearTimeout(timer);
      this.loading = false;
      this.refreshButton.removeAttribute("aria-disabled");
      this.removeAttribute("aria-busy");
    }
  }
}

customElements.define("repo-activity", RepoActivity);

// Page control outside the component
const LIMIT_STORAGE_KEY = "repo-activity-limit";
const limitControl = document.getElementById("commit-limit");
const limitWrapper = document.getElementById("commit-limit-control");
const activity = document.querySelector("repo-activity");

function readSavedLimit() {
  try {
    const saved = Number(localStorage.getItem(LIMIT_STORAGE_KEY));
    return LIMIT_OPTIONS.includes(saved) ? saved : DEFAULT_LIMIT;
  } catch (error) {
    return DEFAULT_LIMIT;
  }
}

function saveLimit(limit) {
  try {
    localStorage.setItem(LIMIT_STORAGE_KEY, String(limit));
  } catch (error) {
    
  }
}

if (limitControl && activity) {
  function applyLimit(limit) {
    activity.setAttribute("limit", String(limit));
    limitControl.value = String(limit);
  }

  limitControl.addEventListener("change", () => {
    const limit = Number(limitControl.value);
    applyLimit(limit);
    saveLimit(limit);
  });

  applyLimit(readSavedLimit());
  if (limitWrapper) {
    limitWrapper.hidden = false;
  }
}
