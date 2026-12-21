"""add customer assigned user

Revision ID: 3becdbe6e243
Revises: e245325a195e
Create Date: 2026-12-21 14:19:32.143336

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3becdbe6e243'
down_revision: Union[str, Sequence[str], None] = 'e245325a195e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'customers',
        sa.Column('assigned_user_id', sa.Integer(), nullable=True)
    )
    op.create_foreign_key(
        'fk_customers_assigned_user_id_users',
        'customers',
        'users',
        ['assigned_user_id'],
        ['id']
    )


def downgrade() -> None:
    op.drop_constraint(
        'fk_customers_assigned_user_id_users',
        'customers',
        type_='foreignkey'
    )
    op.drop_column('customers', 'assigned_user_id')
