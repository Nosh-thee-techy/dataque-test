from app import ids
from tests.conftest import expired_token, farmer_header, tampered_token


def test_missing_token_is_401(client):
    response = client.get("/farmers/me")
    assert response.status_code == 401
    assert "error" in response.json()


def test_expired_token_is_401(client):
    response = client.get(
        "/farmers/me",
        headers={"Authorization": f"Bearer {expired_token()}"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["message"] == "Token expired"


def test_tampered_token_is_401(client):
    response = client.get(
        "/farmers/me",
        headers={"Authorization": f"Bearer {tampered_token()}"},
    )
    assert response.status_code == 401


def test_wrong_audience_is_401(client):
    import jwt
    from app.config import settings

    token = jwt.encode(
        {"sub": ids.FARMER_MARY, "iss": settings.jwt_iss, "aud": "someone-else", "exp": 9999999999},
        settings.jwt_secret,
        algorithm="HS256",
    )
    response = client.get("/farmers/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_valid_farmer_can_read_self(client):
    response = client.get("/farmers/me", headers=farmer_header())
    assert response.status_code == 200
    assert response.json()["phone"] == "254712345678"
