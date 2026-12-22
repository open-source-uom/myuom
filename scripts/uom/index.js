// Pulls the restaurant menu, academic staff, secretariats, schedules, news,
// graduation, clubs & library hours from uom.gr and writes them as plain JSON
// (and schedule PDFs). The workflow publishes them on GitHub Pages and the app
// fetches them from there.
//
//   npm run scrape                       whatever is due (due.js)
//   npm run scrape -- menu staff         these parts now, due or not
//   npm run scrape -- --dep=ies,bso      only these departments
//   npm run scrape -- --now              try uom.gr even if it blocked us lately
//   parts: menu, staff, secretariat, schedules, news, graduation, clubs, library
//
// uom.gr blocks anyone asking for ~30 pages in a few minutes, so a run asks
// only for what's due, the daily things first, and at most 25 requests
// (UOM_MAX_REQUESTS). Whatever is still due after that waits for the next run.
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
import { EVERY, isDue } from "./due.js";
import { uomRequests } from "./fetch.js";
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
// Parts named on the command line are done now, the rest when they're due
const forced = wanted.length > 0;
const asked = args.find((a) => a.startsWith("--dep="))?.slice(6);
const codes = asked && asked !== "all" ? asked.split(",").filter((d) => DEPARTMENTS.includes(d)) : DEPARTMENTS;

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

// state.json remembers when uom.gr last blocked us and when each part was last done
const BACKOFF_MS = Number(process.env.UOM_BACKOFF_HOURS ?? 12) * 60 * 60 * 1000;
const state = read("state.json") ?? {};
delete state.updatedAt; // writeJson adds it back, only when something changed
state.done ??= {};
const now = () => new Date().toISOString();
const due = (key, part) => forced || isDue(state.done[key], EVERY[part]);
const restUntil = state.blockedAt ? Date.parse(state.blockedAt) + BACKOFF_MS : 0;
const resting = !args.includes("--now") && Date.now() < restUntil;
if (resting)
  console.log(`uom.gr blocked us at ${state.blockedAt}, leaving it alone until ${new Date(restUntil).toISOString()} (--now to try anyway)`);

// Blocked: uom.gr turned us away (or we're leaving it alone). Out of requests:
// this run asked for its share, not an error, the rest is done next run
let blocked = resting;
let outOfRequests = false;
const stopped = () => blocked || outOfRequests;
const guard = (what, err) => {
  if (err.name === "OutOfRequestsError") outOfRequests = true;
  else {
    if (err.name === "BlockedError") blocked = true;
    fail(what, err);
  }
};

