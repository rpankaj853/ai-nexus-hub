import json

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    detail = exc.detail
    if isinstance(detail, dict):
        message = detail.get("message", str(detail))
        extra = {k: v for k, v in detail.items() if k != "message"}
    else:
        message = str(detail)
        extra = {}
    return JSONResponse(
        status_code=exc.status_code,
        content={"status": "error", "message": message, **extra},
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    message = errors[0]["msg"] if errors else "Invalid request data."
    return JSONResponse(
        status_code=422,
        content={"status": "error", "message": message},
    )


async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"status": "error", "message": "An unexpected error occurred. Please try again."},
    )


SKIP_WRAP_PATHS = {"/openapi.json", "/docs", "/redoc"}

async def wrap_success_response(request: Request, call_next):
    if request.url.path in SKIP_WRAP_PATHS:
        return await call_next(request)

    response = await call_next(request)

    content_type = response.headers.get("content-type", "")
    if "text/event-stream" in content_type or "application/json" not in content_type:
        return response

    if not (200 <= response.status_code < 300):
        return response

    body = b""
    async for chunk in response.body_iterator:
        body += chunk

    try:
        data = json.loads(body)
    except Exception:
        return response

    if isinstance(data, dict) and "status" in data:
        return JSONResponse(content=data, status_code=response.status_code)

    wrapped = {"status": "success", "message": "Request successful.", "data": data}
    return JSONResponse(content=wrapped, status_code=response.status_code)
