// Tests for the pure photo logic. Run with:  npm test   (uses Node's built-in test runner, no dependencies)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { analyzePhoto } from "../src/lib/photoAnalysis.js";
import { logitsToPrediction } from "../src/lib/dishCore.js";
import { CLASS_TO_FOOD_ID } from "../src/lib/dishMap.js";
import { ALLERGENS } from "../src/lib/allergens.js";

const nutrition = JSON.parse(readFileSync(new URL("../src/lib/nutrition_uz.json", import.meta.url), "utf8"));
const CLASSES = Object.keys(nutrition.dishes); // the 21 UzbekNet classes
const ALL_ALLERGENS = ALLERGENS.map((a) => a.id);
const UNMAPPED = ["Moshkichiri", "Perashki", "Sho'rva", "Xonim"];

// Build a prediction in the shape logitsToPrediction returns.
const pred = (top3, extra = {}) => ({ top3, confident: true, palov_mass: 0, kcal_low: null, kcal_high: null, serving: null, ...extra });

// ---------------------------------------------------------------- analyzePhoto

test("there are 21 classes and exactly the four expected ones are unmapped", () => {
  assert.equal(CLASSES.length, 21);
  assert.deepEqual(CLASSES.filter((c) => !CLASS_TO_FOOD_ID[c]).sort(), [...UNMAPPED].sort());
});

