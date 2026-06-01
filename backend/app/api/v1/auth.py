"""Authentication endpoints: register, login, logout."""
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db, get_request_meta
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserCreate, UserResponse
from app.services.audit_service import log_event
from app.services.user_service import (
    EmailAlreadyRegisteredError,
    authenticate_user,
    create_user,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registro de usuario",
)
def register(
    data: UserCreate,
    request: Request,
    db: Annotated[Session, Depends(get_db)],
):
    meta = get_request_meta(request)
    try:
        user = create_user(db, data)
    except EmailAlreadyRegisteredError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))

    log_event(
        db,
        action="user_registered",
        user_id=user.id,
        entity="user",
        entity_id=user.id,
        details={"email": user.email},
        **meta,
    )
    return user


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Inicio de sesión",
)
def login(
    data: LoginRequest,
    request: Request,
    db: Annotated[Session, Depends(get_db)],
):
    meta = get_request_meta(request)
    user = authenticate_user(db, data.email, data.password)

    if not user:
        log_event(
            db,
            action="login_failed",
            details={"email": data.email},
            **meta,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas.",
        )

    token = create_access_token(subject=str(user.id))
    log_event(
        db,
        action="login_success",
        user_id=user.id,
        entity="user",
        entity_id=user.id,
        **meta,
    )
    return TokenResponse(access_token=token)


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Cierre de sesión",
)
def logout(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """
    Stateless JWT logout – the client must discard the token.
    We log the event for audit purposes.
    """
    meta = get_request_meta(request)
    log_event(
        db,
        action="logout",
        user_id=current_user.id,
        entity="user",
        entity_id=current_user.id,
        **meta,
    )
    return {"detail": "Sesión cerrada exitosamente."}
