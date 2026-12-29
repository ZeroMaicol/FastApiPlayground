from sqlalchemy import Integer, String, ForeignKey
from app.core.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.src.customers.models import Customer
    from app.src.users.models import User
    from app.src.tasks.models import Task

class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    name: Mapped[str] = mapped_column(String(150), nullable=False)

    users: Mapped[list["User"]] = relationship(
        back_populates="organization",
    )

    customers: Mapped[list["Customer"]] = relationship(
        back_populates="organization",
    )

    tasks: Mapped[list["Task"]] = relationship(
        back_populates="organization"
    )
