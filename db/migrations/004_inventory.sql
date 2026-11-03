CREATE TABLE IF NOT EXISTS inventory_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Denormalised from plots so "inventory by farmer" does not join on every list.
    farmer_id uuid NOT NULL REFERENCES farmers (id) ON DELETE CASCADE,
    plot_id uuid NOT NULL REFERENCES plots (id) ON DELETE RESTRICT,
    produce_type_id uuid NOT NULL REFERENCES produce_types (id) ON DELETE RESTRICT,
    quantity numeric(12, 2) NOT NULL,
    unit produce_unit NOT NULL,
    grade quality_grade NOT NULL,
    expected_harvest_date date NOT NULL,
    asking_price_cents integer NOT NULL,
    status inventory_status NOT NULL DEFAULT 'available',
    deleted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT inventory_quantity_non_negative CHECK (quantity >= 0),
    CONSTRAINT inventory_price_positive CHECK (asking_price_cents > 0)
);
