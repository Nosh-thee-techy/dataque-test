-- Closed sets: enums. Growable sets: lookup tables.
-- Re-runnable: CREATE TYPE is wrapped so a second apply does not fail.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
        CREATE TYPE app_role AS ENUM ('farmer', 'officer', 'admin');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'farmer_status') THEN
        CREATE TYPE farmer_status AS ENUM ('active', 'inactive');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inventory_status') THEN
        CREATE TYPE inventory_status AS ENUM ('available', 'sold');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'produce_unit') THEN
        CREATE TYPE produce_unit AS ENUM ('kg', 'bag', 'crate');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'quality_grade') THEN
        CREATE TYPE quality_grade AS ENUM ('A', 'B', 'C');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS counties (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sub_counties (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    county_id uuid NOT NULL REFERENCES counties (id) ON DELETE RESTRICT,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (county_id, name)
);

CREATE TABLE IF NOT EXISTS wards (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sub_county_id uuid NOT NULL REFERENCES sub_counties (id) ON DELETE RESTRICT,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (sub_county_id, name)
);

CREATE TABLE IF NOT EXISTS produce_types (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);
