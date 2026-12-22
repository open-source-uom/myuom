// Pulls the restaurant menu, academic staff, secretariats, schedules, news,
// graduation, clubs & library hours from uom.gr and writes them as plain JSON
// (and schedule PDFs). The workflow publishes them on GitHub Pages and the app
// fetches them from there.
//
//   npm run scrape                       menu + the departments whose turn it is
//   npm run scrape -- menu staff         only some parts
//   npm run scrape -- --dep=ies,bso      these departments (--dep=all for every one)
//   npm run scrape -- --now              try uom.gr even if it blocked us lately
//   parts: menu, staff, secretariat, schedules, news, graduation, clubs, library
//
// uom.gr blocks anyone asking for ~30 pages in a few minutes, and one
// department is ~10 requests, so each run does one department and the next
// run (an hour later) the next one (UOM_DEPARTMENTS_PER_RUN).
//
// A part that fails keeps what it had from the last run, so a bad day on
// uom.gr never empties the app. Once uom.gr blocks us it stays that way for
// hours, and asking again only keeps the block going, so after a block the
// runs leave uom.gr alone for 12 hours (UOM_BACKOFF_HOURS) and only do the library.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isUomPage, listClubs, readClubPage } from "./clubs.js";
import { DEPARTMENTS, loadDepartment } from "./departments.js";
import { readGraduationPage } from "./graduation.js";
import { listHoursNotices, readNotice } from "./library.js";
import { scrapeMenu } from "./menu.js";
import { toEnglish } from "./translate.js";
import { parseNewsList, readPost } from "./news.js";
import { FILES_DIR, scrapeSchedules } from "./schedules.js";
import { scrapeSecretariat } from "./secretariat.js";
import { scrapeStaff } from "./staff.js";

// The workflow points this at its checkout of the gh-pages branch, locally it's
// public/api so the dev server can serve it (VITE_UOM_API=/api)
const OUT = process.env.UOM_OUT ?? join(dirname(fileURLToPath(import.meta.url)), "../../public/api");
const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith("--"));
const runs = (part) => !wanted.length || wanted.includes(part);

const PER_RUN = Number(process.env.UOM_DEPARTMENTS_PER_RUN ?? 1);
const RUN_EVERY_MS = 60 * 60 * 1000;
function departmentsThisRun() {
  const asked = args.find((a) => a.startsWith("--dep="))?.slice(6);
  if (asked === "all") return DEPARTMENTS;
  if (asked) return asked.split(",").filter((d) => DEPARTMENTS.includes(d));
  // Take turns by the clock, so there's nothing to remember between runs
  const turn = Math.floor(Date.now() / RUN_EVERY_MS) % Math.ceil(DEPARTMENTS.length / PER_RUN);
  return DEPARTMENTS.slice(turn * PER_RUN, turn * PER_RUN + PER_RUN);
}

const read = (name) => {
  const path = join(OUT, name);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
};

const writeBytes = (path, bytes) => {
  mkdirSync(dirname(join(OUT, path)), { recursive: true });
  writeFileSync(join(OUT, path), bytes);
};

// Only touch the file when the data itself changed, so the daily run
// doesn't make a commit just to bump a date
function writeJson(name, data) {
  const old = read(name);
  const { updatedAt, ...rest } = old ?? {};
  if (old && JSON.stringify(rest) === JSON.stringify(data)) return false;
  writeBytes(name, `${JSON.stringify({ updatedAt: new Date().toISOString(), ...data }, null, 2)}\n`);
  return true;
}

const failures = [];
const fail = (what, err) => {
  failures.push(what);
  console.error(`✗ ${what}: ${err.message}`);
};

// state.json remembers when uom.gr last blocked us
const BACKOFF_MS = Number(process.env.UOM_BACKOFF_HOURS ?? 12) * 60 * 60 * 1000;
const state = read("state.json") ?? {};
const restUntil = state.blockedAt ? Date.parse(state.blockedAt) + BACKOFF_MS : 0;
const resting = !args.includes("--now") && Date.now() < restUntil;
if (resting)
  console.log(`uom.gr blocked us at ${state.blockedAt}, leaving it alone until ${new Date(restUntil).toISOString()} (--now to try anyway)`);

let blocked = resting;
const guard = (what, err) => {
  if (err.name === "BlockedError") blocked = true;
  fail(what, err);
};

