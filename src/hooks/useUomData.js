import { useEffect, useState } from "react";

// The menu, staff, schedules etc are scraped from uom.gr by the "Update uom.gr
// data" workflow and published on GitHub Pages, so they update without
// deploying the app. To read your own `npm run scrape` output instead, run the
// dev server with VITE_UOM_API=/api
export const UOM_API = (import.meta.env.VITE_UOM_API ?? "https://open-source-uom.github.io/myuom/api").replace(/\/$/, "");
export const apiUrl = (path) => `${UOM_API}/${path}`;

const fresh = new Map(); // fetched during this visit
const pending = new Map();
const storageKey = (name) => `uom-api:${name}`;

const lastSeen = (name) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(name)));
  } catch {
    return null;
  }
};

const load = (name) => {
  if (!pending.has(name)) {
    pending.set(
      name,
      fetch(apiUrl(`${name}.json`), { cache: "no-cache" })
        .then((res) => {
          if (!res.ok) throw new Error(`${res.status} on ${name}.json`);
          return res.json();
        })
        .then((data) => {
          fresh.set(name, data);
          try {
            localStorage.setItem(storageKey(name), JSON.stringify(data));
          } catch {
            // storage full or off, it's only for showing it faster next time
          }
          return data;
        })
        .catch((err) => {
          pending.delete(name); // try again next time it's needed
          throw err;
        })
    );
  }
  return pending.get(name);
};

// What we had last time shows straight away (offline too), the fresh copy
// replaces it as soon as it's in. `data` is null only the very first time.
export function useUomData(name) {
  const [data, setData] = useState(() => fresh.get(name) ?? lastSeen(name));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (fresh.has(name)) return;
    let alive = true;
    load(name)
      .then((loaded) => alive && setData(loaded))
      .catch((err) => {
        console.error(err);
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [name]);

  return { data, loading: !data && !failed, failed: !data && failed };
}
