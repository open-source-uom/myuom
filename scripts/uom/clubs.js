// Student clubs & teams, from the "Δικτυώσου" list on uom.gr/foithtika and
// each club's own page there (logo, what they do, how to reach them).
// Clubs whose link goes to their own site only get their name & that link.

import { parse } from "node-html-parser";
import { BASE, absolute, getHtml } from "./fetch.js";
import { clean } from "./departments.js";

export const CLUBS_PAGE = `${BASE}/foithtika`;

// The same list also has the alumni registry form, which isn't a club
const NOT_A_CLUB = /alumni|μητρώο αποφοίτων/i;

export async function listClubs() {
  const root = parse(await getHtml(CLUBS_PAGE));
  const heading = root.querySelectorAll("h6").find((h) => clean(h.text) === "Δικτυώσου");
  if (!heading) throw new Error("clubs: no Δικτυώσου list on /foithtika");

  let box = heading.parentNode;
  while (box && box.querySelectorAll("a").length < 5) box = box.parentNode;
  const clubs = box
    .querySelectorAll("a")
    .map((a) => ({ name: clean(a.text), url: absolute(a.getAttribute("href") ?? "", CLUBS_PAGE) }))
    .filter((c) => c.name && !NOT_A_CLUB.test(c.name) && !NOT_A_CLUB.test(c.url));
  if (clubs.length < 5) throw new Error("clubs: the list came out nearly empty, the page probably changed");
  return clubs;
}

export const isUomPage = (url) => new URL(url).hostname === "www.uom.gr";

export async function readClubPage(url) {
  const root = parse(await getHtml(url));
  // A few pages have markup the parser can't find <main> in, the column is enough
  const content =
    root.querySelector("main .cell-sm-8") ?? root.querySelector("main") ?? root.querySelector(".cell-sm-8") ?? root;

  // Some pages write in <p>, others in lines with <br>, so go by the text's lines.
  // Lines that are just a link or an email are shown as buttons instead
  const title = clean(content.querySelector("h2")?.text ?? "");
  const description = content.structuredText
    .split("\n")
    .map(clean)
    .filter((line) => line.length > 20 && line !== title && !/https?:\/\/|\S+@\S+\.\w+/.test(line));

  const emails = [];
  const links = [];
  for (const a of content.querySelectorAll("a")) {
    const href = a.getAttribute("href") ?? "";
    if (href.startsWith("mailto:")) emails.push(href.slice(7).trim());
    else if (/^https?:/.test(href) && !href.startsWith(BASE)) links.push(href);
  }

  const logo = content.querySelector("img")?.getAttribute("src");
  return {
    logo: logo ? absolute(logo, url) : null,
    description,
    emails: [...new Set(emails)],
    links: [...new Set(links)],
  };
}
