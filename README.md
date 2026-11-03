# Farmer cooperative — registration and inventory

Private assessment repo: `/db` (Postgres), `/api` (FastAPI), `/app` (Expo).

## One-command local run

API (in-memory store, same seed as `db/seed.sql`):

```bash
cd api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload --port 8000
```

Or: `docker compose up --build`

App:

```bash
cd app
cp .env.example .env
# EXPO_PUBLIC_USE_MOCK=false
# EXPO_PUBLIC_API_URL=http://localhost:8000
npm install
npx expo start
```

Demo farmer: **254712345678** / **Farmer123!**  
Officer (Kitisuru): **254700000001** / **Officer123!**  
Officer (Township): **254700000002** / **Officer123!**  
Admin: **admin@coop.ke** / **Admin123!**

## Hosted

- App: https://farmer-coop-web.fly.dev  
- API: https://farmer-coop-api.fly.dev  
- Database: Supabase project **farmer-coop** (`https://ezrvhghhkblsddrgpawi.supabase.co`, eu-west-1)

`DATABASE_URL` and `JWT_SECRET` are Fly secrets (not in git). The web bundle is an Expo SPA (`web.output: "single"`) pointed at the live API.

Redeploy:

```bash
cd api
fly deploy --app farmer-coop-api --ha=false

cd ../app
# PowerShell:
$env:EXPO_PUBLIC_API_URL="https://farmer-coop-api.fly.dev"
$env:EXPO_PUBLIC_USE_MOCK="false"
npx expo export --platform web
Copy-Item -Recurse -Force dist ..\web\dist

cd ../web
fly deploy --app farmer-coop-web --ha=false
```

Migrations `000` and `002`–`007` plus seed are already applied there (3 wards, 5 farmers, 10 inventory items, 2 officers). `001_auth_stub` is skipped on hosted Supabase because `auth.users` already exists.

To apply on another empty project:

```bash
cd api
set DATABASE_URL=postgresql://...
.venv\Scripts\python scripts/apply_migrations.py
```

App tests: `cd app && npm test`  
API tests: `cd api && pytest`

## ER diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| USER_ROLES : has
    AUTH_USERS ||--o| FARMERS : "if farmer"
    AUTH_USERS ||--o{ OFFICER_ASSIGNMENTS : covers
    COUNTIES ||--|{ SUB_COUNTIES : contains
    SUB_COUNTIES ||--|{ WARDS : contains
    FARMERS ||--|{ PLOTS : farms
    WARDS ||--|{ PLOTS : locates
    WARDS ||--|{ OFFICER_ASSIGNMENTS : assigned
    FARMERS ||--|{ INVENTORY_ITEMS : owns
    PLOTS ||--|{ INVENTORY_ITEMS : grown_on
    PRODUCE_TYPES ||--|{ INVENTORY_ITEMS : type
    AUTH_USERS ||--|{ REFRESH_TOKENS : sessions

    COUNTIES { uuid id PK }
    SUB_COUNTIES { uuid id PK }
    WARDS { uuid id PK }
    PRODUCE_TYPES { uuid id PK }
    USER_ROLES { uuid user_id PK, app_role role }
    FARMERS { uuid id PK, text national_id UK, text phone UK }
    PLOTS { uuid id PK, uuid farmer_id FK, uuid ward_id FK }
    INVENTORY_ITEMS { uuid id PK, int asking_price_cents, numeric quantity }
    OFFICER_ASSIGNMENTS { uuid user_id PK, uuid ward_id PK }
```

## Modelling decisions

Locations are three lookup tables (`counties` → `sub_counties` → `wards`). Plots store only `ward_id`; county text is never repeated. Produce names live in `produce_types` because the list will grow. Unit, grade, inventory status and app role are enums: they are closed sets and CHECKs stay simple.

`user_roles` is the trusted role source. The API and RLS read it; nothing reads `user_metadata`. Officers are not farmers. `officer_assignments` maps an officer to one or more wards. A farmer appears in an officer’s list if they have **any** plot in an assigned ward.

Money is `asking_price_cents` (integer). Quantity has `CHECK (quantity >= 0)`. Phone is `2547XXXXXXXX`. Sold rows are blocked by a BEFORE UPDATE/DELETE trigger, including soft-delete. `farmer_id` on inventory is copied from the plot by trigger so clients cannot spoof ownership.

`refresh_tokens` is an extra table so logout can revoke a hashed refresh token. `updated_at` triggers sit on mutable tables.

## JWT approach

Signing: **HS256** with `JWT_SECRET` (the Supabase project JWT secret when hosted; a local secret in `.env` for this repo). We do not use JWKS unless the project is switched to ECC/RSA — then swap `verify_access_token` to `PyJWKClient`.

The API checks signature, `exp`, `iss` and `aud`. Role is loaded from `user_roles` after `sub` is verified, never from the request body. Missing/invalid/expired → **401**. Valid user, wrong role or ward → **403**. Inventory the caller cannot see → **404** so we do not leak ids.

Refresh: random opaque token, SHA-256 at rest, rotated on use. The app keeps both tokens in `expo-secure-store`, refreshes silently on expiry/401, and clears them on logout (`POST /auth/logout` plus local delete).

Register creates the auth user, then the farmer row and first plot, in one store transaction; failure rolls the user back.

## App architecture

Screens never call `fetch`. React Query holds server state. `src/api/client.ts` attaches the bearer token and retries once after refresh. Validation lives in `src/validation/`. Mock mode (`EXPO_PUBLIC_USE_MOCK=true`) uses the same paths so the UI can be recorded without the API.

## Assumptions

1. Register creates status `active` and one plot (`Home plot` unless named) in the chosen ward.
2. Kenya national ID is 7–8 digits.
3. `GET /inventory/{id}`, location lookups, produce types and `/auth/refresh` are required though the brief omitted them.
4. Local `uvicorn` uses an in-memory store seeded like `seed.sql` so the stack runs without hosted keys. SQL migrations are what you apply to Supabase; RLS is the second lock.
5. Part D was not in the pasted brief. No Part D section existed in the supplied document (or in a public copy of it), so there are no invented answers here. If you have a later page with Part D, paste it and we will add answers.

## Known gaps

- No officer UI (brief is farmer-facing). Officer/admin are API + RLS only.
- Profile has no plot editor in the app; `PATCH /farmers/me` exists on the API.
- Harvest date is `YYYY-MM-DD` text.
- Screen recording still to capture.
- Local API does not open a live Postgres connection unless you run `apply_migrations.py` against `DATABASE_URL`.
