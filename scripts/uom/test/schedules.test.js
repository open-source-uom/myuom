import { test } from "node:test";
import assert from "node:assert/strict";
import { departmentLinks, pickLink } from "../departments.js";
import { findDocuments } from "../schedules.js";
import { fixture } from "./fixtures.js";

const NOT_A_SCHEDULE = /κάτοψη|φεκ|οδηγ|κανονισμ|αίτηση/i;

test("finds the course & exam schedule pages from the department's own menu", () => {
  const dai = { code: "dai", links: departmentLinks(fixture("dai-home.html"), "dai") };
  const ba = { code: "ba", links: departmentLinks(fixture("ba-home.html"), "ba") };
  const semester = /ωρολόγιο|πρόγραμμα διδασκαλίας|προγράμματα μαθημάτων/i;
  const exam = /^(πρόγραμμα εξετ|προγράμματα εξετ|εξετάσεις$)|^πρόγραμμα εξεταστικής/i;
  assert.equal(pickLink(dai, semester), "https://www.uom.gr/dai/programma-didaskalias-13140");
  assert.equal(pickLink(dai, exam, NOT_A_SCHEDULE), "https://www.uom.gr/dai/programma-eksetaseon");
  // ba makes a new page every year, the menu links this year's
  assert.equal(pickLink(ba, semester), "https://www.uom.gr/ba/orologio-programma-didaskalias-akad-etoys-2026-2027");
});

test("turns a Google Sheet into the link that downloads the same tab as a PDF", () => {
  const [doc, ...rest] = findDocuments(fixture("dai-semester.html"), "https://www.uom.gr/dai/programma-didaskalias-13140", 2026);
  assert.deepEqual(rest, []);
  assert.deepEqual(doc, {
    title: "Πρόγραμμα Διδασκαλίας Χειμερινού Εξαμήνου 2026-2027",
    source: "https://docs.google.com/spreadsheets/d/16UzzLhKiCZ2UWSvCCkPmFSX1ZqZy7SHI44BDgGB4Xkg/edit?gid=1481598977#gid=1481598977",
    pdf: "https://docs.google.com/spreadsheets/d/16UzzLhKiCZ2UWSvCCkPmFSX1ZqZy7SHI44BDgGB4Xkg/export?format=pdf&portrait=false&fitw=true&gid=1481598977",
    isSheet: true,
  });
});

test("leaves out the floor plans that sit next to the schedules", () => {
  const html = fixture("esp-semester.html");
  assert.equal((html.match(/Κάτοψη/g) ?? []).length >= 3, true, "the saved page should still have the floor plans this is about");
  const docs = findDocuments(html, "https://www.uom.gr/esp/orologio-programma-didaskalias", 2026);
  assert.deepEqual(docs.map((d) => d.title), [
    "Ωρολόγιο Πρόγραμμα Διδασκαλίας Χειμερινού Εξαμήνου 2026-2027",
    "Ωρολόγιο Πρόγραμμα Διδασκαλίας Εαρινού Εξαμήνου 2025-2026",
    "ΩΡΟΛΟΓΙΟ ΠΡΟΓΡΑΜΜΑ ΔΙΔΑΣΚΑΛΙΑΣ ΕΑΡΙΝΟΥ ΕΞΑΜΗΝΟΥ 2025-2026 (ΠΡΟΣΒΑΣΙΜΗ ΕΚΔΟΣΗ)",
    "Ωρολόγιο Πρόγραμμα Διδασκαλίας Χειμερινού Εξαμήνου 2025-2026",
    "Ωρολόγιο Πρόγραμμα Διδασκαλίας Εαρινού Εξαμήνου 2024-2025",
    "Ωρολόγιο Πρόγραμμα Διδασκαλίας Χειμερινού Εξαμήνου 2024-2025",
  ]);
});

test("lists a page's PDFs newest first, without floor plans & forms", () => {
  const docs = findDocuments(fixture("esp-exams.html"), "https://www.uom.gr/esp/programma-eksetastikhs", 2026);
  assert.equal(docs.length, 11);
  assert.deepEqual(
    docs.slice(0, 3).map((d) => d.title),
    ["Εξεταστική Ιανουαρίου-Φεβρουαρίου 2027", "Πτυχιακή Εξεταστική Ιανουαρίου 2027", "Εξεταστική Σεπτεμβρίου 2026"]
  );
  for (const doc of docs) {
    assert.match(decodeURI(doc.pdf), /^https:\/\/www\.uom\.gr\/assets\/site\/(public|content)\/.+\.pdf$/i, doc.title);
    assert.doesNotMatch(doc.title, NOT_A_SCHEDULE);
    assert.equal(doc.isSheet, false);
  }
  assert.equal(new Set(docs.map((d) => d.pdf)).size, docs.length);
});

test("drops schedules from before last year, going by the year it's given", () => {
  const count = (year) => findDocuments(fixture("esp-exams.html"), "https://www.uom.gr/esp/programma-eksetastikhs", year).length;
  assert.equal(count(2027), 8);
  assert.equal(count(2028), 3);
  assert.equal(count(2029), 0);
});
