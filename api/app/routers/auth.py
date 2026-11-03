from typing import Annotated

from fastapi import APIRouter, Depends

from ..config import settings
from ..deps import get_current_user, get_store
from ..schemas import LoginRequest, Principal, RefreshRequest, RegisterRequest, TokenResponse
from ..security import create_access_token, new_refresh_token
from ..store.memory import MemoryStore

router = APIRouter(prefix="/auth", tags=["auth"])


def _issue(store: MemoryStore, user_id: str) -> TokenResponse:
    access = create_access_token(user_id)
    refresh = new_refresh_token()
    store.save_refresh(user_id, refresh, settings.refresh_ttl_seconds)
    return TokenResponse(
        access_token=access,
        refresh_token=refresh,
        expires_in=settings.access_ttl_seconds,
    )


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(body: RegisterRequest, store: Annotated[MemoryStore, Depends(get_store)]):
    user = store.register_farmer(body)
    return _issue(store, user.id)


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, store: Annotated[MemoryStore, Depends(get_store)]):
    user = store.authenticate(body.identifier, body.password)
    return _issue(store, user.id)


@router.post("/refresh", response_model=TokenResponse)
def refresh(body: RefreshRequest, store: Annotated[MemoryStore, Depends(get_store)]):
    user = store.rotate_refresh(body.refresh_token, settings.refresh_ttl_seconds)
    return _issue(store, user.id)


@router.post("/logout", status_code=204)
def logout(
    user: Annotated[Principal, Depends(get_current_user)],
    store: Annotated[MemoryStore, Depends(get_store)],
):
    store.revoke_refresh_for_user(user.id)
