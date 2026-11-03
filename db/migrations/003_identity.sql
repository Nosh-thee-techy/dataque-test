-- Trusted role source. Never read role from user_metadata.
CREATE TABLE IF NOT EXISTS user_roles (
    user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    role app_role NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farmers (
    id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    full_name text NOT NULL,
    national_id text NOT NULL UNIQUE,
    phone text NOT NULL UNIQUE,
    email text NOT NULL UNIQUE,
    status farmer_status NOT NULL DEFAULT 'active',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT farmers_phone_format CHECK (phone ~ '^2547[0-9]{8}$'),
    CONSTRAINT farmers_national_id_format CHECK (national_id ~ '^[0-9]{7,8}$')
);

CREATE TABLE IF NOT EXISTS plots (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id uuid NOT NULL REFERENCES farmers (id) ON DELETE CASCADE,
    name text NOT NULL,
    ward_id uuid NOT NULL REFERENCES wards (id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (farmer_id, name)
);

CREATE TABLE IF NOT EXISTS officer_assignments (
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    ward_id uuid NOT NULL REFERENCES wards (id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, ward_id)
);

-- Refresh tokens hashed at rest. Justified extra table: we rotate refresh
-- tokens and must revoke them on logout without trusting the client.
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