if (!stopped() && runs("menu")) {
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

if (!stopped() && ["staff", "secretariat", "schedules", "news", "graduation"].some(runs)) {
  const staff = read("staff.json")?.departments ?? {};
  const secretariats = read("secretariats.json")?.departments ?? {};
  const schedules = read("schedules.json")?.departments ?? {};
  const news = read("news.json")?.departments ?? {};
  const graduation = read("graduation.json")?.departments ?? {};

  // A department's home page lists its posts and links its other pages, loaded once per run
  const loaded = new Map();
  const department = async (code) => {
    if (!loaded.has(code)) loaded.set(code, await loadDepartment(code));
    return loaded.get(code);
  };

  const readPosts = async (posts, known, what) => {
    let fetched = 0;
    for (const post of posts) {
      post.body = known.get(post.id) ?? null;
      if (post.body || fetched >= NEW_POSTS_PER_RUN || stopped()) continue;
      try {
        post.body = await readPost(post.url);
      } catch (err) {
        guard(`${what} ${post.id}`, err);
      }
      fetched++;
    }
  };

  const refresh = {
    news: async (code) => {
      const dep = await department(code);
      const posts = parseNewsList(dep.html, `https://www.uom.gr/${code}`);
      await readPosts(posts, new Map((news[code]?.posts ?? []).filter((p) => p.body).map((p) => [p.id, p.body])), `news ${code}`);
      news[code] = { source: `https://www.uom.gr/${code}`, posts };
      return `${posts.length} posts, ${posts.filter((p) => !p.body).length} still without text`;
    },
    schedules: async (code) => {
      schedules[code] = await scrapeSchedules(await department(code), OUT, writeBytes);
      const count = (k) => schedules[code][k]?.files.length ?? 0;
      return `${count("semester")} course, ${count("exam")} exam`;
    },
    graduation: async (code) => {
      const grad = await readGraduationPage(code);
      // Graduation posts are often in the news too, reuse their text
      const known = [...(graduation[code]?.posts ?? []), ...(news[code]?.posts ?? [])].filter((p) => p.body);
      await readPosts(grad.posts, new Map(known.map((p) => [p.id, p.body])), `graduation ${code}`);
      graduation[code] = grad;
      return grad.page ? "page" : `${grad.posts.length} posts`;
    },
    secretariat: async (code) => {
      secretariats[code] = await scrapeSecretariat(await department(code));
      return `${secretariats[code].lines.length} lines`;
    },
    staff: async (code) => {
      staff[code] = await scrapeStaff(await department(code));
      return `${staff[code].members.length} people`;
    },
  };

  // Daily things first, so running out of requests only ever delays the rare ones
  for (const part of ["news", "schedules", "graduation", "secretariat", "staff"]) {
    if (!runs(part)) continue;
    for (const code of codes) {
      if (stopped()) break;
      const key = `${part}:${code}`;
      if (!due(key, part)) continue;
      try {
        console.log(`${part}: ${code} ${await refresh[part](code)}`);
        state.done[key] = now();
      } catch (err) {
        guard(`${part} ${code}`, err);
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

// Clubs hardly change: the list and each club's page are read again every 3
// months (due.js), a few club pages per run
const CLUB_PAGES_PER_RUN = Number(process.env.UOM_CLUB_PAGES_PER_RUN ?? 4);
const oldClubs = read("clubs.json")?.clubs ?? [];
const clubPageDue = (club) => isUomPage(club.url) && due(`club:${club.url}`, "clubs");
if (!stopped() && runs("clubs") && (due("clubs", "clubs") || oldClubs.some(clubPageDue))) {
  try {
    const old = new Map(oldClubs.map((c) => [c.url, c]));
    let list = oldClubs.map(({ name, url }) => ({ name, url }));
    if (due("clubs", "clubs")) {
      list = await listClubs();
      state.done.clubs = now();
    }
    const toRead = list.filter(clubPageDue).slice(0, CLUB_PAGES_PER_RUN);

    const pages = new Map();
    for (const club of toRead) {
      if (stopped()) break;
      try {
        pages.set(club.url, await readClubPage(club.url));
        state.done[`club:${club.url}`] = now();
      } catch (err) {
        guard(`club ${club.name}`, err);
      }
    }

    // Clubs on their own site, and the ones whose page we haven't read yet, are
    // their name & link until then (the next runs read a few more pages each)
    const nameAndLink = (club) => ({ name: club.name, url: club.url, logo: null, description: { el: [], en: [] }, emails: [], links: [club.url] });
    const clubs = list.map((club) => {
      const page = pages.get(club.url);
      if (page) return { name: club.name, url: club.url, ...page, description: { el: page.description, en: [] } };
      return old.get(club.url) ?? nameAndLink(club);
    });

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
if (!resting && uomRequests() > 0) {
  if (blocked) {
    console.error("uom.gr started answering with its firewall page, the rest is left as it was");
    state.blockedAt = now();
  } else delete state.blockedAt;
}
if (outOfRequests) console.log(`asked uom.gr for ${uomRequests()} things, what's still due waits for the next run`);
writeJson("state.json", state);
if (failures.length) {
  console.error(`done with ${failures.length} part(s) failing: ${failures.join(", ")}`);
  process.exitCode = 1;
}
