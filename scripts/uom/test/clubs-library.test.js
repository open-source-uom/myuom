import { test } from "node:test";
import assert from "node:assert/strict";
import { isUomPage, parseClubList, parseClubPage } from "../clubs.js";
import { parseHoursNotices, parseNotice } from "../library.js";
import { toEnglish } from "../translate.js";
import FIXES from "../menu-en-fixes.js";
import { fixture } from "./fixtures.js";

const clubs = parseClubList(fixture("clubs.html"));

test("lists the clubs under Δικτυώσου, without the alumni form", () => {
  assert.equal(clubs.length, 18);
  assert.deepEqual(clubs.slice(0, 4).map((c) => c.name), ["AIESEC", "Finance Club UoM", "Google Developer Group on Campus", "Heron UoM Robotics"]);
  assert.ok(clubs.every((c) => !/alumni|αποφοίτων/i.test(c.name + c.url)));
  assert.deepEqual(
    clubs.filter((c) => !isUomPage(c.url)).map((c) => c.url),
    [
      "https://www.tedxuniversityofmacedonia.com/el/",
      "https://opensource.uom.gr/",
      "http://uom.esngreece.gr/",
      "https://sites.google.com/uom.edu.gr/uomphotography/",
    ]
  );
});

test("reads a club's logo, what it does & where to find it", () => {
  const heron = parseClubPage(fixture("club-heron.html"), "https://www.uom.gr/heron-uom-robotics");
  assert.equal(heron.logo, "https://www.uom.gr/assets/site/content/heron_.png");
  assert.match(heron.description[0], /^Η Φοιτητική Ομάδα «Heron UoM Robotics» συστάθηκε/);
  // Links & emails are buttons, not text
  for (const line of heron.description) assert.doesNotMatch(line, /https?:\/\/|\S+@\S+\.\w+/);
});

test("doesn't take a club's Instagram icon for its logo", () => {
  const html = fixture("club-debate.html");
  assert.match(html, /insta\.jpg/, "the saved page should still have the icon this is about");
  const debate = parseClubPage(html, "https://www.uom.gr/uom-debate-club");
  assert.equal(debate.logo, null);
  assert.deepEqual(debate.emails, ["debateclub.uom@gmail.com", "bso24158@uom.edu.gr", "ies24146@uom.edu.gr"]);
  assert.deepEqual(debate.links, ["https://www.instagram.com/debateclub.uom/?utm_source=ig_web_button_share_sheet"]);
});

test("keeps the library's notices about its hours & their posters", () => {
  const notices = parseHoursNotices(fixture("library-home.html"));
  assert.deepEqual(
    notices.map((n) => [n.id, n.title]),
    [
      ["1240", "Εορταστικό Ωράριο Λειτουργίας Βιβλιοθήκης"],
      ["1236", "Λειτουργία Βιβλιοθήκης 17 Νοεμβρίου 2026"],
      ["1233", "Τροποποίηση ωραρίου λειτουργίας της Βιβλιοθήκης λόγω διεξαγωγής του 32ου Πανελλήνιου Συνεδρίου Ακαδημαϊκών Βιβλιοθηκών"],
    ]
  );
  assert.deepEqual(parseNotice(fixture("library-notice.html"), notices[0].url), {
    text: [],
    images: ["https://www.lib.uom.gr/images/Xmas_Library_Hours_26.jpg"],
  });
});

test("takes the hand fixes over last run's English & doesn't ask again for what it has", async () => {
  const fixed = Object.keys(FIXES)[1];
  const english = await toEnglish([fixed, "Κάτι που μεταφράστηκε"], {
    [fixed]: "a worse translation from last run",
    "Κάτι που μεταφράστηκε": "Something translated last run",
  });
  assert.deepEqual(english, { [fixed]: FIXES[fixed], "Κάτι που μεταφράστηκε": "Something translated last run" });
});
