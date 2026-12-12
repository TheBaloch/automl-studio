# training.py
# The heart of AutoML: given a dataset and a target column it
#   1. checks the data is usable (enough rows, more than one class, ...)
#   2. splits it 80/20 (learn on 80%, test on the 20% the models never saw)
#   3. trains 6 models, each inside a Pipeline with the same cleaning steps
#   4. scores them and builds the leaderboard (best first)
#   5. returns the best Pipeline plus everything the screens need.

import time
import threading
from datetime import datetime, timezone

import numpy as np
import pandas as pd
from sklearn.ensemble import (
    HistGradientBoostingClassifier,
    HistGradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    r2_score,
    root_mean_squared_error,
)
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from xgboost import XGBClassifier, XGBRegressor

import config
from column_rules import detect_task_type, is_number_column, is_whole_number_column
from errors import UserFacingError
from importance import compute_feature_importance
from preprocessing import (
    build_preprocessor,
    choose_feature_columns,
    drop_rows_without_target,
    prepare_inputs,
)

# Only ONE training job at a time, to protect the server's memory (2 GB).
training_lock = threading.Lock()


# ---------- Models ----------

def classification_models():
    """The 6 classification models, with default (untuned) settings to stay fast."""
    return {
        "Logistic Regression": LogisticRegression(max_iter=1000),
        "Decision Tree": DecisionTreeClassifier(random_state=config.RANDOM_STATE),
        "Random Forest": RandomForestClassifier(n_estimators=100, random_state=config.RANDOM_STATE, n_jobs=config.N_JOBS),
        "Gradient Boosting": HistGradientBoostingClassifier(random_state=config.RANDOM_STATE),
        "XGBoost": XGBClassifier(n_estimators=200, random_state=config.RANDOM_STATE, n_jobs=config.N_JOBS, verbosity=0),
        "K-Nearest Neighbours": KNeighborsClassifier(),
    }


def regression_models():
    return {
        "Linear Regression": LinearRegression(),
        "Decision Tree": DecisionTreeRegressor(random_state=config.RANDOM_STATE),
        "Random Forest": RandomForestRegressor(n_estimators=100, random_state=config.RANDOM_STATE, n_jobs=config.N_JOBS),
        "Gradient Boosting": HistGradientBoostingRegressor(random_state=config.RANDOM_STATE),
        "XGBoost": XGBRegressor(n_estimators=200, random_state=config.RANDOM_STATE, n_jobs=config.N_JOBS, verbosity=0),
        "K-Nearest Neighbours": KNeighborsRegressor(),
    }


# ---------- Checks before training ----------

def choose_task_type(target_series, requested_task):
    """Use the user's choice if given, otherwise our guess. Refuse impossible choices."""
    detected = detect_task_type(target_series)
    if requested_task in (None, "", "auto"):
        return detected, detected
    if requested_task not in ("classification", "regression"):
        raise UserFacingError("Task type must be 'classification' or 'regression'.")
    if requested_task == "regression" and not is_number_column(target_series):
        raise UserFacingError("Regression predicts a number, but this target column contains text. Choose classification instead.")
    return requested_task, detected


def check_target(df, target, task_type, warnings):
    target_values = df[target]
    unique_count = target_values.nunique()

    if unique_count < 2:
        raise UserFacingError("The target column has only one value, so there is nothing to predict.")
    if len(df) < config.MIN_TRAIN_ROWS:
        raise UserFacingError(
            f"Only {len(df)} rows have a value in the target column. At least {config.MIN_TRAIN_ROWS} are needed to train."
        )

    if task_type == "classification":
        if unique_count > config.MAX_CLASSES:
            raise UserFacingError(
                f"The target has {unique_count} different values, too many for classification "
                f"(limit {config.MAX_CLASSES}). If it is a number, try regression."
            )
        if unique_count > config.MANY_CLASSES_WARNING:
            warnings.append(
                f"The target has {unique_count} different classes. With this many, results may be weak."
            )


def limit_rows(df, warnings):
    """Use a random sample if the file is very large (protects memory and time)."""
    if len(df) > config.MAX_TRAIN_ROWS:
        warnings.append(
            f"The dataset has {len(df):,} usable rows; a random sample of {config.MAX_TRAIN_ROWS:,} was used for training."
        )
        return df.sample(config.MAX_TRAIN_ROWS, random_state=config.RANDOM_STATE).reset_index(drop=True)
    return df


