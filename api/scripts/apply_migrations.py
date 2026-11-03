"""Apply /db/migrations then seed.sql to DATABASE_URL (Supabase or local Postgres)."""

from __future__ import annotations

import os
from pathlib import Path

import psycopg


def apply(database_url: str, db_dir: Path) -> None:
    migrations = sorted((db_dir / "migrations").glob("*.sql"))
    seed = db_dir / "seed.sql"
    with psycopg.connect(database_url, autocommit=True) as conn:
        with conn.cursor() as cur:
            for path in migrations:
                cur.execute(path.read_text(encoding="utf-8"))
                print(f"applied {path.name}")
            if seed.exists():
                cur.execute(seed.read_text(encoding="utf-8"))
                print("applied seed.sql")


if __name__ == "__main__":
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("DATABASE_URL is required")
    root = Path(__file__).resolve().parents[2]
    apply(url, root / "db")
