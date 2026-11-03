from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .deps import get_store
from .errors import install_error_handlers
from .routers import auth, farmers, inventory, locations


@asynccontextmanager
async def lifespan(_app: FastAPI):
    get_store()
    yield

app = FastAPI(title="Farmer cooperative API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
install_error_handlers(app)


@app.exception_handler(RequestValidationError)
async def validation_handler(_request: Request, exc: RequestValidationError):
    details: dict[str, str] = {}
    for err in exc.errors():
        loc = err.get("loc", ())
        field = str(loc[-1]) if loc else "body"
        details[field] = err.get("msg", "Invalid value")
    return JSONResponse(
        status_code=422,
        content={"error": {"message": "Validation failed", "details": details}},
    )


@app.get("/health")
def health():
    return {"ok": True}


app.include_router(auth.router)
app.include_router(locations.router)
app.include_router(farmers.router)
app.include_router(inventory.router)
