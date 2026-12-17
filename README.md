# Nutriment — Telegram Mini App

Scan a dish with the phone camera and check it against your allergy profile. Uzbek cuisine, 21 dishes.
React 19 + Vite + Tailwind CSS v4. Screens: Home, Meal Analysis, History.

## Run

```bash
npm install
npm run dev        # http://localhost:5173  ·  iPhone frame for design reviews: /tools/phone.html
npm test           # logic tests (Node's built-in runner, no extra packages)
npm run lint       # ESLint
npm run build      # static site in dist/
```

Copy `.env.example` to `.env` only if you need to point the app at another model repo; nothing secret goes there.

## Project structure

```
src/
  main.jsx, App.jsx    entry point; App holds navigation, scan flow, profile and history state
  i18n.js              all user-facing text (uz / ru / en), dates, ingredient names
  screens/             Home, Scan (Meal Analysis), History
  components/          shared UI: gauge, swipe bar, profile sheet, photo notice, small kit pieces
  data/                dish list, photos, allergen labels, demo history, stickers
  lib/
    dishApi.js         model download (resumable, IndexedDB) and on-device inference
    dishCore.js        image preprocessing and model output -> top-3 dishes
    photoAnalysis.js   safety rule for photo results
    analyzer.js        allergen check by dish name / ingredients
    uzbekFoods.js      allergen data per dish        nutrition_uz.json  calorie ranges
    telegram.js        Telegram Mini App bridge (user, theme, back button, haptics)
public/                dish photos and 3D stickers
tests/                 logic and safety-rule tests
tools/phone.html       iPhone presentation frame (dev only, not in the build)
DATA_TODO.md           data that needs a nutritionist's review
```

## How a dish photo is analysed

Everything runs **on the phone**; the photo is never uploaded.

1. Before the first photo the user sees a one-time notice (uz / ru / en): ~87 MB model download, analysed on the
   phone, estimates not medical advice.
2. `src/lib/dishApi.js` downloads the UzbekNet ViT-B/16 (ONNX, int8, ~83 MB) once from
   `huggingface.co/shavkatbekk/uzbeknet-vit-b16` and keeps it on the phone. onnxruntime-web is pinned to
   **1.31.1** because its WebAssembly files are loaded from jsDelivr for that exact version.
3. `src/lib/dishCore.js` turns the model output into the top-3 dishes and a confidence (threshold in the model repo's `app_config.json`).
4. `src/lib/photoAnalysis.js` applies the **safety rule**: a photo result is only ever `unsafe`, `caution` or
   `unknown` — never `safe` — and takes the worst case over every plausible dish (p ≥ 0.10).

Only dish photos are supported (no barcode / label scanning). The camera opens through the phone's own camera app
(`<input type="file" capture>`), which works over http, https and inside Telegram.

The model downloads in resumable 8 MB pieces saved in IndexedDB (a dropped connection or closed app continues
where it stopped). **Supported phones: Android and iPhone 11 or newer.** Older iPhones (8 / X on iOS 16) don't
have enough memory for this model in a web page; the app tells the user so and suggests searching by name.

## Languages

Uzbek (Latin), Russian and English, switched with the UZ · RU · EN control in the header. The default is Russian
for Russian-language Telegram users and Uzbek for everyone else; the choice is remembered on the phone.
All texts are in `src/i18n.js` (also month/weekday names, ingredient names and serving sizes). Saved meals store the
model's raw output, so they are re-shown in whichever language is selected.

## Data

- Allergens per dish: `src/lib/uzbekFoods.js`, mapped from model classes in `src/lib/dishMap.js`.
- Calories: `src/lib/nutrition_uz.json` (rough estimates).
- Dish photos: `public/dishes/` (from UzbekNet 2.0), display names in `src/data/dishes.js`.

**All allergen, caution and calorie values still need a nutritionist's review — see `DATA_TODO.md`.** Four dishes
(Moshkichiri, Perashki, Sho'rva, Xonim) have no allergen data yet and correctly show "No data".

## Test inside Telegram

Telegram needs an HTTPS URL: `npm run build` and host `dist/` (any static host), or tunnel the dev server
(`cloudflared tunnel --url http://localhost:5173`), then set it as the Mini App URL in @BotFather.

## License

Code: MIT, see `LICENSE`. The UzbekNet model and dish photos keep their own licenses.
