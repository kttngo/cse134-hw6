// Builds a link or asset path that respects the site's base path
// (astro.config.mjs → base). Use this instead of hard-coding "/about/".
//   url("")          → "/"            (or "/repo-name/" on a sub-path host)
//   url("about/")    → "/about/"
//   url("styles.css")→ "/styles.css"
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function url(path = "") {
  return `${base}/${path.replace(/^\//, "")}`;
}
