// Weekly restaurant menu.
// Student Care posts it as a PDF table every week, one page for lunch and one
// for dinner. We read the text positions with pdf.js and put every piece of
// text under the day column & row it sits in.

import { parse } from "node-html-parser";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { BASE, absolute, getFile, getHtml } from "./fetch.js";

export const MENU_PAGE = `${BASE}/student-care/ebdomadiaio-menoy-estiatorioy`;

const plain = (s) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase().trim();

// getDay() numbering, Sunday is 0
const DAYS = {
  ΔΕΥΤΕΡΑ: 1,
  ΤΡΙΤΗ: 2,
  ΤΕΤΑΡΤΗ: 3,
  ΠΕΜΠΤΗ: 4,
  ΠΑΡΑΣΚΕΥΗ: 5,
  ΣΑΒΒΑΤΟ: 6,
  ΚΥΡΙΑΚΗ: 0,
};

const isDash = (s) => /^[-–—]$/.test(s.trim());

// Items that share a baseline make one line, a gap wider than a hair means a space
function toLines(items) {
  const lines = [];
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const line = lines.find((l) => Math.abs(l.y - it.y) < 3);
    if (line) line.items.push(it);
    else lines.push({ y: it.y, items: [it] });
  }
  return lines.map((l) => {
    const parts = l.items.sort((a, b) => a.x - b.x);
    let text = "";
    let end = null;
    for (const p of parts) {
      if (end !== null && p.x - end > 1.5) text += " ";
      text += p.str;
      end = p.x + p.w;
    }
    return { y: l.y, x: parts[0].x, startsWithDash: isDash(parts[0].str) || /^[-–—]/.test(parts[0].str), text: text.replace(/\s+/g, " ").trim() };
  });
}

const tidy = (s) =>
  s
    .replace(/^[-–—]\s*/, "")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s*&\s*/g, " & ")
    .replace(/\s+/g, " ")
    .trim();

// Dish lines start with a dash, anything else carries on the dish above
function toDishes(lines) {
  const dishes = [];
  for (const line of lines) {
    const prev = dishes.at(-1);
    if (line.startsWithDash || prev === undefined) dishes.push(line.text);
    else if (/[-–]$/.test(prev)) dishes[dishes.length - 1] = /[a-zα-ω]/.test(line.text[0]) ? prev.slice(0, -1) + line.text : prev + line.text;
    else dishes[dishes.length - 1] = `${prev} ${line.text}`;
  }
  return dishes.map(tidy).filter(Boolean);
}

// A cell like "Επιλογή από / σαλάτες εποχής" is one thing written over two lines
const toSingle = (lines) => {
  const text = tidy(lines.map((l) => l.text).join(" "));
  return text ? [text] : [];
};

function parseDate(s) {
  const [, d, m, y] = s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  return new Date(Date.UTC(+y, +m - 1, +d));
}
const iso = (date) => date.toISOString().slice(0, 10);

function parseHours(text) {
  const t = plain(text).replace(/\s+/g, " ");
  const span = (word) => {
    const m = t.match(new RegExp(`${word}\\W*(\\d{1,2})[:.](\\d{2})\\s*[-–]\\s*(\\d{1,2})[:.](\\d{2})`));
    if (!m) return null;
    const pad = (h, mm) => `${h.padStart(2, "0")}:${mm}`;
    return { start: pad(m[1], m[2]), end: pad(m[3], m[4]) };
  };
  const hours = { breakfast: span("ΠΡΩΙ"), lunch: span("ΜΕΣΗΜΕΡΙ"), dinner: span("ΒΡΑΔΥ") };
  return Object.values(hours).every(Boolean) ? hours : null;
}