test("analyzePhoto NEVER returns 'safe' (every class x every profile x second-guess strength)", () => {
  const profiles = [[], ...ALL_ALLERGENS.map((a) => [a]), ALL_ALLERGENS];
  let checked = 0;
  for (const top of CLASSES) {
    for (const second of CLASSES) {
      if (second === top) continue;
      for (const p2 of [0.01, 0.09, 0.1, 0.3]) {
        for (const profile of profiles) {
          for (const lang of ["uz", "ru", "en"]) {
            const r = analyzePhoto(pred([{ name: top, p: 0.6 }, { name: second, p: p2 }, { name: "Non", p: 0.05 }]), profile, lang);
            assert.notEqual(r.verdict, "safe", `${top} / ${second}@${p2} / [${profile}] / ${lang}`);
            assert.ok(["unsafe", "caution", "unknown"].includes(r.verdict));
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked > 50000, `checked ${checked} combinations`);
});

test("a dish with no allergens for this profile gives 'caution', not 'safe'", () => {
  const r = analyzePhoto(pred([{ name: "Achichuk", p: 0.95 }]), []);
  assert.equal(r.verdict, "caution");
});

test("'unsafe' when the TOP dish has an allergen from the profile", () => {
  const r = analyzePhoto(pred([{ name: "Manti", p: 0.9 }]), ["gluten"]);
  assert.equal(r.verdict, "unsafe");
  assert.ok(r.hits.some((h) => h.id === "gluten"));
});

test("'unsafe' when a lower but plausible guess (p >= 0.10) has an allergen (worst case wins)", () => {
  const r = analyzePhoto(pred([{ name: "Achichuk", p: 0.6 }, { name: "Manti", p: 0.3 }]), ["gluten"]);
  assert.equal(r.verdict, "unsafe");
});

test("p exactly 0.10 counts as plausible", () => {
  const r = analyzePhoto(pred([{ name: "Achichuk", p: 0.8 }, { name: "Manti", p: 0.1 }]), ["gluten"]);
  assert.equal(r.verdict, "unsafe");
});

test("an implausible guess (p < 0.10) does not trigger 'unsafe' on its own", () => {
  const r = analyzePhoto(pred([{ name: "Achichuk", p: 0.9 }, { name: "Manti", p: 0.05 }]), ["gluten"]);
  assert.equal(r.verdict, "caution");
});

for (const dish of UNMAPPED) {
  test(`'unknown' when the top class has no entry: ${dish}`, () => {
    const r = analyzePhoto(pred([{ name: dish, p: 0.9 }]), ["gluten", "dairy"]);
    assert.equal(r.verdict, "unknown");
    assert.equal(r.foodId, undefined);
  });
}

test("unmapped top + plausible second with an allergen -> 'unsafe' (warning is not lost)", () => {
  const r = analyzePhoto(pred([{ name: "Xonim", p: 0.55 }, { name: "Manti", p: 0.35 }]), ["gluten"]);
  assert.equal(r.verdict, "unsafe");
});

test("result carries source, confidence, candidates and kcal for history", () => {
  const r = analyzePhoto(pred([{ name: "Manti", p: 0.8 }, { name: "Chuchvara", p: 0.15 }], { kcal_low: 450, kcal_high: 650, serving: "4 pieces" }), []);
  assert.equal(r.source, "photo");
  assert.equal(r.confidence, 0.8);
  assert.equal(r.candidates.length, 2);
  assert.deepEqual(r.kcal, { low: 450, high: 650, serving: "4 pieces" });
});

// ---------------------------------------------------------------- logitsToPrediction

const softmax = (logits, T) => {
  const z = logits.map((v) => v / T);
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};
const cfgFor = (names, threshold = 0.5, temperature = 1.3) => ({ class_names: names, threshold, temperature });

test("top3 is sorted by probability and points at the right classes", () => {
  const logits = CLASSES.map((_, i) => Math.sin(i * 1.7) * 4); // deterministic, varied
  const r = logitsToPrediction(logits, cfgFor(CLASSES), nutrition);
  assert.equal(r.top3.length, 3);
  for (let i = 1; i < 3; i++) assert.ok(r.top3[i - 1].p >= r.top3[i].p, "not sorted");
  const p = softmax(logits, 1.3);
  const expected = p.map((v, i) => [v, CLASSES[i]]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
  assert.deepEqual(r.top3.map((c) => c.name), expected);
  r.top3.forEach((c) => assert.ok(Math.abs(c.p - p[CLASSES.indexOf(c.name)]) < 1e-4));
});

test("probabilities over ALL classes sum to ~1 (3-class model, so top3 = all classes)", () => {
  const names = ["A", "B", "C"];
  for (const logits of [[0, 0, 0], [5, -2, 1], [100, 0, -100], [-3.3, -3.2, -3.1]]) {
    const r = logitsToPrediction(logits, cfgFor(names), null);
    const sum = r.top3.reduce((a, c) => a + c.p, 0);
    assert.ok(Math.abs(sum - 1) < 1e-3, `sum ${sum} for ${logits}`);
  }
});

test("the full 21-class softmax sums to ~1 and top3 never exceeds 1", () => {
  const logits = CLASSES.map((_, i) => (i % 5) - 2.5);
  const p = softmax(logits, 1.3);
  assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const r = logitsToPrediction(logits, cfgFor(CLASSES), nutrition);
  assert.ok(r.top3.reduce((a, c) => a + c.p, 0) <= 1 + 1e-4);
});

test("confident follows the threshold (just above, just below, and with a stricter threshold)", () => {
  const names = ["A", "B", "C"];
  // Find logits whose top probability is ~0.62
  const logits = [1.2, 0, 0];
  const top = softmax(logits, 1)[0];
  assert.equal(logitsToPrediction(logits, cfgFor(names, top - 0.01, 1), null).confident, true);
  assert.equal(logitsToPrediction(logits, cfgFor(names, top + 0.01, 1), null).confident, false);
  assert.equal(logitsToPrediction(logits, cfgFor(names, top, 1), null).confident, true, ">= threshold is confident");
  assert.equal(logitsToPrediction([0, 0, 0], cfgFor(names, 0.5, 1), null).confident, false, "uniform guess is never confident");
});

test("temperature softens the distribution", () => {
  const names = ["A", "B", "C"];
  const sharp = logitsToPrediction([3, 0, 0], cfgFor(names, 0.5, 1), null).top3[0].p;
  const soft = logitsToPrediction([3, 0, 0], cfgFor(names, 0.5, 3), null).top3[0].p;
  assert.ok(soft < sharp);
});

test("palov_mass adds up the five palov classes; kcal comes from the top dish", () => {
  const logits = CLASSES.map((c) => (c.includes("Palov") || c.includes("Oshi Sofi") ? 3 : 0));
  const r = logitsToPrediction(logits, cfgFor(CLASSES), nutrition);
  assert.ok(r.palov_mass > 0.5);
  const top = nutrition.dishes[r.top3[0].name];
  assert.equal(r.kcal_low, top.kcal_low);
  assert.equal(r.kcal_high, top.kcal_high);
});
