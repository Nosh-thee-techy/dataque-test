CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS farmers_set_updated_at ON farmers;
CREATE TRIGGER farmers_set_updated_at
    BEFORE UPDATE ON farmers
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS plots_set_updated_at ON plots;
CREATE TRIGGER plots_set_updated_at
    BEFORE UPDATE ON plots
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS user_roles_set_updated_at ON user_roles;
CREATE TRIGGER user_roles_set_updated_at
    BEFORE UPDATE ON user_roles
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS inventory_items_set_updated_at ON inventory_items;
CREATE TRIGGER inventory_items_set_updated_at
    BEFORE UPDATE ON inventory_items
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- Keep farmer_id aligned with the plot so clients cannot spoof ownership.
CREATE OR REPLACE FUNCTION inventory_sync_farmer_id()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT farmer_id INTO NEW.farmer_id FROM plots WHERE id = NEW.plot_id;
    IF NEW.farmer_id IS NULL THEN
        RAISE EXCEPTION 'plot % does not exist', NEW.plot_id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS inventory_items_sync_farmer ON inventory_items;
CREATE TRIGGER inventory_items_sync_farmer
    BEFORE INSERT OR UPDATE OF plot_id ON inventory_items
    FOR EACH ROW
    EXECUTE FUNCTION inventory_sync_farmer_id();

-- Sold rows are immutable, including soft-delete attempts.
CREATE OR REPLACE FUNCTION inventory_block_sold_edits()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status = 'sold' THEN
            RAISE EXCEPTION 'sold inventory cannot be deleted'
                USING ERRCODE = 'restrict_violation';
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status = 'sold' THEN
        RAISE EXCEPTION 'sold inventory cannot be edited'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS inventory_items_block_sold ON inventory_items;
CREATE TRIGGER inventory_items_block_sold
    BEFORE UPDATE OR DELETE ON inventory_items
    FOR EACH ROW
    EXECUTE FUNCTION inventory_block_sold_edits();