def split_data(X, y, task_type, warnings):
    """80/20 split. For classification we try to keep the class balance the same in both parts."""
    if task_type == "classification":
        smallest_class = pd.Series(y).value_counts().min()
        if smallest_class < 2:
            warnings.append("Some classes have only one row, so the split could not keep class balance (no stratifying).")
        else:
            try:
                return train_test_split(
                    X, y, test_size=config.TEST_SIZE, random_state=config.RANDOM_STATE, stratify=y
                )
            except ValueError:
                warnings.append("The split could not keep class balance (too many small classes).")
    return train_test_split(X, y, test_size=config.TEST_SIZE, random_state=config.RANDOM_STATE)


# ---------- Scoring ----------

def score_model(task_type, y_test, predictions):
    """Return (ranking score, all metrics). Ranking: weighted F1 or R²."""
    if task_type == "classification":
        f1 = f1_score(y_test, predictions, average="weighted", zero_division=0)
        accuracy = accuracy_score(y_test, predictions)
        return f1, {"f1": round(float(f1), 4), "accuracy": round(float(accuracy), 4)}

    r2 = r2_score(y_test, predictions)
    rmse = root_mean_squared_error(y_test, predictions)
    return r2, {"r2": round(float(r2), 4), "rmse": round(float(rmse), 4)}


def train_all_models(task_type, preprocessor_maker, X_train, X_test, y_train, y_test):
    """Train every model. A model that crashes is marked 'failed'; the others carry on.

    Returns (leaderboard rows, {model name: fitted pipeline}).
    """
    if task_type == "classification":
        models = classification_models()
    else:
        models = regression_models()

    rows = []
    fitted = {}
    for name, model in models.items():
        pipeline = Pipeline([
            ("cleaning", preprocessor_maker()),
            ("model", model),
        ])
        started = time.perf_counter()
        try:
            pipeline.fit(X_train, y_train)
            predictions = pipeline.predict(X_test)
            score, metrics = score_model(task_type, y_test, predictions)
            seconds = time.perf_counter() - started
            row = {"model": name, "status": "ok", "score": round(float(score), 4), "train_seconds": round(seconds, 2), "error": None}
            row.update(metrics)
            rows.append(row)
            fitted[name] = pipeline
        except Exception as error:
            seconds = time.perf_counter() - started
            rows.append({
                "model": name,
                "status": "failed",
                "score": None,
                "train_seconds": round(seconds, 2),
                "error": str(error)[:300],
            })

    rank_leaderboard(rows)
    return rows, fitted


def rank_leaderboard(rows):
    """Sort best first (failed models at the bottom) and number them 1, 2, 3..."""
    def sort_key(row):
        if row["status"] != "ok":
            return (1, 0.0)
        return (0, -row["score"])

    rows.sort(key=sort_key)
    rank = 1
    for row in rows:
        if row["status"] == "ok":
            row["rank"] = rank
            rank += 1
        else:
            row["rank"] = None


# ---------- Extra results for the screens ----------

def build_form_fields(X_train, number_columns, category_columns):
    """Describe each input the prediction form should show, with sensible defaults."""
    fields = []
    for name in number_columns:
        values = X_train[name].dropna()
        median = float(values.median()) if len(values) else 0.0
        is_whole = bool(len(values) and (values % 1 == 0).all())
        fields.append({
            "name": name,
            "kind": "number",
            "default": round(median, 4),
            "min": float(values.min()) if len(values) else None,
            "max": float(values.max()) if len(values) else None,
            "whole_numbers": is_whole,
        })
    for name in category_columns:
        counts = X_train[name].dropna().value_counts()
        options = [str(value) for value in counts.index]
        fields.append({
            "name": name,
            "kind": "category",
            "default": options[0] if options else "",
            "options": sorted(options),
        })
    return fields


def build_confusion_matrix(y_test, predictions, classes):
    if len(classes) > config.MANY_CLASSES_WARNING:
        return None  # too big to read on screen
    label_numbers = list(range(len(classes)))
    matrix = confusion_matrix(y_test, predictions, labels=label_numbers)
    return {"labels": [str(c) for c in classes], "matrix": matrix.tolist()}


