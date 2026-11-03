from typing import Annotated

from fastapi import APIRouter, Depends, Query

from ..deps import get_current_user, get_store, require_roles
from ..schemas import InventoryItemOut, InventoryWrite, PaginatedInventory, Principal
from ..store.memory import MemoryStore

router = APIRouter(prefix="/inventory", tags=["inventory"])


@router.get("", response_model=PaginatedInventory)
def list_inventory(
    user: Annotated[Principal, Depends(require_roles("farmer", "officer", "admin"))],
    store: Annotated[MemoryStore, Depends(get_store)],
    produce_type_id: str | None = None,
    status: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
):
    items, total = store.list_inventory(user, produce_type_id, status, page, page_size)
    return PaginatedInventory(items=items, page=page, page_size=page_size, total=total)


@router.post("", response_model=InventoryItemOut, status_code=201)
def create_inventory(
    body: InventoryWrite,
    user: Annotated[Principal, Depends(require_roles("farmer"))],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    return store.create_inventory(user, body)


@router.get("/{item_id}", response_model=InventoryItemOut)
def get_inventory(
    item_id: str,
    user: Annotated[Principal, Depends(get_current_user)],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    return store.get_inventory(user, item_id)


@router.patch("/{item_id}", response_model=InventoryItemOut)
def patch_inventory(
    item_id: str,
    body: InventoryWrite,
    user: Annotated[Principal, Depends(require_roles("farmer", "admin"))],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    return store.update_inventory(user, item_id, body)


@router.delete("/{item_id}", status_code=204)
def delete_inventory(
    item_id: str,
    user: Annotated[Principal, Depends(require_roles("farmer", "admin"))],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    store.delete_inventory(user, item_id)
