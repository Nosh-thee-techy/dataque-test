from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

PHONE = r"^2547[0-9]{8}$"
NATIONAL_ID = r"^[0-9]{7,8}$"
Role = Literal["farmer", "officer", "admin"]
FarmerStatus = Literal["active", "inactive"]
InventoryStatus = Literal["available", "sold"]
Unit = Literal["kg", "bag", "crate"]
Grade = Literal["A", "B", "C"]


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=1)
    national_id: str
    phone: str
    password: str = Field(min_length=8)
    ward_id: str
    plot_name: str | None = None

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Full name is required")
        return cleaned

    @field_validator("national_id")
    @classmethod
    def check_national_id(cls, value: str) -> str:
        value = value.strip()
        if not __import__("re").fullmatch(NATIONAL_ID, value):
            raise ValueError("National ID must be 7 or 8 digits")
        return value

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value: str) -> str:
        value = value.strip()
        if not __import__("re").fullmatch(PHONE, value):
            raise ValueError("Use 2547XXXXXXXX")
        return value


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=1)
    password: str = Field(min_length=1)


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int


class PlotOut(BaseModel):
    id: str
    name: str
    ward_id: str
    ward_name: str
    sub_county_name: str
    county_name: str


class FarmerMe(BaseModel):
    id: str
    full_name: str
    national_id: str
    phone: str
    email: str
    status: FarmerStatus
    plots: list[PlotOut]


class FarmerListItem(BaseModel):
    id: str
    full_name: str
    phone: str
    status: FarmerStatus
    ward_names: list[str]


class FarmerPatch(BaseModel):
    model_config = ConfigDict(extra="allow")

    full_name: str | None = None
    phone: str | None = None
    plots: list[dict] | None = None

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not __import__("re").fullmatch(PHONE, value):
            raise ValueError("Use 2547XXXXXXXX")
        return value


class InventoryWrite(BaseModel):
    plot_id: str
    produce_type_id: str
    quantity: float
    unit: Unit
    grade: Grade
    expected_harvest_date: date
    asking_price_cents: int

    @field_validator("quantity")
    @classmethod
    def quantity_positive(cls, value: float) -> float:
        if value <= 0:
            raise ValueError("Quantity must be greater than zero")
        return value

    @field_validator("asking_price_cents")
    @classmethod
    def price_positive(cls, value: int) -> int:
        if value <= 0:
            raise ValueError("Price must be greater than zero")
        return value


class InventoryItemOut(BaseModel):
    id: str
    plot_id: str
    plot_name: str
    produce_type_id: str
    produce_type_name: str
    quantity: float
    unit: Unit
    grade: Grade
    expected_harvest_date: date
    asking_price_cents: int
    status: InventoryStatus
    created_at: datetime


class PaginatedInventory(BaseModel):
    items: list[InventoryItemOut]
    page: int
    page_size: int
    total: int


class PaginatedFarmers(BaseModel):
    items: list[FarmerListItem]
    page: int
    page_size: int
    total: int


class CountyOut(BaseModel):
    id: str
    name: str


class SubCountyOut(BaseModel):
    id: str
    name: str
    county_id: str


class WardOut(BaseModel):
    id: str
    name: str
    sub_county_id: str


class ProduceTypeOut(BaseModel):
    id: str
    name: str


class Principal(BaseModel):
    id: str
    role: Role
    email: str
    phone: str | None = None
