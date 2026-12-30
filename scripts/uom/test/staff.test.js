import { test } from "node:test";
import assert from "node:assert/strict";
import { departmentLinks, pickLink } from "../departments.js";
import { LAB_STAFF_PAGE, NOT_LAB_STAFF_PAGE, englishPageOf, mergeStaff, parseStaffPage } from "../staff.js";
import { fixture } from "./fixtures.js";

const STAFF_PAGE = /^(ακαδημαϊκό προσωπικό|μέλη δεπ)$/i;
const el = parseStaffPage(fixture("dai-staff.html"));
const en = parseStaffPage(fixture("dai-staff-en.html"));
const members = mergeStaff(el, en);
const bySlug = (slug) => members.find((m) => m.slug === slug);

test("finds the staff page from the department's own menu, whatever the department calls it", () => {
  const dai = { code: "dai", links: departmentLinks(fixture("dai-home.html"), "dai") };
  const ba = { code: "ba", links: departmentLinks(fixture("ba-home.html"), "ba") };
  assert.equal(pickLink(dai, STAFF_PAGE), "https://www.uom.gr/dai/akadhmaiko-prosopiko");
  assert.equal(pickLink(ba, STAFF_PAGE), "https://www.uom.gr/ba/melh-dep");
});

test("finds the English page from the flag", () => {
  assert.equal(englishPageOf(fixture("dai-staff.html")), "https://www.uom.gr/en/dai/academic-staff");
});

test("reads the same tables in the same order in both languages", () => {
  assert.deepEqual(el.groups, [
    "Κοσμήτορας",
    "Αναπληρωτής Κοσμήτορας",
    "Καθηγητές",
    "Αναπληρωτές Καθηγητές",
    "Επίκουροι Καθηγητές",
    "Ομότιμοι Καθηγητές",
    "Επίτιμοι Διδάκτορες",
    "Διατελέσαντες Καθηγητές",
    "Αφυπηρετήσαντες Καθηγητές",
  ]);
  assert.equal(en.groups.length, el.groups.length);
  assert.equal(en.groups[2], "Professors");
});

test("keeps only who teaches now, once each", () => {
  assert.equal(members.length, 33);
  assert.equal(new Set(members.map((m) => m.slug)).size, members.length);
  assert.deepEqual(
    [...new Set(members.map((m) => m.rank?.el))],
    ["Καθηγητές", "Αναπληρωτές Καθηγητές", "Επίκουροι Καθηγητές"]
  );
});

test("gives deans their rank with the role next to it", () => {
  assert.deepEqual(bySlug("geor"), {
    slug: "geor",
    name: { el: { first: "Χρήστος", last: "Γεωργιάδης" }, en: { first: "Christos", last: "Georgiadis" } },
    rank: { el: "Καθηγητές", en: "Professors" },
    roles: [{ el: "Κοσμήτορας", en: "Dean of the School" }],
    phone: "2310 891.869",
    email: "geor@uom.edu.gr",
    // The -2 file is the bigger photo
    photo: "https://www.uom.gr/assets/site/public/nodes/1531/3460-geor-2.png",
  });
  assert.deepEqual(bySlug("gkoloniari").roles, [{ el: "Αναπληρωτής Κοσμήτορας", en: "Deputy Dean of the School" }]);
  assert.equal(bySlug("gkoloniari").rank.en, "Associate Professors");
});

test("keeps a double surname written with a spaced dash together", () => {
  assert.deepEqual(bySlug("dcv").name, {
    el: { first: "Δημήτριος", last: "Χρήστου-Βαρσακέλης" },
    en: { first: "Dimitrios", last: "Hristu-Varsakelis" },
  });
});

test("puts emails back together & gives everyone one", () => {
  for (const m of members) assert.match(m.email, /^[\w.-]+@uom\.(edu\.)?gr$/, m.slug);
});

test("falls back to Greek names & the usual English ranks without the English page", () => {
  const greekOnly = mergeStaff(el, { groups: [], people: [] });
  const geor = greekOnly.find((m) => m.slug === "geor");
  assert.deepEqual(geor.name.en, { first: "Χρήστος", last: "Γεωργιάδης" });
  assert.deepEqual(geor.rank, { el: "Καθηγητές", en: "Professors" });
  assert.deepEqual(geor.roles, [{ el: "Κοσμήτορας", en: "Dean of the School" }]);
});

test("finds the lab staff page, not the ones with office hours or contacts", () => {
  const page = (code) =>
    pickLink({ code, links: departmentLinks(fixture(`${code}-home.html`), code) }, LAB_STAFF_PAGE, NOT_LAB_STAFF_PAGE);
  assert.equal(page("dai"), "https://www.uom.gr/dai/eidiko-didaktiko-texniko-prosopiko");
  assert.equal(page("ba"), "https://www.uom.gr/ba/melh-eep-edip-etep");
});

test("reads lab & special teaching staff with the rank written above each table", () => {
  const lab = (code) =>
    mergeStaff(parseStaffPage(fixture(`${code}-lab-staff.html`), /ε\.?δι\.?π|ε\.?ε\.?π/i), { groups: [], people: [] });
  const ranks = (list) => list.map((m) => `${m.rank.en}: ${m.name.el.last}`);
  assert.deepEqual(ranks(lab("dai")), [
    "Laboratory Teaching Staff: Ιορδανίδης",
    "Laboratory Teaching Staff: Καρακασίδης",
    "Laboratory Teaching Staff: Κοκκινίδης",
    "Laboratory Teaching Staff: Μάστορας",
    "Laboratory Teaching Staff: Τρακατέλης",
    "Laboratory Teaching Staff: Χαλκίδης",
  ]);
  assert.deepEqual(ranks(lab("ba")), [
    "Special Teaching Staff: Καραγκούνη",
    "Laboratory Teaching Staff: Θεοδωράκιογλου",
    "Laboratory Teaching Staff: Μάνθος",
  ]);
  const { name, rank, phone, email } = lab("dai")[0];
  assert.deepEqual(
    { name: name.el, rank: rank.el, phone, email },
    {
      name: { first: "Χαράλαμπος", last: "Ιορδανίδης" },
      rank: "Ε.ΔΙ.Π. (Εργαστηριακό Διδακτικό Προσωπικό)",
      phone: "2310 891.226",
      email: "iordanidisc@uom.edu.gr",
    }
  );
});
