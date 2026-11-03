# API

FastAPI verifies HS256 JWTs itself (`app/security.py`). Role comes from `user_roles` via the store, never from the request body.

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload --port 8000
```

Local run uses an in-memory store seeded like `/db/seed.sql`. Point `DATABASE_URL` at Postgres and run `python scripts/apply_migrations.py` to apply the scored schema.