if (!blocked && runs("menu")) {
  try {
    const before = read("restaurant.json");
    const menu = await scrapeMenu(before?.source?.pdf);
    if (!menu) throw Object.assign(new Error("same PDF as last time"), { name: "Unchanged" });
    // English next to the Greek, reusing last run's so only new dishes get sent
    const texts = menu.days.flatMap((day) => [
      ...day.breakfast,
      ...["lunch", "dinner"].flatMap((meal) => [...day[meal].main, ...day[meal].salad, ...day[meal].dessert]),
    ]);
    menu.en = await toEnglish(texts, before?.en);
    console.log(`menu: week ${menu.week.from} to ${menu.week.to}${writeJson("restaurant.json", menu) ? "" : " (no change)"}`);
  } catch (err) {
    if (err.name === "Unchanged") console.log("menu: same PDF as last time");
    else guard("menu", err);
  }
}

// A post's text is read once, the newest ones first, a couple per department per run
const NEW_POSTS_PER_RUN = Number(process.env.UOM_NEW_POSTS_PER_RUN ?? 2);

if (!blocked && ["staff", "secretariat", "schedules", "news", "graduation"].some(runs)) {
  const staff = read("staff.json")?.departments ?? {};
  const secretariats = read("secretariats.json")?.departments ?? {};
  const schedules = read("schedules.json")?.departments ?? {};
  const news = read("news.json")?.departments ?? {};
  const graduation = read("graduation.json")?.departments ?? {};

  const codes = departmentsThisRun();
  console.log(`departments this run: ${codes.join(", ")}`);
  for (const code of codes) {
    if (blocked) break;
    let dep;
    try {
      dep = await loadDepartment(code);
    } catch (err) {
      guard(`department ${code}`, err);
      continue;
    }
    if (runs("staff")) {
      try {
        staff[code] = await scrapeStaff(dep);
        console.log(`staff: ${code} ${staff[code].members.length} people`);
      } catch (err) {
        guard(`staff ${code}`, err);
      }
    }
    if (!blocked && runs("secretariat")) {
      try {
        secretariats[code] = await scrapeSecretariat(dep);
        console.log(`secretariat: ${code} ${secretariats[code].lines.length} lines`);
      } catch (err) {
        guard(`secretariat ${code}`, err);
      }
    }
    if (!blocked && runs("news")) {
      try {
        const before = new Map((news[code]?.posts ?? []).map((p) => [p.id, p]));
        const posts = parseNewsList(dep.html, `https://www.uom.gr/${code}`).map((p) => ({ ...p, body: before.get(p.id)?.body ?? null }));
        let fetched = 0;
        for (const post of posts) {
          if (post.body || fetched >= NEW_POSTS_PER_RUN || blocked) continue;
          try {
            post.body = await readPost(post.url);
          } catch (err) {
            guard(`news ${code} ${post.id}`, err);
          }
          fetched++;
        }
        news[code] = { source: `https://www.uom.gr/${code}`, posts };
        console.log(`news: ${code} ${posts.length} posts, ${posts.filter((p) => !p.body).length} still without text`);
      } catch (err) {
        guard(`news ${code}`, err);
      }
    }
    if (!blocked && runs("graduation")) {
      try {
        const grad = await readGraduationPage(code);
        // Graduation posts are often in the news too, reuse their text
        const known = new Map(
          [...(graduation[code]?.posts ?? []), ...(news[code]?.posts ?? [])].filter((p) => p.body).map((p) => [p.id, p.body])
        );
        let fetched = 0;
        for (const post of grad.posts) {
          post.body = known.get(post.id) ?? null;
          if (post.body || fetched >= NEW_POSTS_PER_RUN || blocked) continue;
          try {
            post.body = await readPost(post.url);
          } catch (err) {
            guard(`graduation ${code} ${post.id}`, err);
          }
          fetched++;
        }
        graduation[code] = grad;
        console.log(`graduation: ${code} ${grad.page ? "page" : `${grad.posts.length} posts`}`);
      } catch (err) {
        guard(`graduation ${code}`, err);
      }
    }
    if (!blocked && runs("schedules")) {
      try {
        schedules[code] = await scrapeSchedules(dep, OUT, writeBytes);
        const count = (k) => schedules[code][k]?.files.length ?? 0;
        console.log(`schedules: ${code} ${count("semester")} course, ${count("exam")} exam`);
      } catch (err) {
        guard(`schedules ${code}`, err);
      }
    }
  }

  if (runs("staff")) writeJson("staff.json", { departments: staff });
  if (runs("secretariat")) writeJson("secretariats.json", { departments: secretariats });
  if (runs("news")) writeJson("news.json", { departments: news });
  if (runs("graduation")) writeJson("graduation.json", { departments: graduation });
  if (runs("schedules")) {
    writeJson("schedules.json", { departments: schedules });
    // Drop the copies no schedule points to anymore
    const used = new Set(
      Object.values(schedules).flatMap((d) =>
        ["semester", "exam"].flatMap((k) => d[k]?.files.map((f) => f.file.split("/").pop()) ?? [])
      )
    );
    const dir = join(OUT, FILES_DIR);
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (!used.has(f)) rmSync(join(dir, f));
  }
}

