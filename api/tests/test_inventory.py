from app import ids
from tests.conftest import farmer_header


def _payload(**overrides):
    body = {
        "plot_id": ids.PLOT_MARY_HOME,
        "produce_type_id": ids.PT_MAIZE,
        "quantity": 4,
        "unit": "kg",
        "grade": "A",
        "expected_harvest_date": "2026-12-01",
        "asking_price_cents": 2500,
    }
    body.update(overrides)
    return body


def test_negative_quantity_is_rejected(client):
    response = client.post("/inventory", headers=farmer_header(), json=_payload(quantity=-3))
    assert response.status_code == 422
    assert "error" in response.json()


def test_zero_quantity_is_rejected(client):
    response = client.post("/inventory", headers=farmer_header(), json=_payload(quantity=0))
    assert response.status_code == 422


def test_farmer_can_create_inventory(client):
    response = client.post("/inventory", headers=farmer_header(), json=_payload())
    assert response.status_code == 201
    assert response.json()["quantity"] == 4
    assert response.json()["status"] == "available"


def test_sold_item_cannot_be_edited(client):
    response = client.patch(
        f"/inventory/{ids.INV_MARY_TOMATO_SOLD}",
        headers=farmer_header(),
        json=_payload(plot_id=ids.PLOT_MARY_RIVER, produce_type_id=ids.PT_TOMATO, quantity=9),
    )
    assert response.status_code == 409


def test_sold_item_cannot_be_deleted(client):
    response = client.delete(f"/inventory/{ids.INV_MARY_TOMATO_SOLD}", headers=farmer_header())
    assert response.status_code == 409


def test_login_then_list_own_inventory(client):
    login = client.post(
        "/auth/login",
        json={"identifier": "254712345678", "password": "Farmer123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    listed = client.get("/inventory", headers={"Authorization": f"Bearer {token}"})
    assert listed.status_code == 200
    assert listed.json()["total"] >= 2
    assert all(item["plot_name"] for item in listed.json()["items"])
