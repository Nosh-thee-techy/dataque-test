# Farmer cooperative — registration and inventory

Dataque full-stack assessment: a farmer registers with the co-op, then records harvest lots (produce, quantity, grade, asking price). Officers and admins exist in the API and in Postgres RLS, but the **app is farmer-facing only**.

Repo: [Nosh-thee-techy/dataque-test](https://github.com/Nosh-thee-techy/dataque-test) (private).

| Part | What | Where |
| --- | --- | --- |
| A | Postgres modelling, enums vs lookups, RLS | `/db` |
| B | FastAPI + JWT (HS256) | `/api` |
| C | Expo / React Native farmer app | `/app` |
| Host | Fly.io API + web, Supabase Postgres | `/api/fly.toml`, `/web` |

Part D was not in the pasted brief. There are no invented Part D answers here.

## Live demo

| Layer | URL |
| --- | --- |
| Farmer app (Expo web) | https://farmer-coop-web.fly.dev |
| API | https://farmer-coop-api.fly.dev |
| Health | https://farmer-coop-api.fly.dev/health |
| Database | Supabase project `farmer-coop` (`ezrvhghhkblsddrgpawi`, eu-west-1) |

On the login screen tap **Use demo farmer**, or sign in as:

| Who | Identifier | Password |
| --- | --- | --- |
| Farmer (Mary Wanjiku) | `254712345678` | `Farmer123!` |
| Officer, Kitisuru | `254700000001` | `Officer123!` |
| Officer, Township | `254700000002` | `Officer123!` |
| Admin | `admin@coop.ke` | `Admin123!` |

The hosted web app talks to the Fly API, which talks to Supabase. `DATABASE_URL` and `JWT_SECRET` are Fly secrets and are **not** in git.

Local walkthrough (same UI, mock or live API):

```bash
cd app
npx expo start --web --port 8083
```

## What a farmer can do

1. **Register** — full name, national ID, `2547XXXXXXXX` phone, county → sub-county → ward, password. Creates an auth user, a farmer row, and one plot.
2. **Sign in** — phone or email. Tokens go in secure storage (Keychain/Keystore on device, `localStorage` on web).
3. **Harvest list** — filter by available/sold and produce type, pull to refresh, paginate, add a lot.
4. **Add / edit a lot** — plot, produce, quantity, unit (`kg` / `bag` / `crate`), grade A–C, harvest date, asking price in KES.
5. **Sold lots are locked** — the form is read-only; the API returns 409; a Postgres trigger also blocks UPDATE/DELETE. Soft-delete of a sold row is blocked too.
6. **Profile** — name, national ID, phone, plots, log out (revokes the refresh token server-side).

## Repository map

```
db/migrations/     000–007 SQL, apply in filename order
db/seed.sql        3 counties, 3 wards, 5 produce types, 5 farmers, 10 lots, 2 officers, 1 admin
api/app/           FastAPI: routers, JWT, MemoryStore / PostgresStore
api/tests/         18 pytest cases (JWT, authz, inventory, sold lock)
app/app/           Expo Router screens (login, register, harvest, item, profile)
app/src/api/       fetch client, silent refresh, mock handler
app/src/validation phone, national ID, password, inventory
web/               nginx + Fly Dockerfile serving `expo export` output
```

## Stack

- **Postgres 15+** on Supabase (Auth + RLS). Money is integer cents. Roles live in `user_roles`, never in `user_metadata`.
- **Python 3.11+ FastAPI**. Local default is an in-memory store seeded like `seed.sql`. Set `DATABASE_URL` to use `PostgresStore`.
- **Expo SDK 58 / React Native** with Expo Router, React Query, `expo-secure-store`. `EXPO_PUBLIC_USE_MOCK=true` records the UI without the API.

## Run locally

### API (in-memory, no hosted keys)

```bash
cd api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload --port 8000
```

`GET http://localhost:8000/health` → `{"ok": true}`.

Or: `docker compose up --build` from the repo root (port 8000, in-memory JWT secret from `docker-compose.yml`).

### API against Supabase

Copy `api/.env.example` → `api/.env`. Set `DATABASE_URL` (session pooler) and `JWT_SECRET` (the Supabase project JWT secret). Then:

```bash
cd api
.venv\Scripts\python scripts/apply_migrations.py
uvicorn app.main:app --reload --port 8000
```

On a **new** empty Supabase project, apply `000` and `002`–`007` plus `seed.sql`. Skip `001_auth_stub.sql` on hosted Supabase: `auth.users` already exists, and the stub must not replace `auth.uid()`.

Hosted login does **not** `SELECT` from `auth.users` (that schema is locked). Credentials live in public `user_credentials`; `create_auth_user` / `delete_auth_user` are `SECURITY DEFINER`. The API role uses `BYPASSRLS`; RLS is still the second lock for any client that hits Postgres as the farmer.

### App

```bash
cd app
cp .env.example .env
npm install
npx expo start
```

`.env`:

```
EXPO_PUBLIC_API_URL=http://localhost:8000
EXPO_PUBLIC_USE_MOCK=false
```

Set `EXPO_PUBLIC_USE_MOCK=true` to walk the screens with the in-app mock (same routes, no API). Press `w` for web, or scan the QR with Expo Go.

If port 8000 is taken, run uvicorn on `8001` and point `EXPO_PUBLIC_API_URL` at that.

### Tests

```bash
cd api && pytest          # 18 tests
cd app && npm test        # 9 tests (phone/ID rules, silent refresh, double-submit blocked)
```

API tests force the in-memory store (`DATABASE_URL` is ignored) so they stay deterministic.

## Hosted deploy

Apps: `farmer-coop-api` (FastAPI Docker, region `lhr`) and `farmer-coop-web` (nginx serving the Expo SPA). Machines auto-stop when idle and start on the first request.

```bash
cd api
fly deploy --app farmer-coop-api --ha=false

cd ../app
# PowerShell
$env:EXPO_PUBLIC_API_URL="https://farmer-coop-api.fly.dev"
$env:EXPO_PUBLIC_USE_MOCK="false"
npx expo export --platform web
Copy-Item -Recurse -Force dist ..\web\dist

cd ../web
fly deploy --app farmer-coop-web --ha=false
```

`app.json` uses `"web": { "output": "single" }` so the exported HTML includes the JS bundles. A static multi-page export omitted those tags and showed a blank page.

## Schema

Apply in order:

| File | Role |
| --- | --- |
| `000_extensions.sql` | `pgcrypto`, `uuid-ossp` |
| `001_auth_stub.sql` | Local-only `auth.users` stub. **Skip on hosted Supabase.** |
| `002_enums_and_lookups.sql` | Enums + counties, sub-counties, wards, produce types |
| `003_identity.sql` | `user_roles`, farmers, plots, officer assignments, refresh tokens |
| `004_inventory.sql` | Inventory lots |
| `005_functions_triggers.sql` | `updated_at`, copy `farmer_id` from plot, **block sold edits** |
| `006_indexes.sql` | List/filter indexes |
| `007_rls.sql` | `current_app_role()`, ward coverage, policies |
| `seed.sql` | Demo users and lots |

### ER diagram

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

### Modelling decisions

Locations are three lookup tables (`counties` → `sub_counties` → `wards`). Plots store only `ward_id`; county text is never repeated. Produce names live in `produce_types` because the list will grow. Unit, grade, inventory status and app role are enums: they are closed sets and CHECKs stay simple.

`user_roles` is the trusted role source. The API and RLS read it; nothing reads `user_metadata`. Officers are not farmers. `officer_assignments` maps an officer to one or more wards. A farmer appears in an officer’s list if they have **any** plot in an assigned ward.

Money is `asking_price_cents` (integer). Quantity has `CHECK (quantity >= 0)`. Phone is `2547XXXXXXXX`. Sold rows are blocked by a BEFORE UPDATE/DELETE trigger, including soft-delete. `farmer_id` on inventory is copied from the plot by trigger so clients cannot spoof ownership.

`refresh_tokens` is an extra table so logout can revoke a hashed refresh token. `updated_at` triggers sit on mutable tables.

### Why a sold lot cannot be edited

Three layers, same rule:

1. **App** — if `status === 'sold'`, fields are read-only and save/delete are hidden.
2. **API** — `PATCH` / `DELETE` on a sold item returns **409**.
3. **Postgres** — `inventory_block_sold_edits` raises `restrict_violation` on UPDATE or DELETE when `OLD.status = 'sold'`.

That is why a sold tomato refuses edits even if someone bypasses the UI.

## JWT

Signing is **HS256** with `JWT_SECRET` (Supabase project JWT secret when hosted; `local-dev-secret-change-me` in `.env.example` for local). We do not use JWKS unless the project moves to ECC/RSA — then swap `verify_access_token` to `PyJWKClient`.

The API checks signature, `exp`, `iss` (`farmer-coop`) and `aud` (`farmer-coop-app`). Claims do **not** include role. After `sub` is verified, role is loaded from `user_roles`.

| Condition | Status |
| --- | --- |
| Missing, invalid, or expired access token | 401 |
| Valid user, wrong role or ward | 403 |
| Inventory / farmer the caller cannot see | 404 (do not leak ids) |
| Sold item mutation | 409 |
| Validation | 422 with `{ error: { message, details } }` |

Refresh tokens are random opaque strings, SHA-256 at rest, rotated on use. Access TTL is 15 minutes; refresh TTL is 7 days.

Register creates the auth user, credentials, role, farmer, and first plot in one store transaction; failure rolls the user back.

Passwords are bcrypt. The farmer app never sees the secret; it only stores the two issued tokens.

## HTTP API

Base: `http://localhost:8000` or `https://farmer-coop-api.fly.dev`.

| Method | Path | Who |
| --- | --- | --- |
| GET | `/health` | public |
| POST | `/auth/register` | public |
| POST | `/auth/login` | public (`identifier` + `password`) |
| POST | `/auth/refresh` | refresh token |
| POST | `/auth/logout` | authenticated |
| GET | `/locations/counties` | authenticated |
| GET | `/locations/sub-counties?county_id=` | authenticated |
| GET | `/locations/wards?sub_county_id=` | authenticated |
| GET | `/produce-types` | authenticated |
| GET | `/farmers/me` | farmer |
| PATCH | `/farmers/me` | farmer |
| GET | `/farmers` | officer (own wards), admin |
| GET | `/farmers/{id}` | officer (covered), admin, or self |
| GET | `/inventory?page=&page_size=&status=&produce_type_id=` | farmer (own), officer (ward), admin |
| POST | `/inventory` | farmer |
| GET | `/inventory/{id}` | same visibility as list |
| PATCH | `/inventory/{id}` | farmer, owner, not sold |
| DELETE | `/inventory/{id}` | farmer, owner, not sold (soft-delete) |

Auth body: `{ "identifier": "254712345678", "password": "Farmer123!" }`. Access + refresh come back as `{ access_token, refresh_token, token_type, expires_in }`. Send `Authorization: Bearer <access>`.

Prices on the wire are **cents**. The app converts KES ↔ cents in `src/lib/money.ts`.

## App architecture

Screens never call `fetch` directly.

```
Screen → React Query hook → src/api/*.ts → client.ts
                                      ↘ mock/handler.ts when EXPO_PUBLIC_USE_MOCK=true
```

`client.ts` attaches the bearer token, refreshes **once** on expiry/401 (`authRetry.ts`), then retries the original request. If refresh fails, tokens are cleared and the session provider sends the user to login.

Validation (`src/validation/`) runs before submit: Kenya phone `2547XXXXXXXX`, national ID 7–8 digits, password length, quantity > 0, price > 0, harvest date `YYYY-MM-DD`.

### Screens

| Route | Purpose |
| --- | --- |
| `/login` | Welcome back, Show/Hide password, Use demo farmer |
| `/register` | Cascading county / sub-county / ward |
| `/` | Harvest list, filters, add-item FAB |
| `/inventory/new` | Create lot |
| `/inventory/[id]` | Edit or view (sold = locked) |
| `/profile` | Membership card, plots, log out |

The web build is framed to phone width (`PhoneFrame`) so a desktop browser does not stretch the form across the screen.

## RLS (second lock)

`current_app_role()` reads `user_roles` for `auth.uid()`. Policies:

- Lookups (counties, produce types): readable.
- Farmer: own row and own plots/inventory.
- Officer: farmers who have **any** plot in an assigned ward; those farmers’ inventory.
- Admin: all rows.
- Inventory insert/update: farmer, own plot, and not sold (trigger + policy).

The API still enforces the same rules so a missing policy does not become a data leak.

## Assumptions

1. Register creates status `active` and one plot (`Home plot` unless named) in the chosen ward.
2. Kenya national ID is 7–8 digits.
3. `GET /inventory/{id}`, location lookups, produce types and `/auth/refresh` are required even though the brief omitted them.
4. Local `uvicorn` uses an in-memory store seeded like `seed.sql` so the stack runs without hosted keys. SQL migrations are what you apply to Supabase; RLS is the second lock.
5. Part D was not in the pasted brief, so it is not answered here.

## Known gaps

- No officer or admin UI (brief is farmer-facing). Those roles work on the API and in RLS.
- Profile has no plot editor in the app; `PATCH /farmers/me` exists on the API.
- Harvest date is typed as `YYYY-MM-DD` text (no calendar widget).
- Hosted web may still be an older bundle until `expo export` + `fly deploy` for `farmer-coop-web` is run again after UI changes.
- Screen recording for submission still needs capturing (login → add item, ~60s).
