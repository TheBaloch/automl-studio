# storage.py
# The ONLY file that reads or writes files on disk.
# If we later move to cloud storage (e.g. Cloudflare R2), only this file changes.
#
# Layout on disk:
#   data/datasets/<dataset_id>.csv    cleaned-up copy of the uploaded CSV (UTF-8, comma)
#   data/datasets/<dataset_id>.json   small info about it (original file name)
#   data/runs/<run_id>/model.pkl      the trained Pipeline (cleaning + best model)
#   data/runs/<run_id>/results.json   leaderboard, importance, form fields, explanation

import csv
import io
import json
import os
import shutil
import time
import uuid

import joblib
import numpy as np
import pandas as pd

import config
from errors import UserFacingError


# ---------- IDs ----------

def new_id():
    """A random UUID. Hard to guess, so users can't reach each other's files."""
    return str(uuid.uuid4())


def check_id(some_id, kind="id"):
    """Refuse anything that is not a real UUID.

    This stops tricks like "../../etc/passwd" from ever reaching a file path.
    """
    try:
        parsed = uuid.UUID(str(some_id))
    except ValueError:
        raise UserFacingError(f"Invalid {kind}.", status_code=404)
    # str(parsed) is the canonical lowercase form we used when saving.
    return str(parsed)


def make_folders():
    config.DATASETS_DIR.mkdir(parents=True, exist_ok=True)
    config.RUNS_DIR.mkdir(parents=True, exist_ok=True)


# ---------- Reading CSV files ----------

def decode_bytes(raw_bytes):
    """Turn file bytes into text. Try UTF-8 first, then Latin-1 (common in Excel exports)."""
    try:
        # utf-8-sig also removes the invisible "BOM" mark Excel sometimes adds.
        return raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        # Latin-1 can decode any byte, so this never fails.
        return raw_bytes.decode("latin-1")


def detect_separator(text):
    """Guess the separator (comma, semicolon, tab or pipe) from the first lines."""
    sample = text[:20_000]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t|")
        return dialect.delimiter
    except csv.Error:
        pass

    # Sniffer gave up: pick the separator that appears most in the header line.
    first_line = sample.splitlines()[0] if sample.strip() else ""
    best_sep = ","
    best_count = 0
    for sep in [",", ";", "\t", "|"]:
        count = first_line.count(sep)
        if count > best_count:
            best_sep = sep
            best_count = count
    return best_sep


def tidy_text_cells(df):
    """Small fixes to text columns that messy CSVs often need.

    - "  male " -> "male" and a cell with only spaces -> blank (NaN)
    - a text column whose values are really numbers (e.g. "29.85" with a few
      blank cells, like TotalCharges in the Telco dataset) becomes a number column
    """
    for name in df.columns:
        # pandas 3 uses a "str" type for text, older pandas uses "object": accept both.
        is_text = pd.api.types.is_object_dtype(df[name]) or pd.api.types.is_string_dtype(df[name])
        if not is_text:
            continue
        cleaned = df[name].astype("string").str.strip()
        cleaned = cleaned.replace("", pd.NA)

        non_blank = cleaned.dropna()
        if len(non_blank) > 0:
            as_numbers = pd.to_numeric(non_blank, errors="coerce")
            share_numeric = as_numbers.notna().mean()
            if share_numeric >= 0.95:
                df[name] = pd.to_numeric(cleaned, errors="coerce")
                continue

        df[name] = cleaned.astype(object).where(cleaned.notna(), np.nan)
    return df


def read_csv_bytes(raw_bytes):
    """Read uploaded bytes into a pandas DataFrame, with clear errors."""
    if len(raw_bytes) == 0:
        raise UserFacingError("The file is empty.")

    text = decode_bytes(raw_bytes)
    if not text.strip():
        raise UserFacingError("The file is empty.")

    separator = detect_separator(text)
    try:
        df = pd.read_csv(io.StringIO(text), sep=separator, low_memory=False)
    except Exception:
        raise UserFacingError("Could not read this file as a CSV. Please check its format.")

    df = tidy_text_cells(df)
    # Remove columns and rows that are completely empty (common in Excel exports).
    df = df.dropna(axis=1, how="all")
    df = df.dropna(axis=0, how="all")
    # Column names must be text without extra spaces.
    df.columns = [str(name).strip() for name in df.columns]

    if df.shape[0] == 0:
        raise UserFacingError("The file has a header but no data rows.")
    if df.shape[1] < 2:
        raise UserFacingError(
            "The file has only one column. We need at least one input column and one column to predict."
        )
    if df.shape[1] > config.MAX_COLUMNS:
        raise UserFacingError(
            f"The file has {df.shape[1]} columns. The limit is {config.MAX_COLUMNS}."
        )
    if len(set(df.columns)) != len(df.columns):
        raise UserFacingError("Some column names appear twice. Please give every column a unique name.")
    return df


