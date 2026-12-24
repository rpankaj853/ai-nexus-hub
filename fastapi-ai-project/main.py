from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

load_dotenv()

from database import Base, engine, run_sql_migrations
from api.v1.router import api_router
from middleware import (
    global_exception_handler,
    http_exception_handler,
    validation_exception_handler,
    wrap_success_response,
)
from services.rag_services import preload_embedding_model_in_background
from services.scheduler_service import start_scheduler

Base.metadata.create_all(bind=engine)
run_sql_migrations()

@asynccontextmanager
async def lifespan(_: FastAPI):
    scheduler = start_scheduler()
    preload_embedding_model_in_background()  # warm the model without delaying startup
    yield
    scheduler.shutdown(wait=False)


app = FastAPI(lifespan=lifespan)


@app.get("/health", include_in_schema=False)
def health():
    return {"ok": True}


app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

app.middleware("http")(wrap_success_response)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")
