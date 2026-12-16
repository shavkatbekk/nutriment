// Maps the 21 classes of the UzbekNet model to ids in js/uzbekFoods.js.
// Class names must match the model's class_names exactly (they are printed in Notebook D and stored in app_config.json).
// Dishes with NO entry yet (add them to js/uzbekFoods.js with nutritionist-checked allergen data):
//   Moshkichiri, Perashki, Sho'rva, Xonim
export const CLASS_TO_FOOD_ID = {
  "Buxoro Oshi Sofi": "plov",
  "Samarkand Palov": "plov",
  "To'y Palov": "plov",
  "Xorazm Palov": "plov",
  "Zigir Palov": "plov",
  "Ko'k Somsa": "somsa",
  "Qatlama Somsa": "somsa",
  "Tandir Somsa": "somsa",
  "Achichuk": "achichuk",
  "Chuchvara": "chuchvara",
  "Manti": "manti",
  "Mastava": "mastava",
  "Non": "non",
  "Norin": "norin",
  "Qozon Kabob": "qozon-kabob",
  "Shashlik": "shashlik",
  "Suyuq Lag'mon": "lagman",
};

export const PALOV_CLASSES = ["Buxoro Oshi Sofi", "Samarkand Palov", "To'y Palov", "Xorazm Palov", "Zigir Palov"];