def build_actual_vs_predicted(y_test, predictions, max_points=300):
    points = []
    y_values = np.asarray(y_test)
    for i in range(min(len(y_values), max_points)):
        points.append({"actual": round(float(y_values[i]), 4), "predicted": round(float(predictions[i]), 4)})
    return points


# ---------- The whole job ----------

def run_training(df, dataset_id, file_name, target, requested_task, run_id):
    """Run the full AutoML job. Returns (best pipeline bundle, results dict)."""
    if target not in df.columns:
        raise UserFacingError(f"Column '{target}' was not found in the dataset.")

    warnings = []
    rows_total = len(df)
    df = drop_rows_without_target(df, target)
    removed = rows_total - len(df)
    if removed > 0:
        warnings.append(f"{removed} rows had no value in '{target}' and were removed.")

    task_type, detected_task = choose_task_type(df[target], requested_task)
    check_target(df, target, task_type, warnings)
    df = limit_rows(df, warnings)

    number_columns, category_columns, dropped = choose_feature_columns(df, target)
    if not number_columns and not category_columns:
        raise UserFacingError("No usable input columns are left after cleaning (all were IDs, dates, free text or constant).")

    X = prepare_inputs(df, number_columns, category_columns)

    # Classification labels become numbers 0, 1, 2... (XGBoost needs this);
    # we keep the list of names to turn predictions back into labels.
    classes = None
    if task_type == "classification":
        encoder = LabelEncoder()
        y = encoder.fit_transform(target_as_labels(df[target]))
        classes = encoder.classes_.tolist()
    else:
        y = pd.to_numeric(df[target]).astype(float).to_numpy()

    X_train, X_test, y_train, y_test = split_data(X, y, task_type, warnings)

    def preprocessor_maker():
        return build_preprocessor(number_columns, category_columns)

    leaderboard, fitted = train_all_models(task_type, preprocessor_maker, X_train, X_test, y_train, y_test)
    if not fitted:
        raise UserFacingError("All models failed to train on this data. Please check the dataset.", 500)

    best_name = leaderboard[0]["model"]
    best_pipeline = fitted[best_name]
    best_predictions = best_pipeline.predict(X_test)

    importance = compute_feature_importance(best_pipeline, X_test, y_test, task_type)

    results = {
        "run_id": run_id,
        "dataset_id": dataset_id,
        "file_name": file_name,
        "target": target,
        "task_type": task_type,
        "detected_task_type": detected_task,
        "metric_name": "F1 (weighted)" if task_type == "classification" else "R²",
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "rows_total": rows_total,
        "rows_used": len(df),
        "train_rows": len(X_train),
        "test_rows": len(X_test),
        "best_model": best_name,
        "leaderboard": leaderboard,
        "feature_importance": importance,
        "dropped_columns": dropped,
        "used_columns": {"number": number_columns, "category": category_columns},
        "form_fields": build_form_fields(X_train, number_columns, category_columns),
        "classes": [native(c) for c in classes] if classes is not None else None,
        "warnings": warnings,
        "confusion_matrix": None,
        "actual_vs_predicted": None,
        "explanation": None,
    }
    if task_type == "classification":
        results["confusion_matrix"] = build_confusion_matrix(y_test, best_predictions, classes)
    else:
        results["actual_vs_predicted"] = build_actual_vs_predicted(y_test, best_predictions)

    # Everything needed to use the model later, saved together in one .pkl file.
    bundle = {
        "pipeline": best_pipeline,
        "task_type": task_type,
        "target": target,
        "classes": results["classes"],
        "number_columns": number_columns,
        "category_columns": category_columns,
        "model_name": best_name,
    }
    return bundle, results


def target_as_labels(target_series):
    """Class labels in a clean form: whole numbers as ints (1.0 -> 1), True/False kept, text as text."""
    if pd.api.types.is_bool_dtype(target_series):
        return target_series
    if is_whole_number_column(target_series):
        return target_series.astype("int64")
    if is_number_column(target_series):
        return target_series.astype(float)
    return target_series.astype(str)


def native(value):
    """numpy values -> plain Python values (so they can be saved as JSON)."""
    if isinstance(value, np.generic):
        return value.item()
    return value
