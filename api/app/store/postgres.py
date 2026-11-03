from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from uuid import uuid4

import psycopg
from psycopg.rows import dict_row

from ..errors import ApiError
from ..schemas import FarmerMe, InventoryItemOut, PlotOut, Principal
from ..security import hash_password, hash_refresh_token, verify_password


class PostgresStore:
    def __init__(self, database_url: str):
        self.database_url = database_url
        self._lookups()

    def _conn(self):
        return psycopg.connect(self.database_url, row_factory=dict_row)

    def _lookups(self) -> None:
        with self._conn() as conn:
            self.counties = list(conn.execute("SELECT id::text, name FROM counties ORDER BY name"))
            self.sub_counties = list(
                conn.execute("SELECT id::text, name, county_id::text FROM sub_counties ORDER BY name")
            )
            self.wards = list(
                conn.execute("SELECT id::text, name, sub_county_id::text FROM wards ORDER BY name")
            )
            self.produce_types = list(
                conn.execute("SELECT id::text, name FROM produce_types ORDER BY name")
            )

    def principal(self, user_id: str) -> Principal:
        with self._conn() as conn:
            row = conn.execute(
                """
                SELECT c.user_id::text AS id, c.email, c.phone, r.role::text
                FROM user_credentials c
                JOIN user_roles r ON r.user_id = c.user_id
                WHERE c.user_id = %s
                """,
                (user_id,),
            ).fetchone()
        if not row:
            raise ApiError(401, "Invalid token")
        return Principal(id=row["id"], role=row["role"], email=row["email"], phone=row["phone"])

    def authenticate(self, identifier: str, password: str):
        ident = identifier.strip()
        with self._conn() as conn:
            row = conn.execute(
                """
                SELECT c.user_id::text AS id, c.email, c.password_hash, c.phone, r.role::text
                FROM user_credentials c
                JOIN user_roles r ON r.user_id = c.user_id
                WHERE lower(c.email) = lower(%s) OR c.phone = %s
                """,
                (ident, ident),
            ).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            raise ApiError(401, "Invalid phone/email or password")
        return type("User", (), row)()

    def register_farmer(self, data):
        email = f"{data.phone}@farmers.coop"
        user_id = str(uuid4())
        plot_id = str(uuid4())
        password_hash = hash_password(data.password)
        with self._conn() as conn:
            if conn.execute("SELECT 1 FROM farmers WHERE phone = %s", (data.phone,)).fetchone():
                raise ApiError(409, "A farmer with this phone already exists")
            if conn.execute("SELECT 1 FROM farmers WHERE national_id = %s", (data.national_id,)).fetchone():
                raise ApiError(409, "A farmer with this national ID already exists")
            if not conn.execute("SELECT 1 FROM wards WHERE id = %s", (data.ward_id,)).fetchone():
                raise ApiError(422, "Select a valid ward", {"ward_id": "Select a valid ward"})
            try:
                conn.execute(
                    "SELECT create_auth_user(%s, %s, %s, %s)",
                    (user_id, email, data.phone, password_hash),
                )
                conn.execute(
                    """
                    INSERT INTO user_credentials (user_id, password_hash, email, phone)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (user_id, password_hash, email, data.phone),
                )
                conn.execute(
                    "INSERT INTO user_roles (user_id, role) VALUES (%s, 'farmer')",
                    (user_id,),
                )
                conn.execute(
                    """
                    INSERT INTO farmers (id, full_name, national_id, phone, email, status)
                    VALUES (%s, %s, %s, %s, %s, 'active')
                    """,
                    (user_id, data.full_name, data.national_id, data.phone, email),
                )
                conn.execute(
                    """
                    INSERT INTO plots (id, farmer_id, name, ward_id)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (plot_id, user_id, data.plot_name or "Home plot", data.ward_id),
                )
                conn.commit()
            except Exception:
                conn.rollback()
                conn.execute("SELECT delete_auth_user(%s)", (user_id,))
                conn.commit()
                raise
        return type("User", (), {"id": user_id, "email": email, "role": "farmer", "phone": data.phone})()

    def save_refresh(self, user_id: str, raw_token: str, ttl_seconds: int) -> None:
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
                VALUES (%s, %s, %s)
                """,
                (
                    user_id,
                    hash_refresh_token(raw_token),
                    datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds),
                ),
            )
            conn.commit()

    def rotate_refresh(self, raw_token: str, ttl_seconds: int):
        token_hash = hash_refresh_token(raw_token)
        with self._conn() as conn:
            row = conn.execute(
                """
                SELECT user_id::text
                FROM refresh_tokens
                WHERE token_hash = %s AND revoked_at IS NULL AND expires_at > now()
                """,
                (token_hash,),
            ).fetchone()
            if not row:
                raise ApiError(401, "Refresh token invalid")
            conn.execute(
                "UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = %s",
                (token_hash,),
            )
            conn.commit()
            user_id = row["user_id"]
        return type("User", (), {"id": user_id})()

    def revoke_refresh_for_user(self, user_id: str) -> None:
        with self._conn() as conn:
            conn.execute(
                "UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = %s AND revoked_at IS NULL",
                (user_id,),
            )
            conn.commit()

    def farmer_me(self, user_id: str) -> FarmerMe:
        with self._conn() as conn:
            farmer = conn.execute(
                """
                SELECT id::text, full_name, national_id, phone, email, status::text
                FROM farmers WHERE id = %s
                """,
                (user_id,),
            ).fetchone()
            if not farmer:
                raise ApiError(403, "You do not have permission to do that.")
            plots = conn.execute(
                """
                SELECT p.id::text, p.name, p.ward_id::text,
                       w.name AS ward_name, sc.name AS sub_county_name, c.name AS county_name
                FROM plots p
                JOIN wards w ON w.id = p.ward_id
                JOIN sub_counties sc ON sc.id = w.sub_county_id
                JOIN counties c ON c.id = sc.county_id
                WHERE p.farmer_id = %s
                """,
                (user_id,),
            ).fetchall()
        return FarmerMe(
            **farmer,
            plots=[PlotOut(**plot) for plot in plots],
        )

    def patch_farmer_me(self, user_id: str, patch) -> FarmerMe:
        with self._conn() as conn:
            if patch.full_name:
                conn.execute("UPDATE farmers SET full_name = %s WHERE id = %s", (patch.full_name.strip(), user_id))
            if patch.phone:
                conn.execute("UPDATE farmers SET phone = %s WHERE id = %s", (patch.phone, user_id))
                conn.execute("UPDATE user_credentials SET phone = %s WHERE user_id = %s", (patch.phone, user_id))
            if patch.plots:
                for plot_in in patch.plots:
                    conn.execute(
                        "INSERT INTO plots (farmer_id, name, ward_id) VALUES (%s, %s, %s)",
                        (user_id, plot_in.get("name") or "Plot", plot_in.get("ward_id")),
                    )
            conn.commit()
        return self.farmer_me(user_id)

    def list_farmers(self, principal: Principal, ward_id: str | None, status: str | None, page: int, page_size: int):
        if principal.role not in ("officer", "admin"):
            raise ApiError(403, "You do not have permission to do that.")
        params: list = []
        where = ["true"]
        if principal.role == "officer":
            where.append(
                """
                EXISTS (
                    SELECT 1 FROM plots p
                    JOIN officer_assignments oa ON oa.ward_id = p.ward_id
                    WHERE p.farmer_id = f.id AND oa.user_id = %s
                )
                """
            )
            params.append(principal.id)
            if ward_id:
                where.append(
                    """
                    EXISTS (
                        SELECT 1 FROM officer_assignments oa
                        WHERE oa.user_id = %s AND oa.ward_id = %s
                    )
                    """
                )
                params.extend([principal.id, ward_id])
                where.append("EXISTS (SELECT 1 FROM plots p WHERE p.farmer_id = f.id AND p.ward_id = %s)")
                params.append(ward_id)
        elif ward_id:
            where.append("EXISTS (SELECT 1 FROM plots p WHERE p.farmer_id = f.id AND p.ward_id = %s)")
            params.append(ward_id)
        if status:
            where.append("f.status = %s")
            params.append(status)
        sql = f"SELECT f.id::text, f.full_name, f.phone, f.status::text FROM farmers f WHERE {' AND '.join(where)} ORDER BY f.full_name"
        with self._conn() as conn:
            rows = conn.execute(sql, params).fetchall()
            items = []
            for farmer in rows:
                wards = conn.execute(
                    """
                    SELECT DISTINCT w.name
                    FROM plots p JOIN wards w ON w.id = p.ward_id
                    WHERE p.farmer_id = %s
                    """,
                    (farmer["id"],),
                ).fetchall()
                items.append({**farmer, "ward_names": [w["name"] for w in wards]})
        total = len(items)
        start = (page - 1) * page_size
        return items[start : start + page_size], total

    def _can_see_sql(self, principal: Principal) -> tuple[str, list]:
        if principal.role == "admin":
            return "i.deleted_at IS NULL", []
        if principal.role == "farmer":
            return "i.deleted_at IS NULL AND i.farmer_id = %s", [principal.id]
        return (
            """
            i.deleted_at IS NULL AND EXISTS (
                SELECT 1 FROM plots p
                JOIN officer_assignments oa ON oa.ward_id = p.ward_id
                WHERE p.id = i.plot_id AND oa.user_id = %s
            )
            """,
            [principal.id],
        )

    def _item_from_row(self, row) -> InventoryItemOut:
        harvest = row["expected_harvest_date"]
        if isinstance(harvest, str):
            harvest = date.fromisoformat(harvest)
        created = row["created_at"]
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        return InventoryItemOut(
            id=str(row["id"]),
            plot_id=str(row["plot_id"]),
            plot_name=row["plot_name"],
            produce_type_id=str(row["produce_type_id"]),
            produce_type_name=row["produce_type_name"],
            quantity=float(row["quantity"]),
            unit=row["unit"],
            grade=row["grade"],
            expected_harvest_date=harvest,
            asking_price_cents=row["asking_price_cents"],
            status=row["status"],
            created_at=created,
        )

    _ITEM_SELECT = """
        SELECT i.id, i.plot_id, p.name AS plot_name, i.produce_type_id, t.name AS produce_type_name,
               i.quantity, i.unit::text, i.grade::text, i.expected_harvest_date,
               i.asking_price_cents, i.status::text, i.created_at, i.farmer_id, i.deleted_at
        FROM inventory_items i
        JOIN plots p ON p.id = i.plot_id
        JOIN produce_types t ON t.id = i.produce_type_id
    """

    def list_inventory(self, principal: Principal, produce_type_id: str | None, status: str | None, page: int, page_size: int):
        vis, params = self._can_see_sql(principal)
        where = [vis]
        if produce_type_id:
            where.append("i.produce_type_id = %s")
            params.append(produce_type_id)
        if status:
            where.append("i.status = %s")
            params.append(status)
        sql = f"{self._ITEM_SELECT} WHERE {' AND '.join(where)} ORDER BY i.created_at DESC"
        with self._conn() as conn:
            rows = conn.execute(sql, params).fetchall()
        total = len(rows)
        start = (page - 1) * page_size
        return [self._item_from_row(r) for r in rows[start : start + page_size]], total

    def get_inventory(self, principal: Principal, item_id: str) -> InventoryItemOut:
        vis, params = self._can_see_sql(principal)
        with self._conn() as conn:
            row = conn.execute(
                f"{self._ITEM_SELECT} WHERE i.id = %s AND {vis}",
                [item_id, *params],
            ).fetchone()
        if not row:
            raise ApiError(404, "Inventory item not found")
        return self._item_from_row(row)

    def create_inventory(self, principal: Principal, data) -> InventoryItemOut:
        if principal.role != "farmer":
            raise ApiError(403, "You do not have permission to do that.")
        with self._conn() as conn:
            plot = conn.execute(
                "SELECT id, farmer_id FROM plots WHERE id = %s",
                (data.plot_id,),
            ).fetchone()
            if not plot or str(plot["farmer_id"]) != principal.id:
                raise ApiError(403, "You can only add inventory to your own plots")
            if not conn.execute("SELECT 1 FROM produce_types WHERE id = %s", (data.produce_type_id,)).fetchone():
                raise ApiError(422, "Unknown produce type")
            item_id = str(uuid4())
            try:
                conn.execute(
                    """
                    INSERT INTO inventory_items (
                        id, farmer_id, plot_id, produce_type_id, quantity, unit, grade,
                        expected_harvest_date, asking_price_cents, status
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'available')
                    """,
                    (
                        item_id,
                        principal.id,
                        data.plot_id,
                        data.produce_type_id,
                        data.quantity,
                        data.unit,
                        data.grade,
                        data.expected_harvest_date,
                        data.asking_price_cents,
                    ),
                )
                conn.commit()
            except psycopg.errors.CheckViolation as exc:
                conn.rollback()
                raise ApiError(422, "Validation failed") from exc
        return self.get_inventory(principal, item_id)

    def update_inventory(self, principal: Principal, item_id: str, data) -> InventoryItemOut:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT id, farmer_id, status::text, deleted_at FROM inventory_items WHERE id = %s",
                (item_id,),
            ).fetchone()
            if not row or row["deleted_at"]:
                raise ApiError(404, "Inventory item not found")
            if principal.role != "admin" and str(row["farmer_id"]) != principal.id:
                raise ApiError(404, "Inventory item not found")
            if row["status"] == "sold":
                raise ApiError(409, "Sold inventory cannot be edited")
            try:
                conn.execute(
                    """
                    UPDATE inventory_items SET
                        plot_id = %s, produce_type_id = %s, quantity = %s, unit = %s,
                        grade = %s, expected_harvest_date = %s, asking_price_cents = %s
                    WHERE id = %s
                    """,
                    (
                        data.plot_id,
                        data.produce_type_id,
                        data.quantity,
                        data.unit,
                        data.grade,
                        data.expected_harvest_date,
                        data.asking_price_cents,
                        item_id,
                    ),
                )
                conn.commit()
            except psycopg.errors.RaiseException as exc:
                conn.rollback()
                raise ApiError(409, "Sold inventory cannot be edited") from exc
        return self.get_inventory(principal, item_id)

    def delete_inventory(self, principal: Principal, item_id: str) -> None:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT farmer_id, status::text, deleted_at FROM inventory_items WHERE id = %s",
                (item_id,),
            ).fetchone()
            if not row or row["deleted_at"]:
                raise ApiError(404, "Inventory item not found")
            if principal.role != "admin" and str(row["farmer_id"]) != principal.id:
                raise ApiError(404, "Inventory item not found")
            if row["status"] == "sold":
                raise ApiError(409, "Sold inventory cannot be deleted")
            conn.execute("UPDATE inventory_items SET deleted_at = now() WHERE id = %s", (item_id,))
            conn.commit()
