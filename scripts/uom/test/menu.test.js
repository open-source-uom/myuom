import { test } from "node:test";
import assert from "node:assert/strict";
import { menuPdfLink, parseMenuPdf } from "../menu.js";
import { fixture, fixtureBytes } from "./fixtures.js";

const menu = await parseMenuPdf(fixtureBytes("menu.pdf"));

test("finds the week's PDF on the weekly menu page", () => {
  assert.equal(
    menuPdfLink(fixture("menu-page.html")),
    "https://www.uom.gr/assets/site/public/nodes/21212/32388-14_12_2026_%CE%95%CE%A9%CE%A3_20_12_2026.pdf"
  );
});

test("reads the week & the opening hours", () => {
  assert.deepEqual(menu.week, { from: "2026-12-14", to: "2026-12-20" });
  assert.deepEqual(menu.hours, {
    breakfast: { start: "08:00", end: "09:30" },
    lunch: { start: "12:30", end: "15:30" },
    dinner: { start: "17:00", end: "20:00" },
  });
});

test("has every day of the week with its date & weekday, Monday to Sunday", () => {
  assert.deepEqual(
    menu.days.map((day) => [day.date, day.weekday]),
    [
      ["2026-12-14", 1],
      ["2026-12-15", 2],
      ["2026-12-16", 3],
      ["2026-12-17", 4],
      ["2026-12-18", 5],
      ["2026-12-19", 6],
      ["2026-12-20", 0],
    ]
  );
});

test("puts each dish under its day & row", () => {
  const monday = menu.days[0];
  assert.deepEqual(monday.lunch, {
    main: [
      "Χοιρινή τηγανιά με φρέσκα μυρωδικά",
      "Χοιρινό κοκκινιστό",
      "Κοτόπουλο τηγανιά",
      "Μπιφτεκάκια μόσχου με σάλτσα ντομάτας και βασιλικό",
      "Κεφτεδάκια κοτόπουλο με δύοσμο",
      "Σπανακόρυζο",
      "Ρύζι/Πατάτες φούρνου",
    ],
    // Written over two lines in the PDF
    salad: ["Επιλογή από σαλάτες εποχής"],
    dessert: ["επιλογή από φρούτα εποχής"],
  });

  const thursday = menu.days[3];
  assert.equal(thursday.lunch.main[0], "Παστίτσιο");
  assert.deepEqual(thursday.dinner, {
    main: ["Αρακάς", "Σπανακόρυζο", "Πατάτες γιαχνί"],
    salad: ["Τυρί φέτα"],
    dessert: ["επιλογή από φρούτα εποχής"],
  });
});

test("gives every day lunch, dinner & the same breakfast", () => {
  for (const day of menu.days) {
    assert.ok(day.lunch.main.length > 0, `no lunch on ${day.date}`);
    assert.ok(day.dinner.main.length > 0, `no dinner on ${day.date}`);
    assert.deepEqual(day.breakfast, [
      "Ψωμί και φρυγανιές, βούτυρο, μέλι και μαρμελάδα, τυρί φέτα ή κασέρι ή αλλαντικά, γάλα ή χυμός φρούτου",
    ]);
  }
});

test("leaves no dashes or stray spaces on the dishes", () => {
  const dishes = menu.days.flatMap((day) => [...day.lunch.main, ...day.dinner.main]);
  for (const dish of dishes) {
    assert.doesNotMatch(dish, /^[-–—]|\s{2,}|^\s|\s$/, dish);
  }
});
