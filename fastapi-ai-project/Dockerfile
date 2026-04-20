FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
# Install CPU-only torch first to avoid the 2GB CUDA build being pulled in
RUN pip install --no-cache-dir torch==2.11.0 --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
