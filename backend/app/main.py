import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import client, create_indexes, db
from app.routers import admin, auth, donations, donor, ngo, uploads, users


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_indexes()
    yield
    client.close()


app = FastAPI(
    title="FoodShare API",
    version="1.0.0",
    description="Connecting food donors with NGOs and volunteers.",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in settings.CORS_ORIGINS.split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.perf_counter()
    response = await call_next(request)
    process_time = time.perf_counter() - start_time
    response.headers["X-Process-Time"] = f"{process_time:.4f}s"
    return response


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Welcome to FoodShare API",
        "docs": "/docs",
        "health": "/health",
        "version": "1.0.0",
    }


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    body = exc.detail if isinstance(exc.detail, dict) else {"detail": str(exc.detail), "code": "ERROR"}
    return JSONResponse(status_code=exc.status_code, content=body)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    encoded_errors = jsonable_encoder(exc.errors())
    parts = []
    for err in encoded_errors:
        loc = [str(part) for part in err.get("loc", []) if part != "body"]
        field = loc[-1] if loc else "request"
        msg = err.get("msg", "Invalid value")
        parts.append(f"{field}: {msg}")
    return JSONResponse(
        status_code=422,
        content={
            "detail": "; ".join(parts) or "Validation error.",
            "code": "VALIDATION_ERROR",
            "errors": encoded_errors,
        },
    )


@app.get("/health", tags=["Health"])
async def health_check():
    try:
        await db.command("ping")
        db_status = "connected"
    except Exception as exc:
        db_status = f"disconnected: {exc}"
    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "database": db_status,
    }


# Register donor.router before donations.router so /donations/mine matches before /donations/{id}.
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(donor.router)
app.include_router(donations.router)
app.include_router(ngo.router)
app.include_router(admin.router)
app.include_router(uploads.router)
