# Uzbek Food Scanner — Telegram Mini App (frontend)

React 19 + Vite + Tailwind CSS v4. Three views (Home, Meal Analysis, History) with a bottom nav
and a raised camera button. Runs on mock data until a Hugging Face Space URL is configured.

## Run

```bash
npm install
npm run dev
```

## Connect the backend

Copy `.env.example` to `.env` and set `VITE_HF_SPACE_URL`. The app sends
`POST {VITE_HF_SPACE_URL}/analyze` as `multipart/form-data`:

| field     | value                                                           |
| --------- | --------------------------------------------------------------- |
| `image`   | JPEG, compressed client-side to max 600 px wide                 |
| `profile` | JSON `{ allergens: string[], conditions: string[], dailyCalories }` |

Header `X-Telegram-Init-Data` carries Telegram's signed init data; verify it server-side with your bot token.

Expected JSON response (see `src/lib/api.js`):

```json
{
  "dish_name": "Tashkent Plov",
  "safety_score": 94,
  "detected_allergens": ["gluten"],
  "confidence_pct": 96,
  "glycemic_impact": "low | medium | high",
  "notes": "…",
  "dish_name_uz": "Toshkent oshi",
  "calories_kcal": 620,
  "macros": { "protein_g": 22, "carbs_g": 68, "fat_g": 28 },
  "ingredients": ["Rice", "Lamb"]
}
```

The last four fields are optional. Allergen ids: `gluten dairy eggs nuts peanuts sesame soy fish shellfish`.

A FastAPI (Docker) Space fits this contract directly. A Gradio Space uses a different call
format — swap the `fetch` in `analyzeMeal` for `@gradio/client`. Either way, enable CORS for your
Mini App's domain.

## Test inside Telegram

1. `npm run build` and host `dist/` over HTTPS (Vercel, Netlify, Cloudflare Pages, GitHub Pages),
   or tunnel the dev server (`cloudflared tunnel --url http://localhost:5173`).
2. In @BotFather: `/newapp` (or Bot Settings → Menu Button) and paste the HTTPS URL.
