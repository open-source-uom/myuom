// Graduation (ορκωμοσίες) per department. Three departments post about it as
// news under the ορκωμοσίες tag, the rest keep one page about it, so we read
// whichever the department has: its newest graduation posts, or that page.

import { getHtml } from "./fetch.js";
import { parseNewsList, postFromHtml } from "./news.js";

// These pages don't move between semesters, so they're kept here
// (they used to be in src/assets/data/Graduation.js)
export const GRADUATION_PAGES = {
  bso: "https://www.uom.gr/bso/ta-nea-mas?tagid=7435",
  ies: "https://www.uom.gr/ies/orkomosies-apofoitoi",
  esp: "https://www.uom.gr/esp/orkomosies",
  dai: "https://www.uom.gr/dai/apofoithsh",
  fin: "https://www.uom.gr/fin/enhmerosh?tagid=7435",
  ba: "https://www.uom.gr/ba/enhmerosh?tagid=7435",
  eco: "https://www.uom.gr/eco/dieksagogh-neas-orkomosias",
  msa: "https://www.uom.gr/msa/orkomosia-tmhmatos",
};
const KEEP_POSTS = 5;

// A list of posts when the page is one, otherwise the page itself
export function parseGraduationPage(html, source) {
  const posts = parseNewsList(html, source);
  if (posts.length) return { source, posts: posts.slice(0, KEEP_POSTS), page: null };
  return { source, posts: [], page: postFromHtml(html, source) };
}

export async function readGraduationPage(code) {
  const source = GRADUATION_PAGES[code];
  if (!source) throw new Error(`graduation: no page for ${code}`);
  return parseGraduationPage(await getHtml(source), source);
}
