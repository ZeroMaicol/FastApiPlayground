"""import asyncio
from app.database import Base, engine
from app.models import *
async def init_models():
    async with engine.begin() as conn:
        # Create all tables in the database
        await conn.run_sync(Base.metadata.create_all)

if __name__ == "__main__":
    asyncio.run(init_models())"""