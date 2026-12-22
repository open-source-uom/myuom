import { parse } from "node-html-parser";
import { BASE, getHtml } from "./fetch.js";

// Same codes as DEPARTMENT_CODES in src/assets/data/DepNames.js
export const DEPARTMENTS = ["dai", "eco", "ba", "fin", "ies", "bso", "msa", "esp"];

export const clean = (s) => s.replace(/\s+/g, " ").trim();

// The page's content column. On some pages (news posts, a few clubs) the
// header's markup throws the parser off and <main> disappears, so if it
// isn't there we go by the column's class alone
export const contentOf = (root) =>
  root.querySelector("main .cell-md-8") ??
  root.querySelector("main .cell-sm-8") ??
  root.querySelector(".cell-md-8") ??
  root.querySelector(".cell-sm-8") ??
  root.querySelector("main") ??
  root;

// Every department page has its own menu on the side, that's where the staff
// and schedule pages are linked from. Reading them from there means we follow
// the department when it moves a page (ba makes a new one every semester).
export const departmentLinks = (html, code) =>
  parse(html)
    .querySelectorAll("a")
    .map((a) => ({ href: a.getAttribute("href") ?? "", text: clean(a.text) }))
    .filter((l) => l.text && l.href.startsWith(`${BASE}/${code}/`));

export async function loadDepartment(code) {
  const html = await getHtml(`${BASE}/${code}`);
  return { code, links: departmentLinks(html, code), html };
}

const years = (text) => (text.match(/20\d\d/g) ?? []).map(Number);

// First link whose text matches, but if some of them carry a year, the newest one
export function pickLink(dep, pattern, skip = /$^/) {
  const found = dep.links.filter((l) => pattern.test(l.text) && !skip.test(l.text));
  if (!found.length) return null;
  const dated = found.filter((l) => years(l.text).length);
  if (!dated.length) return found[0].href;
  return dated.sort((a, b) => Math.max(...years(b.text)) - Math.max(...years(a.text)))[0].href;
}
