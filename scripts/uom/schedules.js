// Course & exam schedules.
// Each department keeps one page per schedule with the files on it, newest
// first: PDFs on uom.gr, and for some a Google Sheet. We keep a copy of the
// newest few in public/api/files, since uom.gr doesn't let other sites fetch
// its files and phones won't show a PDF from another site inside the app.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { parse } from "node-html-parser";
import { absolute, getFile, getHtml } from "./fetch.js";
import { clean, contentOf, pickLink } from "./departments.js";

export const FILES_DIR = "files/schedules";
const KEEP = 4;

const KINDS = {
  semester: /ωρολόγιο|πρόγραμμα διδασκαλίας|προγράμματα μαθημάτων/i,
  exam: /^(πρόγραμμα εξετ|προγράμματα εξετ|εξετάσεις$)|^πρόγραμμα εξεταστικής/i,
};
// Floor plans, regulations, forms etc that sit on the same pages
const NOT_A_SCHEDULE = /κάτοψη|φεκ|οδηγ|κανονισμ|αίτηση/i;

// Some pages still list a schedule from years ago at the top
const isOld = (title, year) => {
  const years = (title.match(/20\d\d/g) ?? []).map(Number);
  return years.length > 0 && Math.max(...years) < year - 1;
};

// A Sheet link becomes the link to the same sheet as a PDF
function sheetAsPdf(url) {
  const u = new URL(url);
  const published = u.pathname.match(/\/spreadsheets\/d\/e\/([^/]+)/);
  if (published) return `https://docs.google.com/spreadsheets/d/e/${published[1]}/pub?output=pdf`;
  const id = u.pathname.match(/\/spreadsheets\/d\/([^/]+)/)?.[1];
  if (!id) return null;
  const gid = u.searchParams.get("gid") ?? u.hash.match(/gid=(\d+)/)?.[1] ?? "0";
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=pdf&portrait=false&fitw=true&gid=${gid}`;
}

const fileTitle = (url) =>
  decodeURIComponent(url.split("/").pop())
    .replace(/^\d+-/, "")
    .replace(/\.pdf$/i, "")
    .replace(/_/g, " ");

// `year` is this year, what counts as old goes by it
export function findDocuments(html, pageUrl, year = new Date().getFullYear()) {
  const content = contentOf(parse(html));
  const seen = new Set();
  const docs = [];
  for (const a of content.querySelectorAll("a")) {
    const href = a.getAttribute("href");
    if (!href) continue;
    const url = absolute(href, pageUrl);
    const isPdf = /\/assets\/site\/(public|content)\/.+\.pdf$/i.test(decodeURI(url));
    const isSheet = url.includes("docs.google.com/spreadsheets");
    if (!isPdf && !isSheet) continue;

    const text = clean(a.text);
    if (NOT_A_SCHEDULE.test(text) || NOT_A_SCHEDULE.test(decodeURI(url)) || isOld(text, year)) continue;
    const pdf = isSheet ? sheetAsPdf(url) : url;
    if (!pdf || seen.has(pdf)) continue;
    seen.add(pdf);
    docs.push({ title: text || (isPdf ? fileTitle(url) : "Google Sheets"), source: url, pdf, isSheet });
  }
  return docs;
}

const isPdf = (bytes) => new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";

export async function scrapeSchedules(dep, outDir, writeFile) {
  const result = {};
  for (const [kind, pattern] of Object.entries(KINDS)) {
    const page = pickLink(dep, pattern, NOT_A_SCHEDULE);
    if (!page) {
      console.warn(`schedules: no ${kind} page linked on /${dep.code}`);
      result[kind] = null;
      continue;
    }
    const docs = findDocuments(await getHtml(page), page).slice(0, KEEP);
    const files = [];
    for (const doc of docs) {
      const name = `${dep.code}-${createHash("sha1").update(doc.pdf).digest("hex").slice(0, 10)}.pdf`;
      const path = `${FILES_DIR}/${name}`;
      // uom.gr gives every new upload a new address, a Sheet keeps the same one
      if (doc.isSheet || !existsSync(`${outDir}/${path}`)) {
        const { bytes } = await getFile(doc.pdf);
        if (!isPdf(bytes)) {
          console.warn(`schedules: ${doc.pdf} isn't a PDF, skipping`);
          continue;
        }
        writeFile(path, bytes);
      }
      // Relative to where the JSON is published
      files.push({ title: doc.title, file: path, source: doc.source });
    }
    result[kind] = { page, files };
  }
  return result;
}
