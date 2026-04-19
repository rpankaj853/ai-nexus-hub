from pydantic import BaseModel


class RagSourceChunk(BaseModel):
    source: str
    text: str


class RagAnswerResponse(BaseModel):
    question: str
    answer: str
    vector_store: str
    sources: list[RagSourceChunk]
