from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.src.customers.routes import router as customer_router

app = FastAPI(
   title="FastApi-Playground",
   description="A project to learn the basics",
   version="1.0.0"
)

app.include_router(customer_router)

origins = [
    "http://localhost:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins = origins,
    allow_credentials = True,
    allow_methods = ["*"],
    allow_headers = ["*"]
)

@app.get("/", tags=["root"])
async def read_root() -> dict:
    return {"message": "Welcome to your FastApi playground."}

@app.get("/health")
async def health_check():
   return {
      "status": "ok"
   }