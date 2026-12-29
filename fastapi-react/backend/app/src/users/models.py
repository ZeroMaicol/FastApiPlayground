from sqlalchemy import Integer, String, ForeignKey
from app.core.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.src.organizations.models import Organization
    from app.src.customers.models import Customer
    from app.src.customer_notes import CustomerNote
    from app.src.tasks.models import Task


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    email: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)

    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    role: Mapped[str] = mapped_column(String(20), nullable=False, default="admin")

    token_version: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )

    assigned_customers: Mapped[list["Customer"]] = relationship(
        back_populates="assigned_user"
    )

    organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id"), nullable=False
    )

    organization: Mapped["Organization"] = relationship(back_populates="users")

    customer_notes: Mapped[list["CustomerNote"]] = relationship(
        back_populates="user", passive_deletes=True
    )

    assigned_tasks: Mapped[list["Task"]] = relationship(
        back_populates="assigned_user", passive_deletes=True
    )
