// Academic staff of every department, from its "Ακαδημαϊκό Προσωπικό" page.
// The page is a set of tables, one per rank, with photo, name, phone & email.
// Names & ranks in English come from the same page on the English site.
// Laboratory & special teaching staff (Ε.ΔΙ.Π. & Ε.Ε.Π.) are on a second page.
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
  "Ε.ΔΙ.Π. (Εργαστηριακό Διδακτικό Προσωπικό)": "Laboratory Teaching Staff",
  "Ε.Ε.Π. (Ειδικό Εκπαιδευτικό Προσωπικό)": "Special Teaching Staff",
};

// The second page goes by a different name in every department ("Μέλη ΕΕΠ,
// ΕΔΙΠ, ΕΤΕΠ", "Ειδικό Διδακτικό/Τεχνικό Προσωπικό"). Next to it there are
// pages with their office hours & how to contact them, not the ones we want
export const LAB_STAFF_PAGE = /ε\.?δι\.?π|ε\.?ε\.?π|(εργαστηριακό|ειδικό) (διδακτικό|εκπαιδευτικό)|λοιπό προσωπικό/i;
export const NOT_LAB_STAFF_PAGE = /ώρες|επικοινωνία|εκλογ|προκήρυξ|πρόσκλησ/i;
// It also lists technical staff, visitors & fellows, the app only wants these two
const LAB_STAFF = /ε\.?δι\.?π|ε\.?ε\.?π|εργαστηριακό διδακτικό|ειδικό εκπαιδευτικό/i;

// Surname first. Double names come with spaces around the dash
// ("Χρήστου - Βαρσακέλης Δημήτριος"), so they're joined before splitting
const splitName = (full) => {
  const [last, ...first] = clean(full).replace(/\s*[-–]\s*/g, "-").split(" ");
  return { first: first.join(" "), last };
};

// Thumbnails end in -1, the same file in -2 is the bigger one
const biggerPhoto = (src) =>
  src && !src.includes("personphoto") ? src.replace(/-1(\.\w+)$/, "-2$1") : null;

// One table per rank, the header is the rank. On the lab staff page the header
// is empty and the rank is the bold line above the table
function rankOf(table) {
  const header = clean(table.querySelector("th")?.text ?? "");
  if (header) return header;
  for (let node = table; node; node = node.parentNode) {
    const title = node.previousElementSibling?.querySelector("strong");
    if (title) return clean(title.text);
  }
  return "";
}

// Returns every table's rank (also the ones we skip) so the Greek & English
// pages can be lined up
export function parseStaffPage(html, only = /./) {
  const groups = [];
  const people = [];
  for (const table of contentOf(parse(html)).querySelectorAll("table")) {
    const group = rankOf(table);
    groups.push(group);
    if (!group || NOT_ACTIVE.test(group) || !only.test(group)) continue;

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

async function readStaffPage(dep, page, only) {
  const html = await getHtml(page);
  const el = parseStaffPage(html, only);
  if (!el.people.length) throw new Error(`staff: no one listed on ${page}`);

  let en = { groups: [], people: [] };
  const enPage = englishPageOf(html);
  if (enPage) {
    try {
      en = parseStaffPage(await getHtml(enPage));
    } catch (err) {
      // Blocked or out of requests: leave the department for the next run,
      // or it'd be marked done with its names only in Greek
      if (err.name === "BlockedError" || err.name === "OutOfRequestsError") throw err;
      console.warn(`staff: no English page for ${dep.code}, keeping Greek only (${err.message})`);
    }
  }
  return mergeStaff(el, en);
}

export async function scrapeStaff(dep) {
  const page = pickLink(dep, /^(ακαδημαϊκό προσωπικό|μέλη δεπ)$/i);
  if (!page) throw new Error(`staff: no staff page linked on /${dep.code}`);
  const members = await readStaffPage(dep, page);

  const labPage = pickLink(dep, LAB_STAFF_PAGE, NOT_LAB_STAFF_PAGE);
  if (labPage) {
    try {
      const known = new Set(members.map((m) => m.slug));
      members.push(...(await readStaffPage(dep, labPage, LAB_STAFF)).filter((m) => !known.has(m.slug)));
    } catch (err) {
      if (err.name === "BlockedError" || err.name === "OutOfRequestsError") throw err;
      // Not every department has any, the professors are still good
      console.warn(`staff: no lab staff for ${dep.code} (${err.message})`);
    }
  }
  return { source: page, members };
}
