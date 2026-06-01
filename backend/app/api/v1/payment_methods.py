"""Payment method endpoints."""
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db, get_request_meta
from app.models.payment_method import PaymentMethodStatus, PaymentMethodType
from app.models.user import User
from app.schemas.payment_method import (
    PaginatedPaymentMethods,
    PaymentMethodCreate,
    PaymentMethodDetail,
    PaymentMethodResponse,
    PaymentMethodStatusUpdate,
)
from app.services.audit_service import log_event
from app.services.payment_service import (
    DuplicatePaymentMethodError,
    PaymentMethodNotFoundError,
    create_payment_method,
    delete_payment_method,
    get_payment_method_detail,
    list_payment_methods,
    update_payment_method_status,
)

router = APIRouter(prefix="/payment-methods", tags=["Payment Methods"])


@router.post(
    "/",
    response_model=PaymentMethodResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar método de pago",
)
def create(
    data: PaymentMethodCreate,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    meta = get_request_meta(request)
    try:
        pm = create_payment_method(db, current_user.id, data)
    except DuplicatePaymentMethodError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))

    log_event(
        db,
        action="payment_method_created",
        user_id=current_user.id,
        entity="payment_method",
        entity_id=pm.id,
        details={
            "method_type": pm.method_type,
            "alias": pm.alias,
            "institution": pm.institution,
            "last4": pm.identifier_last4,
        },
        **meta,
    )
    from app.services.payment_service import _to_response
    return _to_response(pm)


@router.get(
    "/",
    response_model=PaginatedPaymentMethods,
    summary="Listar métodos de pago del usuario",
)
def list_methods(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    page: int = Query(1, ge=1, description="Número de página"),
    page_size: int = Query(10, ge=1, le=50, description="Resultados por página"),
    status_filter: Optional[PaymentMethodStatus] = Query(
        None, alias="status", description="Filtrar por estatus"
    ),
    method_type: Optional[PaymentMethodType] = Query(
        None, description="Filtrar por tipo"
    ),
):
    items, total = list_payment_methods(
        db,
        current_user.id,
        page=page,
        page_size=page_size,
        status_filter=status_filter,
        method_type_filter=method_type,
    )
    return PaginatedPaymentMethods(
        total=total,
        page=page,
        page_size=page_size,
        items=items,
    )


@router.get(
    "/{pm_id}",
    response_model=PaymentMethodDetail,
    summary="Detalle de un método de pago",
)
def detail(
    pm_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    try:
        return get_payment_method_detail(db, current_user.id, pm_id)
    except PaymentMethodNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.patch(
    "/{pm_id}/status",
    response_model=PaymentMethodResponse,
    summary="Activar o desactivar un método de pago",
)
def change_status(
    pm_id: int,
    body: PaymentMethodStatusUpdate,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    meta = get_request_meta(request)
    try:
        pm = update_payment_method_status(db, current_user.id, pm_id, body.status)
    except PaymentMethodNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    log_event(
        db,
        action="payment_method_status_changed",
        user_id=current_user.id,
        entity="payment_method",
        entity_id=pm_id,
        details={"new_status": body.status},
        **meta,
    )
    return pm


@router.delete(
    "/{pm_id}",
    status_code=status.HTTP_200_OK,
    summary="Eliminar (soft delete) un método de pago",
)
def remove(
    pm_id: int,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    meta = get_request_meta(request)
    try:
        delete_payment_method(db, current_user.id, pm_id)
    except PaymentMethodNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    log_event(
        db,
        action="payment_method_deleted",
        user_id=current_user.id,
        entity="payment_method",
        entity_id=pm_id,
        **meta,
    )
    return {"detail": "Método de pago eliminado correctamente."}
