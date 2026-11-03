from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_current_user, get_store, require_roles
from ..errors import ApiError
from ..schemas import FarmerMe, FarmerPatch, PaginatedFarmers, Principal
from ..store.memory import MemoryStore

router = APIRouter(prefix="/farmers", tags=["farmers"])


@router.get("/me", response_model=FarmerMe)
def me(
    user: Annotated[Principal, Depends(require_roles("farmer"))],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    return store.farmer_me(user.id)


@router.patch("/me", response_model=FarmerMe)
def patch_me(
    body: FarmerPatch,
    user: Annotated[Principal, Depends(require_roles("farmer"))],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    extras = set(body.model_extra or {})
    if extras & {"status", "role"}:
        raise ApiError(403, "You cannot change status or role")
    return store.patch_farmer_me(user.id, body)


@router.get("", response_model=PaginatedFarmers)
def list_farmers(
    user: Annotated[Principal, Depends(require_roles("officer", "admin"))],
    store: Annotated[MemoryStore, Depends(get_store)],
    ward: str | None = None,
    status: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
):
    items, total = store.list_farmers(user, ward, status, page, page_size)
    return PaginatedFarmers(items=items, page=page, page_size=page_size, total=total)


@router.get("/{farmer_id}")
def get_farmer(
    farmer_id: str,
    _user: Annotated[Principal, Depends(get_current_user)],
):
    # Do not leak whether the id exists.
    raise ApiError(404, "Not found")
