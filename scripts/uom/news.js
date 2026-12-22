// Department announcements. uom.gr has no RSS feed, but every department's
// home page (which we load anyway) lists its 10 newest posts. A post doesn't
// change once it's up, so its text is read once and kept.

import { parse } from "node-html-parser";
import { absolute, getHtml } from "./fetch.js";
import { clean, contentOf } from "./departments.js";

// "2026-12-18 12:46:59" as it's written under each post
const postedAt = (text) => text.match(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/)?.[0].replace(" ", "T") ?? null;

export function parseNewsList(html, pageUrl) {
  return parse(html)
    .querySelectorAll("article.post-news")
    .map((article) => {
      const link = article.querySelector("h6 a, h5 a, h4 a");
      if (!link) return null;
      const url = absolute(link.getAttribute("href") ?? "", pageUrl);
      return {
        id: new URL(url).pathname.match(/^\/(\d+)-/)?.[1] ?? url,
        title: clean(link.text),
        url,
        date: postedAt(article.querySelector("ul")?.text ?? ""),
      };
    })
    .filter(Boolean);
}

// A post's (or any plain page's) text, line by line, and what it links to.
// Files stay on uom.gr, they're only linked
export function postFromHtml(html, url) {
  const root = parse(html);
  const content = contentOf(root);
  const body = content.querySelector(".ve") ?? content;
  const title = clean(content.querySelector("h2")?.text ?? "");

  const files = [];
  const links = [];
  for (const a of body.querySelectorAll("a")) {
    const href = a.getAttribute("href");
    if (!href || href.startsWith("mailto:")) continue;
    const target = absolute(href, url);
    const name = clean(a.text) || decodeURIComponent(target.split("/").pop());
    // Posts often link the same file twice, from its name & from a "here"
    if ([...files, ...links].some((seen) => seen.url === target)) continue;
    if (/\/assets\//.test(target)) files.push({ title: name, url: target });
    else if (/^https?:/.test(target)) links.push({ title: name, url: target });
  }

  return {
    title,
    text: body.structuredText.split("\n").map(clean).filter((line) => line && line !== title),
    files,
    links,
  };
}

export const readPost = async (url) => postFromHtml(await getHtml(url), url);
