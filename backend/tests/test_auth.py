"""Tests for authentication endpoints."""
import pytest

from tests.conftest import auth_headers, login_user, register_user


class TestRegister:
    def test_register_success(self, client):
        resp = register_user(client, email="new@example.com")
        assert resp.status_code == 201
        data = resp.json()
        assert data["email"] == "new@example.com"
        assert "hashed_password" not in data

    def test_register_duplicate_email(self, client):
        register_user(client, email="dup@example.com")
        resp = register_user(client, email="dup@example.com")
        assert resp.status_code == 409

    def test_register_weak_password(self, client):
        resp = client.post("/api/v1/auth/register", json={
            "email": "weak@example.com",
            "password": "1234",
            "full_name": "Test",
        })
        assert resp.status_code == 422

    def test_register_invalid_email(self, client):
        resp = client.post("/api/v1/auth/register", json={
            "email": "not-an-email",
            "password": "Test1234!",
            "full_name": "Test",
        })
        assert resp.status_code == 422


class TestLogin:
    def test_login_success(self, client):
        register_user(client, email="login@example.com")
        resp = client.post("/api/v1/auth/login", json={
            "email": "login@example.com",
            "password": "Test1234!",
        })
        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_login_wrong_password(self, client):
        register_user(client, email="badpwd@example.com")
        resp = client.post("/api/v1/auth/login", json={
            "email": "badpwd@example.com",
            "password": "WrongPass1!",
        })
        assert resp.status_code == 401

    def test_login_nonexistent_user(self, client):
        resp = client.post("/api/v1/auth/login", json={
            "email": "ghost@example.com",
            "password": "Test1234!",
        })
        assert resp.status_code == 401


class TestLogout:
    def test_logout_success(self, client):
        register_user(client, email="logout@example.com")
        token = login_user(client, email="logout@example.com")
        resp = client.post("/api/v1/auth/logout", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_logout_without_token(self, client):
        resp = client.post("/api/v1/auth/logout")
        assert resp.status_code == 401


class TestProfile:
    def test_get_profile(self, client):
        register_user(client, email="profile@example.com")
        token = login_user(client, email="profile@example.com")
        resp = client.get("/api/v1/users/me", headers=auth_headers(token))
        assert resp.status_code == 200
        assert resp.json()["email"] == "profile@example.com"

    def test_profile_requires_auth(self, client):
        resp = client.get("/api/v1/users/me")
        assert resp.status_code == 401
