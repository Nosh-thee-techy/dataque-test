Apply in filename order, then `seed.sql`.

```bash
cd api
set DATABASE_URL=postgresql://...
python scripts/apply_migrations.py
```

See the root README for modelling decisions, the ER diagram, and why enums vs lookup tables.
