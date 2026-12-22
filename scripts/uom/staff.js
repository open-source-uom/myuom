// Academic staff of every department, from its "Ακαδημαϊκό Προσωπικό" page.
// The page is a set of tables, one per rank, with photo, name, phone & email.
// Names & ranks in English come from the same page on the English site.
// Offices aren't on these pages (only on each person's profile, which would
// be ~200 more requests), so they stay in src/assets/data/professors/offices.js

import { parse } from "node-html-parser";
import { absolute, getHtml } from "./fetch.js";
import { clean, contentOf, pickLink } from "./departments.js";

// Former, emeritus & honorary members are listed too, the app only wants who teaches now
const NOT_ACTIVE = /ομότιμ|επίτιμ|διατελέσ|αφυπηρετ|emerit|honorary|former|retired/i;
const ROLES = /κοσμήτορ|πρόεδρ|dean|president|chair/i;

// For when the English page doesn't have the same tables as the Greek one
const KNOWN_EN = {
  Καθηγητές: "Professors",
  "Αναπληρωτές Καθηγητές": "Associate Professors",
  "Επίκουροι Καθηγητές": "Assistant Professors",
  Λέκτορες: "Lecturers",
  Κοσμήτορας: "Dean of the School",
  "Αναπληρωτής Κοσμήτορας": "Deputy Dean of the School",
  "Πρόεδρος Τμήματος": "Head of the Department",
  "Αντιπρόεδρος Τμήματος": "Deputy Head of the Department",
};

// Surname first. Double names come with spaces around the dash
// ("Χρήστου - Βαρσακέλης Δημήτριος"), so they're joined before splitting
const splitName = (full) => {
  const [last, ...first] = clean(full).replace(/\s*[-–]\s*/g, "-").split(" ");
  return { first: first.join(" "), last };
};

// Thumbnails end in -1, the same file in -2 is the bigger one
const biggerPhoto = (src) =>
  src && !src.includes("personphoto") ? src.replace(/-1(\.\w+)$/, "-2$1") : null;

// One table per rank, the header is the rank. Returns every table header
// (also the ones we skip) so the Greek & English pages can be lined up
export function parseStaffPage(html) {
  const groups = [];
  const people = [];
  for (const table of contentOf(parse(html)).querySelectorAll("table")) {
    const group = clean(table.querySelector("th")?.text ?? "");
    groups.push(group);
    if (!group || NOT_ACTIVE.test(group)) continue;

    for (const row of table.querySelectorAll("tr")) {
      const cells = row.querySelectorAll("td");
      const link = row.querySelector("a.text-primary");
      if (!link) continue;
      const email = cells[3] ? clean(cells[3].text).split(" ").filter(Boolean) : [];
      people.push({
        slug: new URL(absolute(link.getAttribute("href") ?? "")).pathname.replace(/^\/(en\/)?/, ""),
        table: groups.length - 1,
        isRole: ROLES.test(group),
        name: splitName(link.text),
        phone: cells[2] ? clean(cells[2].text) || null : null,
        email: email.length === 2 ? `${email[0]}@${email[1]}` : null,
        photo: biggerPhoto(row.querySelector("img")?.getAttribute("src")),
      });
    }
  }
  return { groups, people };
}

// The link behind the flag on the Greek page
export const englishPageOf = (html) =>
  parse(html)
    .querySelectorAll("a")
    .find((a) => a.querySelector('img[alt="English"]'))
    ?.getAttribute("href");

// One entry per person from the Greek page, with the English names & ranks
// from the English one (`en` can be empty, then they stay in Greek)
export function mergeStaff(el, en) {
  // Both pages have the same tables in the same order
  const sameTables = en.groups.length === el.groups.length;
  const label = (table) => ({
    el: el.groups[table],
    en: sameTables && en.groups[table] ? en.groups[table] : KNOWN_EN[el.groups[table]] ?? el.groups[table],
  });
  const enName = new Map(en.people.map((p) => [p.slug, p.name]));

  // People show up twice when they also hold a role (dean, deputy dean),
  // keep one entry with their rank and put the role next to it
  const bySlug = new Map();
  for (const p of el.people) {
    const current = bySlug.get(p.slug) ?? {
      slug: p.slug,
      name: { el: p.name, en: enName.get(p.slug) ?? p.name },
      rank: null,
      roles: [],
      phone: null,
      email: null,
      photo: null,
    };
    if (p.isRole) current.roles.push(label(p.table));
    else current.rank = label(p.table);
    current.phone ??= p.phone;
    current.email ??= p.email;
    current.photo ??= p.photo;
    bySlug.set(p.slug, current);
  }
  return [...bySlug.values()];
}

export async function scrapeStaff(dep) {
  const page = pickLink(dep, /^(ακαδημαϊκό προσωπικό|μέλη δεπ)$/i);
  if (!page) throw new Error(`staff: no staff page linked on /${dep.code}`);

  const html = await getHtml(page);
  const el = parseStaffPage(html);
  if (!el.people.length) throw new Error(`staff: no one listed on ${page}`);

  let en = { groups: [], people: [] };
  const enPage = englishPageOf(html);
  if (enPage) {
    try {
      en = parseStaffPage(await getHtml(enPage));
    } catch (err) {
      if (err.name === "BlockedError") throw err;
      console.warn(`staff: no English page for ${dep.code}, keeping Greek only (${err.message})`);
    }
  }
  return { source: page, members: mergeStaff(el, en) };
}
