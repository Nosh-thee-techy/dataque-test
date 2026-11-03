import jwt
import pytest
from fastapi.testclient import TestClient

from app import ids
from app.config import settings
from app.deps import reset_store
from app.main import app
from app.security import create_access_token


@pytest.fixture
def client(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    from app.config import settings

    settings.database_url = None
    reset_store()
    with TestClient(app) as test_client:
        yield test_client


def auth_header(user_id: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


def farmer_header() -> dict[str, str]:
    return auth_header(ids.FARMER_MARY)


def other_farmer_header() -> dict[str, str]:
    return auth_header(ids.FARMER_JOHN)


def officer_kitisuru_header() -> dict[str, str]:
    return auth_header(ids.OFFICER_KITISURU)


def officer_township_header() -> dict[str, str]:
    return auth_header(ids.OFFICER_TOWNSHIP)


def expired_token(user_id: str = ids.FARMER_MARY) -> str:
    return jwt.encode(
        {
            "sub": user_id,
            "iss": settings.jwt_iss,
            "aud": settings.jwt_aud,
            "exp": 1,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )


def tampered_token() -> str:
    token = create_access_token(ids.FARMER_MARY)
    return token[:-4] + "abcd"
