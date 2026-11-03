-- Role is read from user_roles (server-written), never from user_metadata.
CREATE OR REPLACE FUNCTION current_app_role()
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM user_roles WHERE user_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION officer_covers_ward(target_ward uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM officer_assignments
        WHERE user_id = auth.uid()
          AND ward_id = target_ward
    )
$$;

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE farmers ENABLE ROW LEVEL SECURITY;
ALTER TABLE plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE officer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE counties ENABLE ROW LEVEL SECURITY;
ALTER TABLE sub_counties ENABLE ROW LEVEL SECURITY;
ALTER TABLE wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE produce_types ENABLE ROW LEVEL SECURITY;

-- Lookups are readable by anyone who can reach the database as authenticated.
DROP POLICY IF EXISTS counties_read ON counties;
CREATE POLICY counties_read ON counties FOR SELECT USING (true);

DROP POLICY IF EXISTS sub_counties_read ON sub_counties;
CREATE POLICY sub_counties_read ON sub_counties FOR SELECT USING (true);

DROP POLICY IF EXISTS wards_read ON wards;
CREATE POLICY wards_read ON wards FOR SELECT USING (true);

DROP POLICY IF EXISTS produce_types_read ON produce_types;
CREATE POLICY produce_types_read ON produce_types FOR SELECT USING (true);

DROP POLICY IF EXISTS user_roles_select ON user_roles;
CREATE POLICY user_roles_select ON user_roles
    FOR SELECT USING (user_id = auth.uid() OR current_app_role() = 'admin');

DROP POLICY IF EXISTS farmers_select ON farmers;
CREATE POLICY farmers_select ON farmers
    FOR SELECT USING (
        current_app_role() = 'admin'
        OR id = auth.uid()
        OR (
            current_app_role() = 'officer'
            AND EXISTS (
                SELECT 1
                FROM plots p
                WHERE p.farmer_id = farmers.id
                  AND officer_covers_ward(p.ward_id)
            )
        )
    );

DROP POLICY IF EXISTS farmers_insert ON farmers;
CREATE POLICY farmers_insert ON farmers
    FOR INSERT WITH CHECK (id = auth.uid() OR current_app_role() = 'admin');

DROP POLICY IF EXISTS farmers_update ON farmers;
CREATE POLICY farmers_update ON farmers
    FOR UPDATE USING (id = auth.uid() OR current_app_role() = 'admin')
    WITH CHECK (id = auth.uid() OR current_app_role() = 'admin');

DROP POLICY IF EXISTS plots_select ON plots;
CREATE POLICY plots_select ON plots
    FOR SELECT USING (
        current_app_role() = 'admin'
        OR farmer_id = auth.uid()
        OR (current_app_role() = 'officer' AND officer_covers_ward(ward_id))
    );

DROP POLICY IF EXISTS plots_write ON plots;
CREATE POLICY plots_write ON plots
    FOR ALL USING (farmer_id = auth.uid() OR current_app_role() = 'admin')
    WITH CHECK (farmer_id = auth.uid() OR current_app_role() = 'admin');

DROP POLICY IF EXISTS inventory_select ON inventory_items;
CREATE POLICY inventory_select ON inventory_items
    FOR SELECT USING (
        current_app_role() = 'admin'
        OR farmer_id = auth.uid()
        OR (
            current_app_role() = 'officer'
            AND EXISTS (
                SELECT 1 FROM plots p
                WHERE p.id = inventory_items.plot_id
                  AND officer_covers_ward(p.ward_id)
            )
        )
    );

DROP POLICY IF EXISTS inventory_write ON inventory_items;
CREATE POLICY inventory_write ON inventory_items
    FOR ALL USING (farmer_id = auth.uid() OR current_app_role() = 'admin')
    WITH CHECK (farmer_id = auth.uid() OR current_app_role() = 'admin');

DROP POLICY IF EXISTS officer_assignments_select ON officer_assignments;
CREATE POLICY officer_assignments_select ON officer_assignments
    FOR SELECT USING (user_id = auth.uid() OR current_app_role() = 'admin');

DROP POLICY IF EXISTS refresh_tokens_own ON refresh_tokens;
CREATE POLICY refresh_tokens_own ON refresh_tokens
    FOR ALL USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());
