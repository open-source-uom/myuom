// Small fetch wrapper for uom.gr.
// The site sits behind a firewall that answers with a JS "System loading..."
// page when it sees too many requests. We don't try to get past it: we go slow,
// and if we still get that page we stop and keep the data we already have.

export const BASE = "https://www.uom.gr";

const USER_AGENT =
  "myUoM data updater (+https://github.com/open-source-uom/myuom)";
const DELAY_MS = Number(process.env.UOM_DELAY_MS ?? 8000);
// Node would wait minutes on a connection that hangs, a scheduled run can't
const TIMEOUT_MS = 60 * 1000;

// What one run may ask www.uom.gr for, whatever else is due waits for the next run
const MAX_REQUESTS = Number(process.env.UOM_MAX_REQUESTS ?? 25);
let requests = 0;
export const uomRequests = () => requests;

export class OutOfRequestsError extends Error {
  constructor() {
    super(`asked uom.gr for ${MAX_REQUESTS} things already this run`);
    this.name = "OutOfRequestsError";
  }
}

export class BlockedError extends Error {
  constructor(url, what = "with its firewall page") {
    super(`uom.gr answered ${url} ${what}, stopping here`);
    this.name = "BlockedError";
  }
}

let last = 0;
const wait = async () => {
  const left = last + DELAY_MS - Date.now();
  if (left > 0) await new Promise((r) => setTimeout(r, left));
  last = Date.now();
};

const isFirewallPage = (html) =>
  html.length < 2000 && html.includes("myfirewall-ajax.php");

async function get(url) {
  if (new URL(url).hostname === "www.uom.gr") {
    if (requests >= MAX_REQUESTS) throw new OutOfRequestsError();
    requests++;
  }
  await wait();
  let res;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "el,en" },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    // When it's had enough it also just drops the connection, or stops answering
    if (new URL(url).hostname.endsWith("uom.gr"))
      throw new BlockedError(url, err.name === "TimeoutError" ? "with nothing for a minute" : `by dropping the connection (${err.cause?.code ?? err.message})`);
    throw err;
  }
  if (!res.ok) throw new Error(`${res.status} on ${url}`);
  return res;
}

export async function getHtml(url) {
  const html = await (await get(url)).text();
  if (isFirewallPage(html)) throw new BlockedError(url);
  // Every page of www.uom.gr has a <main>, anything else is some other block page
  if (new URL(url).hostname === "www.uom.gr" && !html.includes("<main"))
    throw new BlockedError(url, "with a page that isn't the site");
  return html;
}

export async function getFile(url) {
  const res = await get(url);
  const type = res.headers.get("content-type") ?? "";
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (type.includes("text/html") && isFirewallPage(new TextDecoder().decode(bytes)))
    throw new BlockedError(url);
  return { bytes, type };
}

export const absolute = (href, from = BASE) => new URL(href, from).href;
