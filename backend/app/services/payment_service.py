from typing import Optional, Tuple

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import decrypt_field, encrypt_field, mask_identifier
from app.models.payment_method import PaymentMethod, PaymentMethodStatus
from app.schemas.payment_method import (
    PaymentMethodCreate,
    PaymentMethodDetail,
    PaymentMethodResponse,
)


class DuplicatePaymentMethodError(Exception):
    pass


class PaymentMethodNotFoundError(Exception):
    pass


def _to_response(pm: PaymentMethod) -> PaymentMethodResponse:
    plain = decrypt_field(pm.identifier_encrypted)
    return PaymentMethodResponse(
        id=pm.id,
        method_type=pm.method_type,
        alias=pm.alias,
        institution=pm.institution,
        currency=pm.currency,
        identifier_masked=mask_identifier(plain, visible_chars=4),
        status=pm.status,
        created_at=pm.created_at,
        updated_at=pm.updated_at,
    )


def _to_detail(pm: PaymentMethod) -> PaymentMethodDetail:
    plain = decrypt_field(pm.identifier_encrypted)
    return PaymentMethodDetail(
        id=pm.id,
        method_type=pm.method_type,
        alias=pm.alias,
        institution=pm.institution,
        currency=pm.currency,
        identifier_masked=mask_identifier(plain, visible_chars=4),
        identifier=plain,
        status=pm.status,
        created_at=pm.created_at,
        updated_at=pm.updated_at,
    )


def _active_qs(db: Session, user_id: int):
    return db.query(PaymentMethod).filter(
        PaymentMethod.user_id == user_id,
        PaymentMethod.is_deleted == False,
    )


def create_payment_method(db: Session, user_id: int, data: PaymentMethodCreate) -> PaymentMethod:
    last4 = data.identifier[-4:]

    duplicate = (
        _active_qs(db, user_id)
        .filter(
            PaymentMethod.method_type == data.method_type,
            PaymentMethod.identifier_last4 == last4,
            PaymentMethod.institution == data.institution,
        )
        .first()
    )
    if duplicate:
        raise DuplicatePaymentMethodError("Ya existe un método de pago activo con esos datos.")

    pm = PaymentMethod(
        user_id=user_id,
        method_type=data.method_type,
        alias=data.alias,
        institution=data.institution,
        currency=data.currency,
        identifier_encrypted=encrypt_field(data.identifier),
        identifier_last4=last4,
        status=PaymentMethodStatus.ACTIVE,
    )
    db.add(pm)
    try:
        db.commit()
        db.refresh(pm)
    except IntegrityError:
        db.rollback()
        raise DuplicatePaymentMethodError("Ya existe un método de pago activo con esos datos.")
    return pm


def list_payment_methods(
    db: Session,
    user_id: int,
    page: int = 1,
    page_size: int = 10,
    status_filter: Optional[PaymentMethodStatus] = None,
    method_type_filter: Optional[str] = None,
) -> Tuple[list[PaymentMethodResponse], int]:
    qs = _active_qs(db, user_id)

    if status_filter:
        qs = qs.filter(PaymentMethod.status == status_filter)
    if method_type_filter:
        qs = qs.filter(PaymentMethod.method_type == method_type_filter)

    total = qs.count()
    items = qs.offset((page - 1) * page_size).limit(page_size).all()
    return [_to_response(pm) for pm in items], total


def get_payment_method_detail(db: Session, user_id: int, pm_id: int) -> PaymentMethodDetail:
    pm = _active_qs(db, user_id).filter(PaymentMethod.id == pm_id).first()
    if not pm:
        raise PaymentMethodNotFoundError("Método de pago no encontrado.")
    return _to_detail(pm)


def update_payment_method_status(
    db: Session, user_id: int, pm_id: int, new_status: PaymentMethodStatus
) -> PaymentMethodResponse:
    pm = _active_qs(db, user_id).filter(PaymentMethod.id == pm_id).first()
    if not pm:
        raise PaymentMethodNotFoundError("Método de pago no encontrado.")
    pm.status = new_status
    db.commit()
    db.refresh(pm)
    return _to_response(pm)


def delete_payment_method(db: Session, user_id: int, pm_id: int) -> None:
    pm = _active_qs(db, user_id).filter(PaymentMethod.id == pm_id).first()
    if not pm:
        raise PaymentMethodNotFoundError("Método de pago no encontrado.")
    pm.is_deleted = True
    pm.status = PaymentMethodStatus.INACTIVE
    db.commit()
