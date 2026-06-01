"""Payment method Pydantic schemas."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, field_validator

from app.models.payment_method import PaymentMethodStatus, PaymentMethodType


# ── Request schemas ──────────────────────────────────────────────────────────

class PaymentMethodCreate(BaseModel):
    method_type: PaymentMethodType
    alias: str
    institution: str
    currency: str = "MXN"
    identifier: str           # raw sensitive value – never stored plain

    @field_validator("alias")
    @classmethod
    def alias_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("El alias no puede estar vacío.")
        return v

    @field_validator("institution")
    @classmethod
    def institution_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("La institución no puede estar vacía.")
        return v

    @field_validator("currency")
    @classmethod
    def currency_format(cls, v: str) -> str:
        v = v.strip().upper()
        if len(v) != 3:
            raise ValueError("La moneda debe ser un código ISO de 3 letras (ej. MXN, USD).")
        return v

    @field_validator("identifier")
    @classmethod
    def identifier_not_empty(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 4:
            raise ValueError("El identificador debe tener al menos 4 caracteres.")
        return v


class PaymentMethodStatusUpdate(BaseModel):
    status: PaymentMethodStatus


# ── Response schemas ─────────────────────────────────────────────────────────

class PaymentMethodResponse(BaseModel):
    """Safe response – sensitive identifier is masked."""
    id: int
    method_type: PaymentMethodType
    alias: str
    institution: str
    currency: str
    identifier_masked: str      # e.g. "************1234"
    status: PaymentMethodStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PaymentMethodDetail(PaymentMethodResponse):
    """Detail view – includes the decrypted identifier for authorized owner."""
    identifier: str             # plain text, only returned to the owner


# ── Pagination wrapper ───────────────────────────────────────────────────────

class PaginatedPaymentMethods(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[PaymentMethodResponse]
