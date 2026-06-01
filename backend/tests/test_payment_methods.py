"""Tests for payment method endpoints."""
import pytest

from tests.conftest import auth_headers, login_user, register_user

CARD_PAYLOAD = {
    "method_type": "tarjeta",
    "alias": "Mi Visa",
    "institution": "BBVA",
    "currency": "MXN",
    "identifier": "4111111111111111",
}


def setup_user_with_token(client, email="pm@example.com"):
    register_user(client, email=email)
    token = login_user(client, email=email)
    return auth_headers(token)


class TestCreatePaymentMethod:
    def test_create_success(self, client):
        headers = setup_user_with_token(client, "create1@example.com")
        resp = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers)
        assert resp.status_code == 201
        data = resp.json()
        assert data["alias"] == "Mi Visa"
        # Identifier must be masked – plain number must NOT appear
        assert "4111111111111111" not in data.get("identifier_masked", "")
        assert data["identifier_masked"].endswith("1111")

    def test_create_requires_auth(self, client):
        resp = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD)
        assert resp.status_code == 401

    def test_create_duplicate_rejected(self, client):
        headers = setup_user_with_token(client, "create2@example.com")
        client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers)
        resp = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers)
        assert resp.status_code == 409

    def test_create_invalid_currency(self, client):
        headers = setup_user_with_token(client, "create3@example.com")
        payload = {**CARD_PAYLOAD, "currency": "TOOLONG"}
        resp = client.post("/api/v1/payment-methods/", json=payload, headers=headers)
        assert resp.status_code == 422

    def test_create_short_identifier(self, client):
        headers = setup_user_with_token(client, "create4@example.com")
        payload = {**CARD_PAYLOAD, "identifier": "123"}
        resp = client.post("/api/v1/payment-methods/", json=payload, headers=headers)
        assert resp.status_code == 422


class TestListPaymentMethods:
    def test_list_empty(self, client):
        headers = setup_user_with_token(client, "list1@example.com")
        resp = client.get("/api/v1/payment-methods/", headers=headers)
        assert resp.status_code == 200
        assert resp.json()["total"] == 0

    def test_list_with_items(self, client):
        headers = setup_user_with_token(client, "list2@example.com")
        client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers)
        resp = client.get("/api/v1/payment-methods/", headers=headers)
        assert resp.json()["total"] == 1

    def test_list_pagination(self, client):
        headers = setup_user_with_token(client, "list3@example.com")
        # Create 3 methods with different identifiers
        for last4 in ["0001", "0002", "0003"]:
            payload = {**CARD_PAYLOAD, "identifier": f"411111111111{last4}"}
            client.post("/api/v1/payment-methods/", json=payload, headers=headers)
        resp = client.get("/api/v1/payment-methods/?page=1&page_size=2", headers=headers)
        data = resp.json()
        assert data["total"] == 3
        assert len(data["items"]) == 2

    def test_list_isolation_between_users(self, client):
        h1 = setup_user_with_token(client, "iso1@example.com")
        h2 = setup_user_with_token(client, "iso2@example.com")
        client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=h1)
        resp = client.get("/api/v1/payment-methods/", headers=h2)
        assert resp.json()["total"] == 0


class TestPaymentMethodDetail:
    def test_detail_returns_identifier(self, client):
        headers = setup_user_with_token(client, "det1@example.com")
        create_resp = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers)
        pm_id = create_resp.json()["id"]
        resp = client.get(f"/api/v1/payment-methods/{pm_id}", headers=headers)
        assert resp.status_code == 200
        assert resp.json()["identifier"] == CARD_PAYLOAD["identifier"]

    def test_detail_not_found(self, client):
        headers = setup_user_with_token(client, "det2@example.com")
        resp = client.get("/api/v1/payment-methods/99999", headers=headers)
        assert resp.status_code == 404

    def test_detail_wrong_user(self, client):
        h1 = setup_user_with_token(client, "det3a@example.com")
        h2 = setup_user_with_token(client, "det3b@example.com")
        create_resp = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=h1)
        pm_id = create_resp.json()["id"]
        resp = client.get(f"/api/v1/payment-methods/{pm_id}", headers=h2)
        assert resp.status_code == 404


class TestPaymentMethodStatusAndDelete:
    def test_deactivate(self, client):
        headers = setup_user_with_token(client, "sta1@example.com")
        pm_id = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers).json()["id"]
        resp = client.patch(
            f"/api/v1/payment-methods/{pm_id}/status",
            json={"status": "inactivo"},
            headers=headers,
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "inactivo"

    def test_soft_delete(self, client):
        headers = setup_user_with_token(client, "del1@example.com")
        pm_id = client.post("/api/v1/payment-methods/", json=CARD_PAYLOAD, headers=headers).json()["id"]
        del_resp = client.delete(f"/api/v1/payment-methods/{pm_id}", headers=headers)
        assert del_resp.status_code == 200
        # Method should no longer appear in list
        list_resp = client.get("/api/v1/payment-methods/", headers=headers)
        assert list_resp.json()["total"] == 0
        # Detail should also be gone
        detail_resp = client.get(f"/api/v1/payment-methods/{pm_id}", headers=headers)
        assert detail_resp.status_code == 404
