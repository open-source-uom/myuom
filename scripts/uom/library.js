// Notices about the library's opening hours (holidays, exams, summer).
// The library posts its hours only as news on lib.uom.gr, often as a poster,
// so we keep the notices about hours from its front page: title, text, images.

import { parse } from "node-html-parser";
import { absolute, getHtml } from "./fetch.js";
import { clean } from "./departments.js";

export const LIBRARY_PAGE = "https://www.lib.uom.gr/index.php/el/";
const ABOUT_HOURS = /ωράρι|λειτουργ/i;

export async function listHoursNotices() {
  return parse(await getHtml(LIBRARY_PAGE))
    .querySelectorAll(".allmode-item")
    .map((item) => item.querySelector("a"))
    .filter((a) => a && ABOUT_HOURS.test(a.text))
    .map((a) => {
      const url = absolute(a.getAttribute("href") ?? "", LIBRARY_PAGE);
      return { id: url.match(/item\/(\d+)/)?.[1] ?? url, title: clean(a.text), url };
    });
}

export async function readNotice(url) {
  const root = parse(await getHtml(url));
  const body = root.querySelector(".itemFullText") ?? root.querySelector(".itemIntroText") ?? root.querySelector(".itemBody");
  if (!body) throw new Error(`library: no text on ${url}`);
  return {
    text: body.structuredText.split("\n").map(clean).filter(Boolean),
    images: body
      .querySelectorAll("img")
      .map((img) => img.getAttribute("src"))
      .filter(Boolean)
      .map((src) => absolute(src, url)),
  };
}
