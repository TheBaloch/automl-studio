# Dockerfile (backend)
# Recipe for the backend container: a small Linux with Python, our libraries
# and our code, running FastAPI on port 8000.
# Build:  docker build -t automl-backend .        (run inside backend/)
# Run:    docker run -p 8000:8000 --env-file ../.env automl-backend

# 1. Start from an official image that already has Python on Debian Linux.
#    "slim" leaves out extras we don't need, so the image is smaller.
#    Same Python version we develop with, so the pinned libraries match.
FROM python:3.14-slim

# 2. XGBoost needs the OpenMP library (libgomp1) for multi-core training.
#    The slim image doesn't have it. Delete the package lists afterwards to keep the image small.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# 3. Python settings for containers:
#    - don't write .pyc files (nothing to reuse them in a fresh container)
#    - print logs straight away (so `docker logs` shows them live)
#    - keep uploads and models in /app/data (a volume will be mounted there)
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/app/data

# 4. Everything from here on happens inside /app.
WORKDIR /app

# 5. Install the libraries FIRST, copying only requirements.txt.
#    Docker caches each step: if only our code changes later, this slow step
#    is reused instead of downloading everything again.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 6. Now copy our code (files listed in .dockerignore are skipped).
COPY . .

# 7. Don't run as root: create a normal user that owns only the data folder.
#    If someone broke into the app, they couldn't change the rest of the system.
RUN useradd --create-home appuser \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app/data
USER appuser

# 8. Document the port the app listens on.
EXPOSE 8000

# 9. Start the server.
#    --host 0.0.0.0  listen on all network cards, so traffic from outside the container gets in
#                    (127.0.0.1 would only accept traffic from inside the container itself).
#    --workers 1     exactly one process: the "one training job at a time" lock
#                    lives in memory, and a second process wouldn't see it.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
