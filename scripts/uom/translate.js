// Greek to English for the menu dishes & the club descriptions, with the
// `translate` package: like Python's deep-translator it's one API over Google
// (default, no key), DeepL, LibreTranslate & Yandex. To use another one set
// TRANSLATE_ENGINE and TRANSLATE_KEY, e.g. TRANSLATE_ENGINE=deepl.

import translate from "translate";
import FIXES from "./menu-en-fixes.js";

const greekToEnglish = translate.Translate({
  engine: process.env.TRANSLATE_ENGINE ?? "google",
  key: process.env.TRANSLATE_KEY,
  from: "el",
  to: "en",
});
const GAP_MS = 250;

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Returns {greek: english} for every text, asking only for the ones that
// aren't in menu-en-fixes.js or `known` (last run's) already.
// One that fails is left out, the app shows it in Greek.
export async function toEnglish(texts, known = {}) {
  const out = {};
  let failed = 0;
  for (const text of new Set(texts)) {
    if (FIXES[text] || known[text]) {
      out[text] = FIXES[text] ?? known[text];
      continue;
    }
    try {
      out[text] = capitalise((await greekToEnglish(text)).trim());
    } catch (err) {
      failed++;
      if (failed === 1) console.warn(`translate: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, GAP_MS));
  }
  if (failed) console.warn(`translate: ${failed} left in Greek`);
  return out;
}
