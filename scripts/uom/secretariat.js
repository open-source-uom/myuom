// A department's secretariat page: public hours, phones per topic, email,
// address. Every department writes it differently, so it's kept as the
// lines of text it is on uom.gr, only with the emails put back together.

import { parse } from "node-html-parser";
import { getHtml } from "./fetch.js";
import { clean, contentOf, pickLink } from "./departments.js";

// Marks where a table cell ends, the contacts table would otherwise come out
// as "ΥπηρεσίαΤηλέφωνοFaxEmail"
const CELL = "\u241F";

// uom.gr writes emails as "daisecr <icon> uom.edu.gr" so bots can't read them
const joinEmails = (line) => line.replace(/\b([a-z0-9._-]+)\s+((?:[a-z0-9-]+\.)*uom\.(?:edu\.)?gr)\b/gi, "$1@$2");

export function parseSecretariat(html) {
  const content = contentOf(parse(html.replace(/<\/t[dh]>/gi, `${CELL}$&`)));
  const title = clean(content.querySelector("h2")?.text ?? "");
  return content.structuredText
    .split("\n")
    .map((line) => line.split(CELL).map(clean).filter(Boolean).join(" · "))
    .map((line) => joinEmails(line))
    .filter((line) => line && line !== title);
}

export async function scrapeSecretariat(dep) {
  const page = pickLink(dep, /^γραμματεία( τμήματος)?$/i);
  if (!page) throw new Error(`secretariat: no secretariat page linked on /${dep.code}`);

  const lines = parseSecretariat(await getHtml(page));
  if (!lines.length) throw new Error(`secretariat: nothing on ${page}`);

  return { source: page, lines };
}
