// News, graduation & the secretariat, the readers that keep a page's text
import { test } from "node:test";
import assert from "node:assert/strict";
import { departmentLinks, pickLink } from "../departments.js";
import { parseGraduationPage } from "../graduation.js";
import { parseNewsList, postFromHtml } from "../news.js";
import { parseSecretariat } from "../secretariat.js";
import { fixture } from "./fixtures.js";

const posts = parseNewsList(fixture("dai-home.html"), "https://www.uom.gr/dai");

test("reads the 10 newest posts from the department's home page", () => {
  assert.equal(posts.length, 10);
  assert.deepEqual(posts[0], {
    id: "21254",
    title:
      "ΠΡΟΣΚΛΗΣΗ ΕΚΔΗΛΩΣΗΣ ΕΝΔΙΑΦΕΡΟΝΤΟΣ ΓΙΑ ΤΗΝ ΠΡΟΣΛΗΨΗ ΕΝΤΕΤΑΛΜΕΝΩΝ ΔΙΔΑΣΚΟΝΤΩΝ ΒΑΣΕΙ ΤΟΥ ν. 4957/2022 (άρθρο 173) ΣΤΟ ΤΜΗΜΑ ΕΦΑΡΜΟΣΜΕΝΗΣ ΠΛΗΡΟΦΟΡΙΚΗΣ ΤΗΣ ΣΧΟΛΗΣ ΕΠΙΣΤΗΜΩΝ ΠΛΗΡΟΦΟΡΙΑΣ ΤΟΥ ΠΑΝΕΠΙΣΤΗΜΙΟΥ ΜΑΚΕΔΟΝΙΑΣ, ΕΑΡΙΝΟ ΕΞΑΜΗΝΟ 2026-27",
    url: "https://www.uom.gr/21254-prosklhsh-ekdhloshs-endiaferontos-gia-thn-proslhpsh-entetalmenon-didaskonton-basei-toy-n-4957-2022-arthro-173-sto-tmhma-efarmosmenhs-plhroforikh",
    date: "2026-12-18T12:46:59",
  });
  assert.equal(new Set(posts.map((p) => p.id)).size, 10);
  for (const post of posts) assert.match(post.date, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/, post.id);
});

test("reads a post's text & the files it links, each once", () => {
  const post = postFromHtml(fixture("dai-post.html"), posts[0].url);
  assert.equal(post.title, posts[0].title);
  assert.deepEqual(post.text, ["Αίτηση"]);
  assert.ok(post.files.length > 0);
  for (const file of post.files) assert.match(file.url, /^https:\/\/www\.uom\.gr\/assets\//);
  const urls = [...post.files, ...post.links].map((f) => f.url);
  assert.equal(new Set(urls).size, urls.length);
});

test("lists a page's files once even when it links them more than once", () => {
  // Six links on esp's exam page point at the same PDF
  const repeated = "../../../assets/site/public/nodes/4865/25688-programma_eksetastikis_sept2025.pdf";
  const html = fixture("esp-exams.html");
  assert.equal(html.split(`href="${repeated}"`).length - 1, 6, "the saved page should still have the repeated link this is about");
  const page = postFromHtml(html, "https://www.uom.gr/esp/programma-eksetastikhs");
  const urls = page.files.map((f) => f.url);
  assert.equal(urls.filter((url) => url === "https://www.uom.gr/assets/site/public/nodes/4865/25688-programma_eksetastikis_sept2025.pdf").length, 1);
  assert.equal(new Set(urls).size, urls.length);
});

test("takes graduation posts from a list of posts, or the page itself", () => {
  const list = parseGraduationPage(fixture("dai-home.html"), "https://www.uom.gr/dai");
  assert.equal(list.posts.length, 5);
  assert.equal(list.page, null);

  const page = parseGraduationPage(fixture("dai-secretariat.html"), "https://www.uom.gr/dai/grammateia");
  assert.deepEqual(page.posts, []);
  assert.equal(page.page.title, "Γραμματεία");
  assert.ok(page.page.text.length > 10);
});

test("finds the secretariat page from the department's own menu", () => {
  const dai = { code: "dai", links: departmentLinks(fixture("dai-home.html"), "dai") };
  assert.equal(pickLink(dai, /^γραμματεία( τμήματος)?$/i), "https://www.uom.gr/dai/grammateia");
});

test("keeps the secretariat page as its lines, emails whole & table cells apart", () => {
  const lines = parseSecretariat(fixture("dai-secretariat.html"));
  assert.equal(lines[0], "Πανεπιστήμιο Μακεδονίας");
  assert.ok(lines.includes("Με email στο daisecr@uom.edu.gr (για όλα τα θέματα)"));
  assert.ok(lines.includes("Θέματα Erasmus+ - 2310.891864"));
  // A header row, which used to come out as "ΥπηρεσίαΤηλέφωνοFaxEmail"
  assert.ok(lines.includes("Υπηρεσία · Τηλέφωνο · Fax · Email"));
  assert.ok(lines.includes("zoeg@uom.edu.gr"));
  // The page title is already the card's
  assert.ok(!lines.includes("Γραμματεία"));
  // uom.gr writes "daisecr <icon> uom.edu.gr", nothing should be left like that
  for (const line of lines) assert.doesNotMatch(line, /\b[\w.-]+ uom\.(edu\.)?gr\b/, line);
});
