from typing import Annotated

from fastapi import Depends, Header

from .config import settings
from .errors import ApiError
from .schemas import Principal
from .security import verify_access_token
from .store.memory import MemoryStore
from .store.postgres import PostgresStore

_store: MemoryStore | PostgresStore | None = None


def get_store() -> MemoryStore | PostgresStore:
    global _store
    if _store is None:
        if settings.database_url:
            _store = PostgresStore(settings.database_url)
        else:
            _store = MemoryStore()
            _store.seed_demo()
    return _store


def reset_store() -> MemoryStore | PostgresStore:
    global _store
    _store = None
    return get_store()


def get_optional_token(authorization: Annotated[str | None, Header()] = None) -> str | None:
    if not authorization:
        return None
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise ApiError(401, "Invalid token")
    return parts[1]


def get_current_user(
    token: Annotated[str | None, Depends(get_optional_token)],
    store: Annotated[MemoryStore | PostgresStore, Depends(get_store)],
) -> Principal:
    if not token:
        raise ApiError(401, "Missing token")
    payload = verify_access_token(token)
    return store.principal(payload["sub"])


def require_roles(*roles: str):
    def checker(user: Annotated[Principal, Depends(get_current_user)]) -> Principal:
        if user.role not in roles:
            raise ApiError(403, "You do not have permission to do that.")
        return user

    return checker
