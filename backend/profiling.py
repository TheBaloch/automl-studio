# profiling.py
# Builds the "Data overview": a SMALL summary of the dataset that the browser shows.
# We never send the whole file to the browser, only counts, stats, chart data
# and a 10-row preview.

import json
import math

import numpy as np

import config
from column_rules import column_kind, detect_task_type, is_id_column


def to_number(value):
    """Turn a numpy number into a plain Python float (or None for NaN), so it fits in JSON."""
    if value is None:
        return None
    value = float(value)
    if math.isnan(value) or math.isinf(value):
        return None
    return round(value, 4)


def number_stats(series):
    values = series.dropna()
    if len(values) == 0:
        return None
    return {
        "mean": to_number(values.mean()),
        "std": to_number(values.std()) if len(values) > 1 else 0.0,
        "min": to_number(values.min()),
        "median": to_number(values.median()),
        "max": to_number(values.max()),
    }


def histogram(series):
    """Bars for a number column: [{label, count}, ...]."""
    values = series.dropna()
    values = values[np.isfinite(values)]
    if len(values) == 0:
        return []
    counts, edges = np.histogram(values, bins=config.HISTOGRAM_BINS)
    bars = []
    for i in range(len(counts)):
        low = edges[i]
        high = edges[i + 1]
        bars.append({
            "label": f"{low:.4g} – {high:.4g}",
            "count": int(counts[i]),
        })
    return bars


def top_values(series):
    """Bars for a category column: the 10 most common values."""
    counts = series.dropna().astype(str).value_counts().head(config.TOP_CATEGORIES)
    bars = []
    for value, count in counts.items():
        bars.append({"label": value, "count": int(count)})
    return bars


def profile_column(name, series, row_count):
    kind = column_kind(series)
    missing = int(series.isna().sum())

    info = {
        "name": name,
        "kind": kind,
        "missing": missing,
        "missing_percent": round(100 * missing / row_count, 1) if row_count else 0.0,
        "unique": int(series.nunique(dropna=True)),
        "looks_like_id": bool(is_id_column(series)),
        # What task we would pick if the user chose this column as the target.
        "suggested_task": detect_task_type(series),
        "stats": None,
        "chart": [],
    }

    if kind == "number":
        info["stats"] = number_stats(series)
        info["chart"] = histogram(series)
    else:
        info["chart"] = top_values(series)
    return info


def make_preview(df):
    """First rows as a list of dicts. to_json turns NaN into null for us."""
    preview_text = df.head(config.PREVIEW_ROWS).to_json(orient="records", date_format="iso")
    return json.loads(preview_text)


def profile_dataset(df, dataset_id, file_name, suggested_target=None):
    """The full overview returned by POST /api/datasets.

    suggested_target: the column to pre-select as "what to predict". Samples know
    theirs; for uploads we guess the last column (most datasets put it there).
    """
    if suggested_target not in df.columns:
        suggested_target = df.columns[-1]
    row_count = len(df)
    columns = []
    for name in df.columns:
        columns.append(profile_column(name, df[name], row_count))

    total_cells = row_count * len(df.columns)
    total_missing = int(df.isna().sum().sum())

    notes = []
    if row_count > config.MAX_TRAIN_ROWS:
        notes.append(
            f"This file has {row_count:,} rows. Training will use a random sample of {config.MAX_TRAIN_ROWS:,} rows to keep it fast."
        )

    return {
        "dataset_id": dataset_id,
        "file_name": file_name,
        "rows": row_count,
        "column_count": len(df.columns),
        "missing_cells": total_missing,
        "missing_percent": round(100 * total_missing / total_cells, 1) if total_cells else 0.0,
        "duplicate_rows": int(df.duplicated().sum()),
        "columns": columns,
        "preview": make_preview(df),
        "suggested_target": suggested_target,
        "notes": notes,
    }
