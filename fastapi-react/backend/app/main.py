from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from app.src.customers.routes import router as customer_router
from app.src.users.routes import router as user_router
from app.src.organizations.routes import router as organization_router
from app.src.customer_notes.routes import router as customer_note_router
from app.src.customer_notes.routes import activity_router as note_activity_router
from app.src.dashboard.routes import router as dashboard_router
from app.src.tasks.routes import router as task_router
from fastapi.responses import JSONResponse, HTMLResponse
from app.core.security import verify_csrf_token
from app.core.config import settings
import hmac

app = FastAPI(
   title="FastApi-Playground",
   description="A project to learn the basics",
   version="1.0.0",
   docs_url=None
)

@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui():
    return HTMLResponse("""
    <!DOCTYPE html>
    <html>
    <head>
        <title>FastApi-Playground - Swagger UI</title>
        <link rel="stylesheet"
            href="https://cdn.jsdelivr.net/npm/swagger-ui-dist/swagger-ui.css">
    </head>
    <body>
        <div id="swagger-ui"></div>

        <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist/swagger-ui-bundle.js"></script>

        <script>
            window.onload = () => {
                SwaggerUIBundle({
                    url: "/openapi.json",
                    dom_id: "#swagger-ui",
                    requestInterceptor: (request) => {
                        const method = request.method?.toUpperCase();
                        const unsafeMethods = ["POST", "PUT", "PATCH", "DELETE"];

                        if (unsafeMethods.includes(method)) {
                            const cookie = document.cookie
                                .split("; ")
                                .find(item => item.startsWith("csrf_token="));

                            if (cookie) {
                                const csrfToken = cookie.substring(
                                    "csrf_token=".length
                                );

                                request.headers["X-CSRF-Token"] = csrfToken;
                            }
                        }

                        return request;
                    }
                });
            };
        </script>
    </body>
    </html>
    """)

@app.middleware("http")
async def csrf_protection(request: Request, call_next):
    unsafe_methods = {"POST", "PUT", "PATCH", "DELETE"}
    if request.method in unsafe_methods:
        csrf_cookie = request.cookies.get("csrf_token")
        csrf_header = request.headers.get("X-CSRF-Token")
        if (
            not csrf_cookie
            or not csrf_header
            or not hmac.compare_digest(csrf_cookie, csrf_header)
            or not verify_csrf_token(csrf_cookie)
        ):
            return JSONResponse(
                status_code=403,
                content={"detail": "Invalid CSRF token"}
            )
    return await call_next(request)

app.include_router(customer_router)
app.include_router(user_router)
app.include_router(organization_router)
app.include_router(customer_note_router)
app.include_router(note_activity_router)
app.include_router(task_router)
app.include_router(dashboard_router)

origins = [
    settings.FRONTEND_URL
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