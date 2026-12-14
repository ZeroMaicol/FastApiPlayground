from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from app.src.users.routes import router as user_router
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base

app = FastAPI()

app.include_router(user_router)

Base.metadata.create_all(bind=engine)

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
    return {"message": "Welcome to your todo list."}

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