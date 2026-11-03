from app import ids
from tests.conftest import (
    farmer_header,
    officer_kitisuru_header,
    officer_township_header,
    other_farmer_header,
)


def test_farmer_cannot_read_another_farmers_inventory(client):
    response = client.get(f"/inventory/{ids.INV_JOHN_POTATO}", headers=farmer_header())
    assert response.status_code == 404
    assert "error" in response.json()


def test_farmer_id_lookup_does_not_leak_existence(client):
    response = client.get(f"/farmers/{ids.FARMER_JOHN}", headers=farmer_header())
    assert response.status_code == 404
    missing = client.get("/farmers/00000000-0000-0000-0000-000000000000", headers=farmer_header())
    assert missing.status_code == 404
    assert missing.json() == response.json()


def test_officer_outside_ward_cannot_see_that_inventory(client):
    # Township officer must not see John's Kitisuru potato.
    hidden = client.get("/inventory", headers=officer_township_header())
    assert hidden.status_code == 200
    ids_visible = {item["id"] for item in hidden.json()["items"]}
    assert ids.INV_JOHN_POTATO not in ids_visible

    denied = client.get(f"/inventory/{ids.INV_JOHN_POTATO}", headers=officer_township_header())
    assert denied.status_code == 404


def test_officer_in_ward_can_read(client):
    response = client.get("/inventory", headers=officer_kitisuru_header())
    assert response.status_code == 200
    ids_visible = {item["id"] for item in response.json()["items"]}
    assert ids.INV_JOHN_POTATO in ids_visible
    assert ids.INV_MARY_MAIZE in ids_visible


def test_officer_cannot_write_inventory(client):
    response = client.post(
        "/inventory",
        headers=officer_kitisuru_header(),
        json={
            "plot_id": ids.PLOT_JOHN,
            "produce_type_id": ids.PT_MAIZE,
            "quantity": 1,
            "unit": "kg",
            "grade": "A",
            "expected_harvest_date": "2026-12-01",
            "asking_price_cents": 100,
        },
    )
    assert response.status_code == 403


def test_farmer_cannot_change_status_or_role(client):
    response = client.patch(
        "/farmers/me",
        headers=farmer_header(),
        json={"status": "inactive", "role": "admin"},
    )
    assert response.status_code == 403


def test_other_farmer_list_is_forbidden(client):
    response = client.get("/farmers", headers=other_farmer_header())
    assert response.status_code == 403
