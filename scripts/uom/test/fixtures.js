// Pages & the menu PDF as uom.gr and lib.uom.gr served them in December 2026,
// saved as they are. The tests run the readers on these, so they check what
// the readers make of the real markup. When uom.gr changes a page and a reader
// breaks on it, save the new page here and fix the reader until its test passes.
// The two *-lab-staff.html were saved from a browser: only the page's content,
// without the copies of the tables it makes for phones, and photos by file name.

import { readFileSync } from "node:fs";

export const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
export const fixtureBytes = (name) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
