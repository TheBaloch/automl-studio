# main.py
# The FastAPI app: ROUTES ONLY. Each route is short and hands the real work to
# the other files (storage, profiling, training, explain, report, predicting).
#
# Run locally:   uvicorn main:app --reload --port 8000
# API docs:      http://localhost:8000/docs

import asyncio
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from pydantic import BaseModel

import config
import storage
from errors import UserFacingError
from explain import answer_question, explain_results
from predicting import predict_one
from profiling import profile_dataset
from report import build_report_html
from training import run_training, training_lock

# Makes explanation requests take turns (see explain() below).
explain_lock = threading.Lock()


# ---------- Startup: cleanup of old files ----------

async def cleanup_forever():
    """Delete files older than 24 h, once an hour, for as long as the server runs."""
    while True:
        removed = storage.delete_old_files()
        if removed:
            print(f"[cleanup] removed {removed} old files/folders")
        await asyncio.sleep(config.CLEANUP_EVERY_SECONDS)


@asynccontextmanager
async def lifespan(app):
    storage.make_folders()
    cleanup_task = asyncio.create_task(cleanup_forever())
    yield
    cleanup_task.cancel()


app = FastAPI(title="AutoML Studio API", lifespan=lifespan)

# In development the Next.js server forwards /api here, so CORS isn't really
# needed; it's allowed for localhost:3000 just in case you call the API directly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(UserFacingError)
async def user_error_handler(request: Request, error: UserFacingError):
    """Our own errors become {"detail": "clear message"} with the right status code."""
    return JSONResponse(status_code=error.status_code, content={"detail": error.message})


# ---------- Request bodies ----------

class TrainRequest(BaseModel):
    dataset_id: str
    target: str
    task_type: str | None = None  # "classification", "regression" or None (auto)


class PredictRequest(BaseModel):
    values: dict


class AskRequest(BaseModel):
    question: str


# ---------- Routes ----------

@app.get("/api/health")
def health():
    return {"status": "ok", "ai_configured": bool(config.GEMINI_API_KEY)}


@app.get("/api/samples")
def list_samples():
    samples = []
    for name in storage.list_sample_files():
        info = SAMPLE_DESCRIPTIONS.get(name, {})
        samples.append({
            "name": name,
            "title": info.get("title", name),
            "description": info.get("description", ""),
            "target": info.get("target"),
        })
    return {"samples": samples}


def create_dataset(raw_bytes, file_name, suggested_target=None):
    """Shared by upload and sample loading: read, save, then profile."""
    df = storage.read_csv_bytes(raw_bytes)
    dataset_id = storage.save_dataset(df, file_name)
    # Profile the saved copy, so the overview shows exactly what training will see.
    saved_df = storage.load_dataset(dataset_id)
    return profile_dataset(saved_df, dataset_id, file_name, suggested_target)


@app.post("/api/datasets")
async def upload_dataset(file: UploadFile = File(...)):
    file_name = file.filename or "upload.csv"
    if not file_name.lower().endswith(".csv"):
        raise UserFacingError("Please upload a .csv file.")

    # Read at most one byte more than the limit, so a huge file can't fill memory.
    raw_bytes = await file.read(config.MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) > config.MAX_UPLOAD_BYTES:
        raise UserFacingError(f"The file is larger than {config.MAX_UPLOAD_MB} MB.", 413)

    # Reading and profiling is CPU work; run it in a thread so the server stays responsive.
    return await asyncio.to_thread(create_dataset, raw_bytes, file_name)


@app.post("/api/datasets/sample/{name}")
def load_sample(name: str):
    raw_bytes = storage.read_sample_bytes(name)
    target = SAMPLE_DESCRIPTIONS.get(name, {}).get("target")
    return create_dataset(raw_bytes, f"{name}.csv", suggested_target=target)


@app.post("/api/train")
def train(request: TrainRequest):
    # Only one training job at a time; a second user gets a clear "busy" message.
    if not training_lock.acquire(blocking=False):
        raise UserFacingError("The server is busy training another model. Please wait a minute and try again.", 503)
    try:
        df = storage.load_dataset(request.dataset_id)
        info = storage.load_dataset_info(request.dataset_id)
        run_id = storage.new_id()
        bundle, results = run_training(
            df=df,
            dataset_id=info["dataset_id"],
            file_name=info["file_name"],
            target=request.target,
            requested_task=request.task_type,
            run_id=run_id,
        )
        storage.save_run(run_id, bundle, results)
        return results
    finally:
        training_lock.release()


@app.get("/api/runs/{run_id}")
def get_run(run_id: str):
    return storage.load_results(run_id)


@app.post("/api/explain/{run_id}")
def explain(run_id: str, refresh: bool = False):
    # One explanation at a time: if the page asks twice at once (React does this in
    # development), the second request waits, then reuses the first one's answer
    # instead of calling Gemini again and writing the same file at the same time.
    with explain_lock:
        results = storage.load_results(run_id)
        # Reuse a saved explanation so we don't spend the free AI quota twice.
        if results.get("explanation") and not refresh:
            return results["explanation"]
        explanation = explain_results(results)
        results["explanation"] = explanation
        storage.save_results(run_id, results)
        return explanation


@app.post("/api/ask/{run_id}")
def ask(run_id: str, request: AskRequest):
    results = storage.load_results(run_id)
    return answer_question(results, request.question)


@app.post("/api/predict/{run_id}")
def predict(run_id: str, request: PredictRequest):
    bundle = storage.load_model(run_id)
    return predict_one(bundle, request.values)


@app.get("/api/model/{run_id}")
def download_model(run_id: str):
    path = storage.model_path(run_id)
    results = storage.load_results(run_id)
    safe_target = "".join(ch for ch in results["target"] if ch.isalnum() or ch in "-_") or "model"
    return FileResponse(path, media_type="application/octet-stream", filename=f"automl_{safe_target}_model.pkl")


@app.get("/api/report/{run_id}")
def download_report(run_id: str, download: bool = True):
    results = storage.load_results(run_id)
    page = build_report_html(results)
    headers = {}
    if download:
        headers["Content-Disposition"] = 'attachment; filename="automl_report.html"'
    return HTMLResponse(content=page, headers=headers)


# Short descriptions for the sample datasets shown on the upload screen.
SAMPLE_DESCRIPTIONS = {
    "titanic": {
        "title": "Titanic passengers",
        "description": "Predict who survived the Titanic (classification).",
        "target": "Survived",
    },
    "california_housing": {
        "title": "California housing",
        "description": "Predict the median house value of a district (regression).",
        "target": "MedHouseVal",
    },
    "telco_churn": {
        "title": "Telco customer churn",
        "description": "Predict which customers will leave the company (classification).",
        "target": "Churn",
    },
}