function parsePage(items) {
  const byWord = (word) => items.find((it) => plain(it.str) === word);
  const headers = items
    .filter((it) => plain(it.str) in DAYS)
    .map((it) => ({ day: DAYS[plain(it.str)], center: it.x + it.w / 2, y: it.y }))
    .sort((a, b) => a.center - b.center);
  if (headers.length < 5) return null;

  const meal = byWord("ΔΕΙΠΝΟ") ? "dinner" : byWord("ΓΕΥΜΑ") ? "lunch" : null;
  if (!meal) return null;

  const step = (headers.at(-1).center - headers[0].center) / (headers.length - 1);
  const left = headers[0].center - step / 2;
  const headerY = headers[0].y;
  const footerY = Math.max(...items.filter((it) => plain(it.str).startsWith("ΩΡΕΣ")).map((it) => it.y), 0);

  const breakfastLabel = byWord("ΠΡΩΙΝΟ");
  const salad = byWord("ΣΑΛΑΤΑ");
  const dessert = byWord("ΕΠΙΔΟΡΠΙΟ");
  const rowHeight = salad && dessert ? salad.y - dessert.y : 40;
  const mainBottom = salad ? salad.y + rowHeight / 2 : -Infinity;
  const saladBottom = salad && dessert ? (salad.y + dessert.y) / 2 : -Infinity;

  const column = (it) => {
    const center = it.x + it.w / 2;
    if (center < left) return null;
    let best = headers[0];
    for (const h of headers) if (Math.abs(h.center - center) < Math.abs(best.center - center)) best = h;
    return best.day;
  };

  let breakfast = [];
  const cells = new Map(headers.map((h) => [h.day, { main: [], salad: [], dessert: [] }]));
  for (const it of items) {
    if (it.y >= headerY - 3 || it.y <= footerY + 3) continue;
    if (breakfastLabel && Math.abs(it.y - breakfastLabel.y) < 6) {
      if (it !== breakfastLabel) breakfast.push(it);
      continue;
    }
    const day = column(it);
    if (day === null) continue;
    const row = it.y > mainBottom ? "main" : it.y > saladBottom ? "salad" : "dessert";
    cells.get(day)[row].push(it);
  }

  const days = {};
  for (const [day, cell] of cells) {
    days[day] = {
      main: toDishes(toLines(cell.main)),
      salad: toSingle(toLines(cell.salad)),
      dessert: toSingle(toLines(cell.dessert)),
    };
  }
  return { meal, days, breakfast: breakfast.length ? toSingle(toLines(breakfast)) : [] };
}

export async function parseMenuPdf(bytes) {
  const doc = await getDocument({ data: bytes, verbosity: 0 }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const { items } = await page.getTextContent();
    pages.push(
      items
        .filter((it) => it.str.trim())
        .map((it) => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width }))
    );
  }
  const allText = pages.map((items) => toLines(items).map((l) => l.text).join("\n")).join("\n");

  const range = allText.match(/\d{1,2}\.\d{1,2}\.\d{4}\s*[-–]\s*\d{1,2}\.\d{1,2}\.\d{4}/);
  if (!range) throw new Error("menu: no week range in the PDF");
  const [from, to] = range[0].split(/\s*[-–]\s*/).map(parseDate);

  const hours = parseHours(allText);
  if (!hours) throw new Error("menu: opening hours not found in the PDF");

  const parsed = pages.map(parsePage).filter(Boolean);
  const lunch = parsed.find((p) => p.meal === "lunch");
  const dinner = parsed.find((p) => p.meal === "dinner");
  if (!lunch || !dinner) throw new Error("menu: expected a lunch and a dinner table");

  const days = [];
  for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    const weekday = d.getUTCDay();
    const empty = { main: [], salad: [], dessert: [] };
    days.push({
      date: iso(d),
      weekday,
      breakfast: lunch.breakfast,
      lunch: lunch.days[weekday] ?? empty,
      dinner: dinner.days[weekday] ?? empty,
    });
  }
  if (days.filter((d) => d.lunch.main.length && d.dinner.main.length).length < 5)
    throw new Error("menu: most days came out empty, the PDF layout probably changed");

  return { week: { from: iso(from), to: iso(to) }, hours, days };
}

// The PDF linked on the weekly menu page, null when there's none
export function menuPdfLink(html) {
  const root = parse(html);
  const link = (root.querySelector("main") ?? root)
    .querySelectorAll("a")
    .map((a) => a.getAttribute("href") ?? "")
    .find((href) => /\/assets\/site\/public\/.+\.pdf$/i.test(href));
  return link ? absolute(link, MENU_PAGE) : null;
}

// null when the page still has the PDF we read last time
export async function scrapeMenu(knownPdf) {
  const pdf = menuPdfLink(await getHtml(MENU_PAGE));
  if (!pdf) throw new Error("menu: no PDF on the weekly menu page");
  if (pdf === knownPdf) return null;
  const { bytes } = await getFile(pdf);
  return { source: { page: MENU_PAGE, pdf }, ...(await parseMenuPdf(bytes)) };
}
