from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.src.users.routes import router as user_router
from app.src.customers.routes import router as customer_router
from app.core.database import engine, Base

app = FastAPI(
   title="FastApi-Playground",
   description="A project to learn the basics",
   version="1.0.0"
)

Base.metadata.create_all(bind=engine)

app.include_router(user_router)
app.include_router(customer_router)

origins = [
    "http://localhost:5173",
    "localhost:5173"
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

todos = [
    {
        "id": "1",
        "item": "Read a book."
    },
    {
        "id": "2",
        "item": "Cycle around town."
    },
    {
        "id": "3",
        "item": "Test"
    }
]

@app.get("/todo", tags=["todos"])
async def get_todos() -> dict:
    return {"data": todos}

@app.post("/todo", tags=["todos"])
async def add_todo(todo: dict) -> dict:
 for t in todos:
  if t["id"] == todo["id"]:
   return { "message": "duplicated, no add."}
 todos.append(todo)
 return { "data": todo }

@app.put("/todo/{identifier}", tags=["todos"])
async def update_todo(identifier, body: dict) -> dict:
    for todo in todos:
        if todo["id"] == identifier:
           todo["item"] = body["item"]
           return {
              "data": f"Todo with id {identifier} has been updated."
           }
    return {
       "data": f"Todo with id {identifier} not found."
    }

@app.delete("/todo/{id}", tags=["todos"])
async def delete_todo(id) -> dict:
    for todo in todos:
        if todo["id"] == id:
            todos.remove(todo)
            return {
                "data": f"Todo with id {id} has been removed."
            }
    return {
       "data": f"Todo with id {id} not found."
    }