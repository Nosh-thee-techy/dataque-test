from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from uuid import uuid4

from .. import ids
from ..errors import ApiError
from ..schemas import FarmerMe, InventoryItemOut, PlotOut, Principal
from ..security import hash_password, hash_refresh_token, verify_password


@dataclass
class UserRec:
    id: str
    email: str
    password_hash: str
    role: str
    phone: str | None = None


@dataclass
class FarmerRec:
    id: str
    full_name: str
    national_id: str
    phone: str
    email: str
    status: str = "active"


@dataclass
class PlotRec:
    id: str
    farmer_id: str
    name: str
    ward_id: str


@dataclass
class InvRec:
    id: str
    farmer_id: str
    plot_id: str
    produce_type_id: str
    quantity: float
    unit: str
    grade: str
    expected_harvest_date: date
    asking_price_cents: int
    status: str
    created_at: datetime
    deleted_at: datetime | None = None


@dataclass
class RefreshRec:
    token_hash: str
    user_id: str
    expires_at: datetime
    revoked: bool = False


@dataclass
class MemoryStore:
    users: dict[str, UserRec] = field(default_factory=dict)
    farmers: dict[str, FarmerRec] = field(default_factory=dict)
    plots: dict[str, PlotRec] = field(default_factory=dict)
    inventory: dict[str, InvRec] = field(default_factory=dict)
    officer_wards: dict[str, set[str]] = field(default_factory=dict)
    refresh: dict[str, RefreshRec] = field(default_factory=dict)
    counties: list[dict] = field(default_factory=list)
    sub_counties: list[dict] = field(default_factory=list)
    wards: list[dict] = field(default_factory=list)
    produce_types: list[dict] = field(default_factory=list)

    def seed_demo(self) -> None:
        farmer_pw = hash_password("Farmer123!")
        officer_pw = hash_password("Officer123!")
        admin_pw = hash_password("Admin123!")
        self.counties = [
            {"id": ids.COUNTY_NAIROBI, "name": "Nairobi"},
            {"id": ids.COUNTY_KIAMBU, "name": "Kiambu"},
            {"id": ids.COUNTY_NAKURU, "name": "Nakuru"},
        ]
        self.sub_counties = [
            {"id": ids.SUB_WESTLANDS, "name": "Westlands", "county_id": ids.COUNTY_NAIROBI},
            {"id": ids.SUB_KIAMBU_TOWN, "name": "Kiambu Town", "county_id": ids.COUNTY_KIAMBU},
            {"id": ids.SUB_NAIVASHA, "name": "Naivasha", "county_id": ids.COUNTY_NAKURU},
        ]
        self.wards = [
            {"id": ids.WARD_KITISURU, "name": "Kitisuru", "sub_county_id": ids.SUB_WESTLANDS},
            {"id": ids.WARD_TOWNSHIP, "name": "Township", "sub_county_id": ids.SUB_KIAMBU_TOWN},
            {"id": ids.WARD_VIWANDANI, "name": "Viwandani", "sub_county_id": ids.SUB_NAIVASHA},
        ]
        self.produce_types = [
            {"id": ids.PT_MAIZE, "name": "Maize"},
            {"id": ids.PT_BEANS, "name": "Beans"},
            {"id": ids.PT_TOMATO, "name": "Tomato"},
            {"id": ids.PT_POTATO, "name": "Potato"},
            {"id": ids.PT_AVOCADO, "name": "Avocado"},
        ]

        def add_farmer(fid, name, nid, phone, email, status="active"):
            self.users[fid] = UserRec(fid, email, farmer_pw, "farmer", phone)
            self.farmers[fid] = FarmerRec(fid, name, nid, phone, email, status)

        add_farmer(ids.FARMER_MARY, "Mary Wanjiku", "23456789", "254712345678", "254712345678@farmers.coop")
        add_farmer(ids.FARMER_JOHN, "John Kamau", "34567890", "254712345679", "254712345679@farmers.coop")
        add_farmer(ids.FARMER_AISHA, "Aisha Mohamed", "45678901", "254723456789", "254723456789@farmers.coop")
        add_farmer(ids.FARMER_PETER, "Peter Otieno", "56789012", "254734567890", "254734567890@farmers.coop", "inactive")
        add_farmer(ids.FARMER_GRACE, "Grace Chebet", "67890123", "254745678901", "254745678901@farmers.coop")

        self.users[ids.OFFICER_KITISURU] = UserRec(
            ids.OFFICER_KITISURU, "254700000001@officers.coop", officer_pw, "officer", "254700000001"
        )
        self.users[ids.OFFICER_TOWNSHIP] = UserRec(
            ids.OFFICER_TOWNSHIP, "254700000002@officers.coop", officer_pw, "officer", "254700000002"
        )
        self.users[ids.ADMIN] = UserRec(ids.ADMIN, "admin@coop.ke", admin_pw, "admin")
        self.officer_wards[ids.OFFICER_KITISURU] = {ids.WARD_KITISURU}
        self.officer_wards[ids.OFFICER_TOWNSHIP] = {ids.WARD_TOWNSHIP}

        self.plots = {
            ids.PLOT_MARY_HOME: PlotRec(ids.PLOT_MARY_HOME, ids.FARMER_MARY, "Home plot", ids.WARD_KITISURU),
            ids.PLOT_MARY_RIVER: PlotRec(ids.PLOT_MARY_RIVER, ids.FARMER_MARY, "River plot", ids.WARD_TOWNSHIP),
            ids.PLOT_JOHN: PlotRec(ids.PLOT_JOHN, ids.FARMER_JOHN, "Home plot", ids.WARD_KITISURU),
            ids.PLOT_AISHA: PlotRec(ids.PLOT_AISHA, ids.FARMER_AISHA, "Home plot", ids.WARD_TOWNSHIP),
            ids.PLOT_PETER: PlotRec(ids.PLOT_PETER, ids.FARMER_PETER, "Home plot", ids.WARD_VIWANDANI),
            ids.PLOT_GRACE: PlotRec(ids.PLOT_GRACE, ids.FARMER_GRACE, "Home plot", ids.WARD_TOWNSHIP),
        }

        now = datetime.now(timezone.utc)
        def inv(iid, farmer, plot, produce, qty, unit, grade, day, cents, status="available"):
            self.inventory[iid] = InvRec(
                iid, farmer, plot, produce, qty, unit, grade, date.fromisoformat(day), cents, status, now
            )

        inv(ids.INV_MARY_MAIZE, ids.FARMER_MARY, ids.PLOT_MARY_HOME, ids.PT_MAIZE, 12, "bag", "A", "2026-11-20", 450000)
        inv("f1000000-0000-0000-0000-000000000002", ids.FARMER_MARY, ids.PLOT_MARY_HOME, ids.PT_BEANS, 40, "kg", "B", "2026-11-12", 18000)
        inv(ids.INV_MARY_TOMATO_SOLD, ids.FARMER_MARY, ids.PLOT_MARY_RIVER, ids.PT_TOMATO, 8, "crate", "A", "2026-11-08", 320000, "sold")
        inv(ids.INV_JOHN_POTATO, ids.FARMER_JOHN, ids.PLOT_JOHN, ids.PT_POTATO, 25, "bag", "C", "2026-11-18", 210000)
        inv("f1000000-0000-0000-0000-000000000005", ids.FARMER_JOHN, ids.PLOT_JOHN, ids.PT_AVOCADO, 100, "kg", "A", "2026-11-25", 900000)
        inv("f1000000-0000-0000-0000-000000000006", ids.FARMER_AISHA, ids.PLOT_AISHA, ids.PT_MAIZE, 6, "bag", "B", "2026-11-14", 240000)
        inv("f1000000-0000-0000-0000-000000000007", ids.FARMER_AISHA, ids.PLOT_AISHA, ids.PT_BEANS, 15, "kg", "A", "2026-11-16", 12000, "sold")
        inv("f1000000-0000-0000-0000-000000000008", ids.FARMER_PETER, ids.PLOT_PETER, ids.PT_TOMATO, 3, "crate", "B", "2026-11-11", 90000)
        inv("f1000000-0000-0000-0000-000000000009", ids.FARMER_GRACE, ids.PLOT_GRACE, ids.PT_POTATO, 10, "bag", "A", "2026-11-22", 150000)
        inv("f1000000-0000-0000-0000-00000000000a", ids.FARMER_GRACE, ids.PLOT_GRACE, ids.PT_AVOCADO, 50, "kg", "B", "2026-11-19", 400000)

    def principal(self, user_id: str) -> Principal:
        user = self.users.get(user_id)
        if not user:
            raise ApiError(401, "Invalid token")
        return Principal(id=user.id, role=user.role, email=user.email, phone=user.phone)

    def authenticate(self, identifier: str, password: str) -> UserRec:
        ident = identifier.strip().lower()
        user = next(
            (
                u
                for u in self.users.values()
                if u.email.lower() == ident or (u.phone and u.phone == identifier.strip())
            ),
            None,
        )
        if not user or not verify_password(password, user.password_hash):
            raise ApiError(401, "Invalid phone/email or password")
        return user

    def register_farmer(self, data) -> UserRec:
        if any(f.phone == data.phone for f in self.farmers.values()):
            raise ApiError(409, "A farmer with this phone already exists")
        if any(f.national_id == data.national_id for f in self.farmers.values()):
            raise ApiError(409, "A farmer with this national ID already exists")
        if not any(w["id"] == data.ward_id for w in self.wards):
            raise ApiError(422, "Select a valid ward", {"ward_id": "Select a valid ward"})
        user_id = str(uuid4())
        email = f"{data.phone}@farmers.coop"
        user = UserRec(user_id, email, hash_password(data.password), "farmer", data.phone)
        self.users[user_id] = user
        try:
            self.farmers[user_id] = FarmerRec(
                user_id, data.full_name, data.national_id, data.phone, email, "active"
            )
            plot_id = str(uuid4())
            self.plots[plot_id] = PlotRec(plot_id, user_id, data.plot_name or "Home plot", data.ward_id)
        except Exception:
            self.users.pop(user_id, None)
            self.farmers.pop(user_id, None)
            raise
        return user

    def save_refresh(self, user_id: str, raw_token: str, ttl_seconds: int) -> None:
        self.refresh[hash_refresh_token(raw_token)] = RefreshRec(
            hash_refresh_token(raw_token),
            user_id,
            datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds),
        )

    def rotate_refresh(self, raw_token: str, ttl_seconds: int) -> UserRec:
        rec = self.refresh.get(hash_refresh_token(raw_token))
        if not rec or rec.revoked or rec.expires_at < datetime.now(timezone.utc):
            raise ApiError(401, "Refresh token invalid")
        rec.revoked = True
        user = self.users[rec.user_id]
        return user

    def revoke_refresh_for_user(self, user_id: str) -> None:
        for rec in self.refresh.values():
            if rec.user_id == user_id:
                rec.revoked = True

    def _location_names(self, ward_id: str) -> tuple[str, str, str]:
        ward = next(w for w in self.wards if w["id"] == ward_id)
        sub = next(s for s in self.sub_counties if s["id"] == ward["sub_county_id"])
        county = next(c for c in self.counties if c["id"] == sub["county_id"])
        return ward["name"], sub["name"], county["name"]

    def farmer_me(self, user_id: str) -> FarmerMe:
        farmer = self.farmers.get(user_id)
        if not farmer:
            raise ApiError(403, "You do not have permission to do that.")
        plots = []
        for plot in self.plots.values():
            if plot.farmer_id != user_id:
                continue
            ward_name, sub_name, county_name = self._location_names(plot.ward_id)
            plots.append(
                PlotOut(
                    id=plot.id,
                    name=plot.name,
                    ward_id=plot.ward_id,
                    ward_name=ward_name,
                    sub_county_name=sub_name,
                    county_name=county_name,
                )
            )
        return FarmerMe(
            id=farmer.id,
            full_name=farmer.full_name,
            national_id=farmer.national_id,
            phone=farmer.phone,
            email=farmer.email,
            status=farmer.status,
            plots=plots,
        )

    def patch_farmer_me(self, user_id: str, patch) -> FarmerMe:
        farmer = self.farmers.get(user_id)
        if not farmer:
            raise ApiError(403, "You do not have permission to do that.")
        if patch.full_name:
            farmer.full_name = patch.full_name.strip()
        if patch.phone:
            if any(f.phone == patch.phone and f.id != user_id for f in self.farmers.values()):
                raise ApiError(409, "A farmer with this phone already exists")
            farmer.phone = patch.phone
            self.users[user_id].phone = patch.phone
        if patch.plots is not None:
            for plot_in in patch.plots:
                name = plot_in.get("name") or "Plot"
                ward_id = plot_in.get("ward_id")
                if not ward_id or not any(w["id"] == ward_id for w in self.wards):
                    raise ApiError(422, "Select a valid ward")
                plot_id = str(uuid4())
                self.plots[plot_id] = PlotRec(plot_id, user_id, name, ward_id)
        return self.farmer_me(user_id)

    def _visible_farmer_ids(self, principal: Principal, ward_id: str | None) -> list[str]:
        if principal.role == "admin":
            ids_ = list(self.farmers)
        elif principal.role == "officer":
            covered = self.officer_wards.get(principal.id, set())
            ids_ = [
                p.farmer_id
                for p in self.plots.values()
                if p.ward_id in covered
            ]
            ids_ = list(dict.fromkeys(ids_))
        else:
            raise ApiError(403, "You do not have permission to do that.")
        if ward_id:
            if principal.role == "officer" and ward_id not in self.officer_wards.get(principal.id, set()):
                raise ApiError(403, "You do not have permission to do that.")
            ids_ = [fid for fid in ids_ if any(p.farmer_id == fid and p.ward_id == ward_id for p in self.plots.values())]
        return ids_

    def list_farmers(self, principal: Principal, ward_id: str | None, status: str | None, page: int, page_size: int):
        farmer_ids = self._visible_farmer_ids(principal, ward_id)
        rows = [self.farmers[fid] for fid in farmer_ids if fid in self.farmers]
        if status:
            rows = [f for f in rows if f.status == status]
        total = len(rows)
        start = (page - 1) * page_size
        page_rows = rows[start : start + page_size]
        items = []
        for farmer in page_rows:
            ward_names = []
            for plot in self.plots.values():
                if plot.farmer_id == farmer.id:
                    ward_names.append(self._location_names(plot.ward_id)[0])
            items.append(
                {
                    "id": farmer.id,
                    "full_name": farmer.full_name,
                    "phone": farmer.phone,
                    "status": farmer.status,
                    "ward_names": list(dict.fromkeys(ward_names)),
                }
            )
        return items, total

    def _item_out(self, rec: InvRec) -> InventoryItemOut:
        plot = self.plots[rec.plot_id]
        produce = next(p for p in self.produce_types if p["id"] == rec.produce_type_id)
        return InventoryItemOut(
            id=rec.id,
            plot_id=rec.plot_id,
            plot_name=plot.name,
            produce_type_id=rec.produce_type_id,
            produce_type_name=produce["name"],
            quantity=rec.quantity,
            unit=rec.unit,
            grade=rec.grade,
            expected_harvest_date=rec.expected_harvest_date,
            asking_price_cents=rec.asking_price_cents,
            status=rec.status,
            created_at=rec.created_at,
        )

    def _can_see_item(self, principal: Principal, rec: InvRec) -> bool:
        if rec.deleted_at:
            return False
        if principal.role == "admin" or rec.farmer_id == principal.id:
            return True
        if principal.role == "officer":
            plot = self.plots.get(rec.plot_id)
            return bool(plot and plot.ward_id in self.officer_wards.get(principal.id, set()))
        return False

    def list_inventory(self, principal: Principal, produce_type_id: str | None, status: str | None, page: int, page_size: int):
        rows = [r for r in self.inventory.values() if self._can_see_item(principal, r)]
        if produce_type_id:
            rows = [r for r in rows if r.produce_type_id == produce_type_id]
        if status:
            rows = [r for r in rows if r.status == status]
        rows.sort(key=lambda r: r.created_at, reverse=True)
        total = len(rows)
        start = (page - 1) * page_size
        return [self._item_out(r) for r in rows[start : start + page_size]], total

    def get_inventory(self, principal: Principal, item_id: str) -> InventoryItemOut:
        rec = self.inventory.get(item_id)
        if not rec or not self._can_see_item(principal, rec):
            raise ApiError(404, "Inventory item not found")
        return self._item_out(rec)

    def create_inventory(self, principal: Principal, data) -> InventoryItemOut:
        if principal.role != "farmer":
            raise ApiError(403, "You do not have permission to do that.")
        plot = self.plots.get(data.plot_id)
        if not plot or plot.farmer_id != principal.id:
            raise ApiError(403, "You can only add inventory to your own plots")
        if not any(p["id"] == data.produce_type_id for p in self.produce_types):
            raise ApiError(422, "Unknown produce type")
        rec = InvRec(
            id=str(uuid4()),
            farmer_id=principal.id,
            plot_id=data.plot_id,
            produce_type_id=data.produce_type_id,
            quantity=data.quantity,
            unit=data.unit,
            grade=data.grade,
            expected_harvest_date=data.expected_harvest_date,
            asking_price_cents=data.asking_price_cents,
            status="available",
            created_at=datetime.now(timezone.utc),
        )
        self.inventory[rec.id] = rec
        return self._item_out(rec)

    def update_inventory(self, principal: Principal, item_id: str, data) -> InventoryItemOut:
        rec = self.inventory.get(item_id)
        if not rec or rec.deleted_at:
            raise ApiError(404, "Inventory item not found")
        if principal.role != "admin" and rec.farmer_id != principal.id:
            raise ApiError(404, "Inventory item not found")
        if rec.status == "sold":
            raise ApiError(409, "Sold inventory cannot be edited")
        payload = data.model_dump(exclude_unset=True) if hasattr(data, "model_dump") else dict(data)
        if "plot_id" in payload:
            plot = self.plots.get(payload["plot_id"])
            if not plot or (principal.role != "admin" and plot.farmer_id != principal.id):
                raise ApiError(403, "You can only add inventory to your own plots")
            rec.plot_id = payload["plot_id"]
            rec.farmer_id = plot.farmer_id
        for key in ("produce_type_id", "quantity", "unit", "grade", "expected_harvest_date", "asking_price_cents"):
            if key in payload and payload[key] is not None:
                setattr(rec, key, payload[key])
        return self._item_out(rec)

    def delete_inventory(self, principal: Principal, item_id: str) -> None:
        rec = self.inventory.get(item_id)
        if not rec or rec.deleted_at:
            raise ApiError(404, "Inventory item not found")
        if principal.role != "admin" and rec.farmer_id != principal.id:
            raise ApiError(404, "Inventory item not found")
        if rec.status == "sold":
            raise ApiError(409, "Sold inventory cannot be deleted")
        rec.deleted_at = datetime.now(timezone.utc)
