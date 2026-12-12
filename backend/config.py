# config.py
# Every setting the backend uses lives here, so there is one place to look
# and one place to change things (limits, folders, AI model name).

import os
from pathlib import Path

from dotenv import load_dotenv

# Load GEMINI_API_KEY etc. from the .env file in the project root (automl-studio/.env)
# or from backend/.env. Real environment variables win over the file.
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent
load_dotenv(PROJECT_DIR / ".env")
load_dotenv(BACKEND_DIR / ".env")

# ---------- Folders ----------
SAMPLES_DIR = BACKEND_DIR / "samples"
# Uploaded CSVs and trained models go here. They are temporary.
DATA_DIR = Path(os.getenv("DATA_DIR", str(BACKEND_DIR / "data")))
DATASETS_DIR = DATA_DIR / "datasets"
RUNS_DIR = DATA_DIR / "runs"

# ---------- Cleanup ----------
FILE_MAX_AGE_HOURS = 24          # files older than this are deleted
CLEANUP_EVERY_SECONDS = 60 * 60  # how often the cleanup job runs

# ---------- Size limits (protect a 2 GB server) ----------
MAX_UPLOAD_MB = 20
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_TRAIN_ROWS = 50_000          # bigger files are randomly sampled down to this
MAX_COLUMNS = 100
MIN_TRAIN_ROWS = 30              # fewer usable rows than this -> refuse to train

# ---------- Task detection & cleaning rules ----------
CLASSIFICATION_MAX_UNIQUE_INTS = 10   # numeric target with <= this many whole values -> classification
HIGH_CARDINALITY_LIMIT = 50           # text columns with more distinct values are dropped
MANY_CLASSES_WARNING = 20             # warn when a target has more classes than this
MAX_CLASSES = 100                     # refuse classification above this (probably a number -> regression)
DATE_DETECTION_SHARE = 0.8            # a text column is a "date" if >= 80% of values parse as dates

# ---------- Training ----------
TEST_SIZE = 0.2
RANDOM_STATE = 42
# CPU cores models may use (-1 = all). Set N_JOBS=1 in .env on a tiny server.
N_JOBS = int(os.getenv("N_JOBS", "-1"))

# ---------- Feature importance ----------
IMPORTANCE_MAX_ROWS = 2_000
IMPORTANCE_REPEATS = 5

# ---------- Data overview ----------
PREVIEW_ROWS = 10
HISTOGRAM_BINS = 20
TOP_CATEGORIES = 10

# ---------- AI explanation (Gemini) ----------
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
# Google renames models often, so the name is configurable.
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
GEMINI_TIMEOUT_SECONDS = 30

# ---------- Web ----------
# Only needed if the frontend calls the API from a different origin (it normally doesn't).
CORS_ORIGINS = ["http://localhost:3000"]
