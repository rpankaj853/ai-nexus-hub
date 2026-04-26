from fastapi import APIRouter
from api.v1.endpoints import billing_endpoint, chatraze_endpoint, rag_endpoint, user_endpoint

api_router = APIRouter()

api_router.include_router(rag_endpoint.router, prefix="/rag", tags=["RAG"])
api_router.include_router(user_endpoint.router, prefix="/users", tags=["Users"])
api_router.include_router(billing_endpoint.router, prefix="/billing", tags=["Billing"])
api_router.include_router(chatraze_endpoint.router, prefix="/chatraze", tags=["Chatraze"])