# ---------- Datasets ----------

def save_dataset(df, original_name):
    """Save a DataFrame as a normal CSV and return its new dataset_id."""
    make_folders()
    dataset_id = new_id()
    df.to_csv(config.DATASETS_DIR / f"{dataset_id}.csv", index=False)
    info = {"dataset_id": dataset_id, "file_name": original_name}
    with open(config.DATASETS_DIR / f"{dataset_id}.json", "w", encoding="utf-8") as f:
        json.dump(info, f)
    return dataset_id


def load_dataset(dataset_id):
    dataset_id = check_id(dataset_id, "dataset ID")
    path = config.DATASETS_DIR / f"{dataset_id}.csv"
    if not path.exists():
        raise UserFacingError("Dataset not found. It may have expired (files are kept for 24 hours). Please upload it again.", 404)
    return pd.read_csv(path, low_memory=False)


def load_dataset_info(dataset_id):
    dataset_id = check_id(dataset_id, "dataset ID")
    path = config.DATASETS_DIR / f"{dataset_id}.json"
    if not path.exists():
        return {"dataset_id": dataset_id, "file_name": "dataset.csv"}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------- Samples ----------

def list_sample_files():
    """Names (without .csv) of the built-in sample datasets."""
    names = []
    for path in sorted(config.SAMPLES_DIR.glob("*.csv")):
        names.append(path.stem)
    return names


def read_sample_bytes(name):
    # Only accept names that are in the samples folder listing (no path tricks).
    if name not in list_sample_files():
        raise UserFacingError(f"Unknown sample dataset: {name}", 404)
    return (config.SAMPLES_DIR / f"{name}.csv").read_bytes()


# ---------- Runs (trained models + results) ----------

def run_folder(run_id):
    run_id = check_id(run_id, "run ID")
    return config.RUNS_DIR / run_id


def save_run(run_id, pipeline, results):
    folder = config.RUNS_DIR / run_id
    folder.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, folder / "model.pkl")
    save_results(run_id, results)


def save_results(run_id, results):
    """Write results.json ATOMICALLY: write a temporary file, then swap it in.

    If two requests save at the same moment, each swap is all-or-nothing, so the
    file is never a mix of two half-written versions (which breaks JSON reading).
    """
    folder = run_folder(run_id)
    temp_path = folder / f"results.{uuid.uuid4().hex}.tmp"
    with open(temp_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    os.replace(temp_path, folder / "results.json")


def load_results(run_id):
    path = run_folder(run_id) / "results.json"
    if not path.exists():
        raise UserFacingError("Run not found. It may have expired (files are kept for 24 hours). Please train again.", 404)
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def model_path(run_id):
    path = run_folder(run_id) / "model.pkl"
    if not path.exists():
        raise UserFacingError("Model not found. It may have expired. Please train again.", 404)
    return path


def load_model(run_id):
    # Safe: we only ever load .pkl files that this server created itself,
    # never a file uploaded by a user (pickle files can run code when loaded).
    return joblib.load(model_path(run_id))


# ---------- Cleanup ----------

def delete_old_files():
    """Delete datasets and runs older than FILE_MAX_AGE_HOURS. Returns how many were removed."""
    make_folders()
    cutoff = time.time() - config.FILE_MAX_AGE_HOURS * 3600
    removed = 0

    for path in config.DATASETS_DIR.iterdir():
        if path.is_file() and path.stat().st_mtime < cutoff:
            path.unlink(missing_ok=True)
            removed += 1

    for folder in config.RUNS_DIR.iterdir():
        if folder.is_dir() and folder.stat().st_mtime < cutoff:
            shutil.rmtree(folder, ignore_errors=True)
            removed += 1

    return removed