// Club pages hardly change, so a run reads the ones we don't have yet
// (a few at a time) and one we have, taking turns
const NEW_CLUBS_PER_RUN = Number(process.env.UOM_NEW_CLUBS_PER_RUN ?? 3);
if (!blocked && runs("clubs")) {
  try {
    const old = new Map((read("clubs.json")?.clubs ?? []).map((c) => [c.url, c]));
    const list = await listClubs();
    const onUom = list.filter((c) => isUomPage(c.url));
    const known = onUom.filter((c) => old.has(c.url));
    const turn = Math.floor(Date.now() / RUN_EVERY_MS);
    const toRead = [
      ...onUom.filter((c) => !old.has(c.url)).slice(0, NEW_CLUBS_PER_RUN),
      ...(known.length ? [known[turn % known.length]] : []),
    ];

    const pages = new Map();
    for (const club of toRead) {
      if (blocked) break;
      try {
        pages.set(club.url, await readClubPage(club.url));
      } catch (err) {
        guard(`club ${club.name}`, err);
      }
    }

    const clubs = [];
    for (const club of list) {
      if (!isUomPage(club.url)) {
        clubs.push({ name: club.name, url: club.url, logo: null, description: { el: [], en: [] }, emails: [], links: [club.url] });
        continue;
      }
      const page = pages.get(club.url);
      const before = old.get(club.url);
      if (!page && !before) continue; // its turn comes in a later run
      clubs.push(page ? { name: club.name, url: club.url, ...page, description: { el: page.description, en: [] } } : before);
    }

    // English for the descriptions, reusing what we had
    const knownEn = {};
    for (const c of old.values()) c.description.el.forEach((el, i) => c.description.en[i] && (knownEn[el] = c.description.en[i]));
    const english = await toEnglish(clubs.flatMap((c) => c.description.el), knownEn);
    for (const c of clubs) c.description.en = c.description.el.map((el) => english[el] ?? el);

    console.log(`clubs: ${clubs.length} of ${list.length}${writeJson("clubs.json", { source: "https://www.uom.gr/foithtika", clubs }) ? "" : " (no change)"}`);
  } catch (err) {
    guard("clubs", err);
  }
}

// lib.uom.gr, not behind the uom.gr firewall but no reason to rush it either
if (runs("library")) {
  try {
    const before = new Map((read("library.json")?.notices ?? []).map((n) => [n.id, n]));
    const notices = [];
    for (const notice of await listHoursNotices()) {
      const old = before.get(notice.id);
      notices.push(old ?? { ...notice, ...(await readNotice(notice.url)) });
    }
    console.log(`library: ${notices.length} notices about hours${writeJson("library.json", { source: "https://www.lib.uom.gr/", notices }) ? "" : " (no change)"}`);
  } catch (err) {
    // lib.uom.gr isn't behind uom.gr's firewall, a failure there isn't a block
    fail("library", err);
  }
}

// Only a run that asked uom.gr for something can tell whether it still blocks us
const askedUom = ["menu", "staff", "secretariat", "schedules", "news", "graduation", "clubs"].some(runs);
if (!resting && askedUom) {
  if (blocked) {
    console.error("uom.gr started answering with its firewall page, the rest is left as it was");
    state.blockedAt = new Date().toISOString();
  } else delete state.blockedAt;
  writeJson("state.json", state);
}
if (failures.length) {
  console.error(`done with ${failures.length} part(s) failing: ${failures.join(", ")}`);
  process.exitCode = 1;
}
