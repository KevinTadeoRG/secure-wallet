"""Tests for security utilities."""
from app.core.security import (
    create_access_token,
    decode_access_token,
    decrypt_field,
    encrypt_field,
    hash_password,
    mask_identifier,
    verify_password,
)


class TestPasswordHashing:
    def test_hash_differs_from_plain(self):
        plain = "MySecurePass1!"
        hashed = hash_password(plain)
        assert hashed != plain

    def test_verify_correct(self):
        plain = "MySecurePass1!"
        assert verify_password(plain, hash_password(plain)) is True

    def test_verify_wrong(self):
        assert verify_password("wrong", hash_password("correct")) is False


class TestJWT:
    def test_create_and_decode(self):
        token = create_access_token("42")
        assert decode_access_token(token) == "42"

    def test_invalid_token_returns_none(self):
        assert decode_access_token("not.a.jwt") is None

    def test_tampered_token_returns_none(self):
        token = create_access_token("42")
        tampered = token[:-4] + "XXXX"
        assert decode_access_token(tampered) is None


class TestEncryption:
    def test_encrypt_decrypt_roundtrip(self):
        original = "4111111111111111"
        encrypted = encrypt_field(original)
        assert encrypted != original
        assert decrypt_field(encrypted) == original

    def test_encrypted_value_is_different_each_time(self):
        v = "CLABE123456"
        assert encrypt_field(v) != encrypt_field(v)  # Fernet adds random IV


class TestMasking:
    def test_mask_card_number(self):
        masked = mask_identifier("4111111111111111", visible_chars=4)
        assert masked.endswith("1111")
        assert masked.startswith("*" * 12)

    def test_mask_short_value_unchanged(self):
        assert mask_identifier("1234", visible_chars=4) == "1234"
