# Data that needs expert review before launch

Nutriment tells people with allergies whether food is safe for them. Every value below was written without a
nutritionist or a food-composition source. **None of it should be presented as verified until a qualified
nutritionist / dietitian has reviewed and signed it off.** The app code was not changed to "fix" any of these:
the values are listed here exactly as they are in the code.

## 1. Allergen and caution values for every dish (`src/lib/uzbekFoods.js`)

`allergens` = the dish is treated as containing it (photo/search result: **unsafe** for that profile).
`caution` = may contain it depending on the recipe (result: **caution**).
The last column shows which photo-model classes use the entry (`src/lib/dishMap.js`): a wrong value there affects
every photo of those dishes.

| id | Dish | allergens | caution | Used by photo classes | Look at this |
|---|---|---|---|---|---|
| plov | Osh (Plov) | gluten | gluten | Buxoro Oshi Sofi, Samarkand Palov, To'y Palov, Xorazm Palov, Zigir Palov | gluten in BOTH lists; a typical plov has no wheat — is "gluten" right for all five variants? |
| somsa | Somsa | gluten, eggs | — | Ko'k Somsa, Qatlama Somsa, Tandir Somsa | one entry for three different somsa; Qatlama is usually made with butter (dairy) |
| manti | Manti | gluten, dairy, eggs | — | Manti | |
| non | Non (Tandir non) | gluten, dairy, eggs, sesame | sesame | Non | sesame in BOTH lists; are dairy and eggs always present? |
| lagman | Lag'mon | gluten, dairy, soy | soy | Suyuq Lag'mon | soy in BOTH lists; is dairy typical? |
| shashlik | Shashlik | eggs | soy, dairy | Shashlik | eggs as a definite allergen in a meat skewer? |
| halva | Halva | sesame, tree_nuts | peanuts | — | |
| qurut | Qurut | dairy | — | — | |
| katyk | Katyk / Ayran | dairy | — | — | |
| mastava | Mastava | dairy | gluten | Mastava | dairy usually comes from qatiq served on top |
| chuchvara | Chuchvara | gluten, eggs, dairy | — | Chuchvara | |
| achichuk | Achichuk | — | — | Achichuk | no allergens at all — confirm |
| sut | Sut | dairy | — | — | |
| tuxum | Tuxum | eggs | — | — | |
| sumalak | Sumalak | gluten | tree_nuts | — | |
| norin | Norin | gluten, dairy | — | Norin | |
| dimlama | Dimlama | — | dairy, gluten | — | |
| chakki | Chak-chak | gluten, eggs | tree_nuts | — | |
| navat | Navat | dairy | — | — | |
| qozon-kabob | Qozon kabob | dairy | — | Qozon Kabob | |

Also review the `ingredients` and `notes_uz` / `notes_ru` text of each dish: users read them as facts.

## 2. Four photo classes with NO dish entry yet

The model recognises these, but there is no allergen data for them, so a photo whose top guess is one of them
correctly gives **"unknown"** ("no allergen data for this dish yet"). Do not guess the data — add an entry to
`src/lib/uzbekFoods.js` only with nutritionist-checked values, then map it in `src/lib/dishMap.js`:

- [ ] **Moshkichiri** (mung bean and rice porridge — a different dish from mastava)
- [ ] **Perashki** (fried pies)
- [ ] **Sho'rva** (meat and vegetable soup)
- [ ] **Xonim** (steamed rolled dough)

## 3. Calorie numbers (`src/lib/nutrition_uz.json`)

All 21 calorie ranges are marked in the file itself as *rough estimates, not verified against a
food-composition source*. Replace them with cited values (and serving sizes) before showing them as accurate.

## 4. Allergen keyword lists (`src/lib/allergens.js`)

The text/label/barcode analysis is only as good as these keyword lists (uz / ru / en). A reviewer who knows how
Uzbek and Russian labels are written should check them for missing words — a missing word is a missed allergen.
Matching is word-based (short keywords = whole word, longer = start of word), so inflected forms may need their
own entry (as was done for "яйца", "suti", "муки").

## 5. Barcodes

Open Food Facts has few products sold in Uzbekistan. Test with real local products (and note which barcodes are
missing) before relying on barcode scanning.
