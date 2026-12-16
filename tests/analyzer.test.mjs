// Tests for allergen text matching (js/analyzer.js analyzeText). Run with:  npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { analyzeText, tokenize } from "../src/lib/analyzer.js";
import { ALLERGENS, ALLERGEN_KEYWORDS } from "../src/lib/allergens.js";

const ALL = ALLERGENS.map((a) => a.id);
// Which allergens does this text flag, when the profile contains every allergen?
const flags = (text) => analyzeText(text, ALL).hits.map((h) => h.id);
const has = (text, id) => flags(text).includes(id);

// ---- the cases from the task --------------------------------------------------------------

test('"sunflower oil, salt, tomato" -> gluten: no', () => {
  assert.equal(has("sunflower oil, salt, tomato", "gluten"), false);
});

test('"kunjut moyi, tuz" -> gluten: no, sesame: yes', () => {
  assert.equal(has("kunjut moyi, tuz", "gluten"), false);
  assert.equal(has("kunjut moyi, tuz", "sesame"), true);
});

test('"tuna in water" -> gluten: no', () => {
  assert.equal(has("tuna in water", "gluten"), false);
});

test('"eggplant, onion, oil" -> eggs: no', () => {
  assert.equal(has("eggplant, onion, oil", "eggs"), false);
});

test('"coconut milk, sugar" -> tree_nuts: no, dairy: no', () => {
  assert.equal(has("coconut milk, sugar", "tree_nuts"), false);
  assert.equal(has("coconut milk, sugar", "dairy"), false);
});

test('"wheat flour, milk, egg" -> gluten, dairy, eggs: yes', () => {
  for (const id of ["gluten", "dairy", "eggs"]) assert.equal(has("wheat flour, milk, egg", id), true, id);
});

test('"мука пшеничная, молоко" -> gluten, dairy: yes', () => {
  assert.equal(has("мука пшеничная, молоко", "gluten"), true);
  assert.equal(has("мука пшеничная, молоко", "dairy"), true);
});

test('"un, tuxum, sut" -> gluten, eggs, dairy: yes', () => {
  for (const id of ["gluten", "eggs", "dairy"]) assert.equal(has("un, tuxum, sut", id), true, id);
});

test('"may contain traces of peanuts" -> peanut hit when in profile, caution otherwise', () => {
  const withPeanuts = analyzeText("may contain traces of peanuts", ["peanuts"]);
  assert.equal(withPeanuts.verdict, "unsafe");
  const without = analyzeText("may contain traces of peanuts", ["dairy"]);
  assert.equal(without.verdict, "caution");
});

// ---- exceptions keep the OTHER allergen ---------------------------------------------------

test("almond milk: not dairy, but still tree_nuts", () => {
  assert.equal(has("almond milk", "dairy"), false);
  assert.equal(has("almond milk", "tree_nuts"), true);
});

test("peanut butter: not dairy, but still peanuts", () => {
  assert.equal(has("peanut butter", "dairy"), false);
  assert.equal(has("peanut butter", "peanuts"), true);
});

test("cocoa butter / shea butter / oat milk / rice milk are not dairy", () => {
  for (const t of ["cocoa butter", "shea butter", "oat milk", "rice milk"]) assert.equal(has(t, "dairy"), false, t);
});

test("an exception does not hide real dairy elsewhere in the same text", () => {
  assert.equal(has("coconut milk, skimmed milk powder", "dairy"), true);
  assert.equal(has("almond milk, butter", "dairy"), true);
});

// ---- word rules ---------------------------------------------------------------------------

test("short keywords match whole words only", () => {
  assert.equal(has("coconut", "tree_nuts"), false); // "nut"
  assert.equal(has("mixed nut", "tree_nuts"), true);
  assert.equal(has("nonfat", "gluten"), false); // "non"
  assert.equal(has("non, suv", "gluten"), true);
  assert.equal(has("soy lecithin", "soy"), true);
});

test("long keywords match at the start of a word (endings allowed)", () => {
  assert.equal(has("молочный шоколад", "dairy"), true); // молоч -> молочный
  assert.equal(has("milks", "dairy"), true);
  assert.equal(has("hazelnuts", "tree_nuts"), true);
  assert.equal(has("buckwheat", "gluten"), false); // "wheat" must be at the start
});

test("multi-word keywords match as a phrase", () => {
  assert.equal(has("yer yong'og'i", "peanuts"), true);
  assert.equal(has("земляной орех", "peanuts"), true);
  // "yer yong'og" (peanut) needs the -g- form; plain "yong'oq" is a tree nut, not a peanut.
  assert.equal(has("yer, yong'oq", "peanuts"), false);
  assert.equal(has("yer, yong'oq", "tree_nuts"), true);
});

test("Uzbek apostrophes inside words are kept, and look-alike apostrophes work", () => {
  assert.deepEqual(tokenize("Yong'oq, sariyog'i"), ["yong'oq", "sariyog'i"]);
  assert.equal(has("sariyog'", "dairy"), true);
  assert.equal(has("sariyog‘i", "dairy"), true); // U+2018
  assert.equal(has("bugʻdoy uni", "gluten"), true); // U+02BB
});

// ---- no regressions from the stricter rules (forms the old substring search caught) --------

test("Russian/Uzbek endings still flag", () => {
  assert.equal(has("яйцо куриное", "eggs"), true);
  assert.equal(has("яйца", "eggs"), true);
  assert.equal(has("меланж яичный", "eggs"), true);
  assert.equal(has("sigir suti", "dairy"), true);
  assert.equal(has("sutli shokolad", "dairy"), true);
  assert.equal(has("bug'doy uni", "gluten"), true);
  assert.equal(has("soybean oil", "soy"), true);
  assert.equal(has("масло сливочное", "dairy"), true);
  assert.equal(has("без муки", "gluten"), true); // prefer a false alarm over a miss
});

test("every keyword in the list still triggers its own allergen (nothing became unmatchable)", () => {
  for (const [id, kws] of Object.entries(ALLERGEN_KEYWORDS)) {
    for (const kw of kws) assert.equal(has(kw, id), true, `${id}: "${kw}"`);
  }
});

test("empty text is 'unknown', clean text is 'safe'", () => {
  assert.equal(analyzeText("", ALL).verdict, "unknown");
  assert.equal(analyzeText("sugar, salt, water", ALL).verdict, "safe");
});
