import enum
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class PaymentMethodType(str, enum.Enum):
    CARD = "tarjeta"
    BANK_ACCOUNT = "cuenta_bancaria"
    CLABE = "clabe"
    OTHER = "otro"


class PaymentMethodStatus(str, enum.Enum):
    ACTIVE = "activo"
    INACTIVE = "inactivo"


class PaymentMethod(Base):
    __tablename__ = "payment_methods"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    method_type: Mapped[PaymentMethodType] = mapped_column(Enum(PaymentMethodType), nullable=False)
    alias: Mapped[str] = mapped_column(String(100), nullable=False)
    institution: Mapped[str] = mapped_column(String(150), nullable=False)
    currency: Mapped[str] = mapped_column(String(10), nullable=False, default="MXN")

    # el identificador real se guarda cifrado; solo guardamos los últimos 4 para mostrar
    identifier_encrypted: Mapped[str] = mapped_column(Text, nullable=False)
    identifier_last4: Mapped[str] = mapped_column(String(10), nullable=False)

    status: Mapped[PaymentMethodStatus] = mapped_column(
        Enum(PaymentMethodStatus), nullable=False, default=PaymentMethodStatus.ACTIVE
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (
        UniqueConstraint(
            "user_id", "method_type", "identifier_last4", "institution",
            name="uq_payment_method_no_duplicate",
        ),
    )

    user: Mapped["User"] = relationship(back_populates="payment_methods")  # noqa: F821

    def __repr__(self):
        return f"<PaymentMethod {self.id} {self.method_type} '{self.alias}'>"
