# EraFit AI Model Studio API Contract (`/api/studio`)

All endpoints resolve the caller identity from the `x-user-id` request header (defaulting to `'user-demo'` when omitted, matching `/api/cart` and `/api/auth`). Standard error responses follow:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable details"
  }
}
```

## Shared Enum Values

- `sourceType`: `"PRESET"` | `"CUSTOM_AI"` | `"UPLOADED"`
- `category`: `"FEMALE"` | `"MALE"`
- `undertone`: `"WARM"` | `"NEUTRAL"` | `"COOL"`
- `computedBuild`: `"SLIM"` | `"ATHLETIC"` | `"AVERAGE"` | `"BROAD"` | `"CURVY"` | `"PLUS"`
- `computedBodyShape`: `"RECTANGLE"` | `"HOURGLASS"` | `"PEAR"` | `"INVERTED_TRIANGLE"` | `"APPLE"`
- `fitPreference`: `"SLIM"` | `"REGULAR"` | `"OVERSIZED"`
- `stylingOption`: `"DEFAULT"` | `"TUCKED"` | `"UNTUCKED"` | `"SLEEVES_ROLLED"`
- `scene`: `"STUDIO"` | `"COLLEGE_DAYLIGHT"` | `"CORPORATE_OFFICE"` | `"EVENING_DATE"` | `"FESTIVE_LIGHTS"`
- `status`: `"PENDING"` | `"PROCESSING"` | `"COMPLETED"` | `"FAILED"`

---

## 1. `GET /api/studio/models`

Lists all `PRESET` models plus the authenticated user's `CUSTOM_AI` and `UPLOADED` models, along with their `UserStudioQuota` (auto-created if absent).

**Query Params (optional):**
- `category`: `"FEMALE"` | `"MALE"`

**Response `200 OK`:**
```json
{
  "models": [
    {
      "id": "preset-in-f-1",
      "userId": null,
      "name": "Ananya Iyer",
      "sourceType": "PRESET",
      "category": "FEMALE",
      "isDefault": true,
      "isPrivate": false,
      "ethnicity": "South Indian",
      "ageBracket": "Early 20s",
      "skinTone": "Warm Golden Dusky",
      "undertone": "WARM",
      "hairColor": "Jet Black",
      "hairStyle": "Long Wavy Layers",
      "facialHair": null,
      "glasses": null,
      "extraNotes": "Petite editorial poise...",
      "heightCm": 158,
      "weightKg": 49,
      "chestCm": 84,
      "waistCm": 65,
      "hipsCm": 90,
      "shoulderCm": 36,
      "computedBuild": "SLIM",
      "computedBodyShape": "HOURGLASS",
      "promptSummary": "...",
      "baseImageUrl": "https://...",
      "turnaroundImageUrl": "https://...",
      "storagePath": null,
      "createdAt": "2026-12-19T00:00:00.000Z",
      "updatedAt": "2026-12-19T00:00:00.000Z"
    }
  ],
  "quota": {
    "id": "...",
    "userId": "user-demo",
    "customModelsUsed": 0,
    "customModelsLimit": 2,
    "tryOnsUsed": 0,
    "tryOnsLimit": 10,
    "updatedAt": "2026-12-19T00:00:00.000Z"
  }
}
```

---

## 2. `POST /api/studio/models/generate`

Generates an AI model portrait using `STUDIO_AI_PROVIDER` (`"mock"` by default), computes anatomy classifications, persists the `FashionModel`, and increments `quota.customModelsUsed`.

**Request JSON:**
```json
{
  "name": "Riya Festive Persona",
  "category": "FEMALE",
  "ethnicity": "Indian",
  "ageBracket": "20s",
  "skinTone": "Medium Wheatish",
  "undertone": "WARM",
  "hairColor": "Natural Black",
  "hairStyle": "Soft Waves",
  "facialHair": null,
  "glasses": "Gold Rim Round",
  "extraNotes": "Studio smile for festive looks",
  "heightCm": 165,
  "weightKg": 56,
  "chestCm": 89,
  "waistCm": 70,
  "hipsCm": 95,
  "shoulderCm": 39,
  "isDefault": true,
  "isPrivate": true
}
```

- Required: `name`, `category`, `heightCm` (`130–220`), `weightKg` (`35–180`), `chestCm` (`65–155`), `waistCm` (`50–145`), `hipsCm` (`65–165`), `shoulderCm` (`30–70`).
- Optional constraints: `extraNotes` max `200` chars.

**Response `201 Created`:**
```json
{
  "model": { "...FashionModel..." },
  "quota": { "...updated UserStudioQuota..." },
  "anatomy": {
    "bmi": 20.6,
    "ratios": { "waistToHip": 0.737, "chestToWaist": 1.271, "shoulderToHip": 0.883 },
    "computedBuild": "ATHLETIC",
    "computedBodyShape": "HOURGLASS",
    "promptSummary": "..."
  }
}
```
- Quota exceeded returns `429` (`CUSTOM_MODEL_QUOTA_EXCEEDED`).

---

## 3. `POST /api/studio/models/upload`

Uploads a private full-body photo (`multipart/form-data`, field name **`photo`**, max **8MB**, JPG/PNG/WebP only) plus optional measurements and creates an `UPLOADED` (`isPrivate: true`) `FashionModel`.

**Multipart Form Fields:**
- `photo`: File (`image/jpeg`, `image/png`, `image/webp`) — required
- `name`: string — required
- `category`: `"FEMALE"` | `"MALE"` — required
- Optional: `heightCm`, `weightKg`, `chestCm`, `waistCm`, `hipsCm`, `shoulderCm`, `skinTone`, `undertone`, `ethnicity`, `ageBracket`, `hairColor`, `hairStyle`, `facialHair`, `glasses`, `extraNotes`, `isDefault` (`"true"` / `"false"`)

**Response `201 Created`:**
```json
{
  "model": { "...FashionModel (sourceType: UPLOADED, isPrivate: true)..." },
  "quota": { "...UserStudioQuota..." }
}
```
- Invalid file type/missing photo/size >8MB returns `400` (`INVALID_IMAGE_TYPE`, `PHOTO_REQUIRED`, `UPLOAD_LIMIT_FILE_SIZE`).

---

## 4. `PATCH /api/studio/models/:id`

Updates measurements, name, or visual metadata on a user-owned `CUSTOM_AI` or `UPLOADED` model and recomputes `computedBuild`, `computedBodyShape`, and `promptSummary`.

**Request JSON (all optional):**
```json
{
  "name": "Updated Model Name",
  "heightCm": 168,
  "weightKg": 59,
  "chestCm": 91,
  "waistCm": 72,
  "hipsCm": 97,
  "shoulderCm": 40,
  "undertone": "NEUTRAL",
  "extraNotes": "Updated studio notes",
  "isDefault": true,
  "isPrivate": true
}
```

**Response `200 OK`:**
```json
{
  "model": { "...updated FashionModel..." },
  "anatomy": { "...recomputed AnatomyProfileResult..." }
}
```
- Rejects edits on `PRESET` models with `403` (`PRESET_IMMUTABLE`).

---

## 5. `DELETE /api/studio/models/:id`

Deletes a user-owned `CUSTOM_AI` or `UPLOADED` model, its associated `TryOnResult` records, and any stored photo asset.

**Response `200 OK`:**
```json
{
  "deletedId": "cm..."
}
```
- Rejects deletion of `PRESET` models with `403` (`PRESET_IMMUTABLE`).

---

## 6. `POST /api/studio/try-on`

Runs (or returns cached) virtual try-on generation for `[fashionModelId, outfitSignature, fitPreference, stylingOption, scene]` along with fit prediction and color harmony insights.

- **Cache behavior:** Deduplicates & sorts `garmentIds` alphabetically (`id1|id2`) into `outfitSignature`. If a `COMPLETED` `TryOnResult` exists for the composite key (unless `forceRegenerate: true`, or when `STUDIO_AI_PROVIDER=pollinations` sees a stale `'mock'`/`'pollinations'` cache row), returns `200 OK` with `"cached": true` and does **not** deduct `tryOnsUsed`.
- **Quota behavior:** On a cache miss, checks `quota.tryOnsUsed < quota.tryOnsLimit` only for non-`PRESET` models (`CUSTOM_AI` / `UPLOADED`) and increments `tryOnsUsed` on success.

**Request JSON:**
```json
{
  "fashionModelId": "preset-in-f-1",
  "garmentIds": ["item-70s-top-f", "item-70s-bottom-f"],
  "eraSlug": "1970s",
  "fitPreference": "REGULAR",
  "stylingOption": "TUCKED",
  "scene": "FESTIVE_LIGHTS",
  "isSavedLook": false,
  "forceRegenerate": false
}
```

**Response `201 Created` (fresh) or `200 OK` (cached):**
```json
{
  "tryOnResult": {
    "id": "cm...",
    "userId": "user-demo",
    "fashionModelId": "preset-in-f-1",
    "outfitSignature": "item-70s-bottom-f|item-70s-top-f",
    "garmentIds": ["item-70s-bottom-f", "item-70s-top-f"],
    "eraSlug": "1970s",
    "fitPreference": "REGULAR",
    "stylingOption": "TUCKED",
    "scene": "FESTIVE_LIGHTS",
    "status": "COMPLETED",
    "providerName": "mock",
    "providerJobId": "mock-tryon-...",
    "resultImageUrl": "https://...",
    "storagePath": null,
    "errorMessage": null,
    "recommendedSize": "S",
    "fitBreakdownJson": {
      "shoulder": "Exact",
      "chest": "Comfortable",
      "waist": "Comfortable",
      "length": "Exact",
      "items": [
        {
          "clothingItemId": "item-70s-top-f",
          "name": "Bohemian Embroidered Peasant Blouse",
          "category": "Top",
          "recommendedSize": "S",
          "fitBreakdown": {
            "shoulder": "Exact",
            "chest": "Comfortable",
            "waist": "Comfortable",
            "length": "Exact"
          }
        }
      ]
    },
    "colorHarmonyScore": 94,
    "colorHarmonyNote": "Rich warm-toned shades mirror golden undertones, giving your complexion an effortless, sunlit glow.",
    "isSavedLook": false,
    "createdAt": "2026-12-19T00:00:00.000Z"
  },
  "cached": false,
  "quota": { "...UserStudioQuota..." }
}
```

---

## 7. `GET /api/studio/try-on/:id`

Fetches the latest status and payload of a `TryOnResult` for polling.

**Response `200 OK`:**
```json
{
  "tryOnResult": {
    "...TryOnResult...",
    "fashionModel": {
      "id": "preset-in-f-1",
      "name": "Ananya Iyer",
      "sourceType": "PRESET",
      "category": "FEMALE",
      "userId": null,
      "baseImageUrl": "https://..."
    }
  }
}
```
