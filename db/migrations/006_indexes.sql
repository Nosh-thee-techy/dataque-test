-- Inventory list for the signed-in farmer, optionally filtered by status.
CREATE INDEX IF NOT EXISTS inventory_items_by_farmer_status
    ON inventory_items (farmer_id, status)
    WHERE deleted_at IS NULL;

-- Farmers (and their inventory) in a ward, via plots.
CREATE INDEX IF NOT EXISTS plots_by_ward
    ON plots (ward_id);

CREATE INDEX IF NOT EXISTS plots_by_farmer
    ON plots (farmer_id);

-- Filtered inventory by produce type and status (officer / admin browse).
CREATE INDEX IF NOT EXISTS inventory_items_by_produce_status
    ON inventory_items (produce_type_id, status)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS officer_assignments_by_ward
    ON officer_assignments (ward_id);

CREATE INDEX IF NOT EXISTS refresh_tokens_by_user
    ON refresh_tokens (user_id)
    WHERE revoked_at IS NULL;
