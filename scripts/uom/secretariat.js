// A department's secretariat page: public hours, phones per topic, email,
// address. Every department writes it differently, so it's kept as the
// lines of text it is on uom.gr, only with the emails put back together.

import { parse } from "node-html-parser";
import { getHtml } from "./fetch.js";
import { clean, pickLink } from "./departments.js";

// uom.gr writes emails as "daisecr <icon> uom.edu.gr" so bots can't read them
const joinEmails = (line) => line.replace(/\b([a-z0-9._-]+)\s+((?:[a-z0-9-]+\.)*uom\.(?:edu\.)?gr)\b/gi, "$1@$2");

export async function scrapeSecretariat(dep) {
  const page = pickLink(dep, /^γραμματεία( τμήματος)?$/i);
  if (!page) throw new Error(`secretariat: no secretariat page linked on /${dep.code}`);

  const root = parse(await getHtml(page));
  const content = root.querySelector("main .cell-sm-8") ?? root.querySelector("main .cell-md-8") ?? root.querySelector("main");
  const title = clean(content.querySelector("h2")?.text ?? "");
  const lines = content.structuredText
    .split("\n")
    .map((line) => joinEmails(clean(line)))
    .filter((line) => line && line !== title);
  if (!lines.length) throw new Error(`secretariat: nothing on ${page}`);

  return { source: page, lines };
}
