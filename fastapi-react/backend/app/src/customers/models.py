from sqlalchemy import Integer, String, ForeignKey
from app.core.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.src.organizations.models import Organization
    from app.src.users.models import User
    from app.src.customer_notes import CustomerNote

class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True
    )

    customer_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    organization_id: Mapped[int] = mapped_column(
        ForeignKey("organizations.id"),
        nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        nullable=False
    )

    phone: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    address: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    assigned_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True
    )

    assigned_user: Mapped["User | None"] = relationship(
        back_populates="assigned_customers"
    )

    organization: Mapped["Organization"] = relationship(
        back_populates="customers"
    )
    
    individual: Mapped["IndividualCustomer | None"] = relationship(
        back_populates="customer",
        uselist=False,
        cascade="all, delete-orphan" #Eliminato se eliminato il parent
    )

    business: Mapped["BusinessCustomer | None"] = relationship(
        back_populates="customer",
        uselist=False,
        cascade="all, delete-orphan" #Eliminato se eliminato il parent
    )

    notes: Mapped[list["CustomerNote"]] = relationship(
        back_populates="customer",
        cascade="all, delete-orphan",
        passive_deletes=True
    )

class IndividualCustomer(Base):
    __tablename__ = "individual_customers"

    customer_id: Mapped[int] = mapped_column(
        ForeignKey("customers.id"),
        primary_key=True
    )

    first_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    last_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    tax_code: Mapped[str] = mapped_column(
        String(16),
        unique=True,
        nullable=False
    )

    customer: Mapped["Customer"] = relationship(
        back_populates="individual"
    )

class BusinessCustomer(Base):
    __tablename__ = "business_customers"

    customer_id: Mapped[int] = mapped_column(
        ForeignKey("customers.id"),
        primary_key=True
    )

    business_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    vat_number: Mapped[str] = mapped_column(
        String(11),
        unique=True,
        nullable=False
    )

    pec: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    sdi_code: Mapped[str | None] = mapped_column(
        String(7),
        nullable=True
    )

    customer: Mapped["Customer"] = relationship(
        back_populates="business"
    )