FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
# Install CPU-only torch first to avoid the 2GB CUDA build being pulled in
RUN pip install --no-cache-dir torch==2.11.0 --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir -r requirements.txt

# Bake the embedding model into the image so the first request after a deploy isn't slow.
ARG HUGGINGFACE_EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('${HUGGINGFACE_EMBEDDING_MODEL}')"

COPY . .

EXPOSE 8000

ENV PYTHONUNBUFFERED=1

# One worker on purpose: each worker loads its own torch + model, and the scheduler runs per process.
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
