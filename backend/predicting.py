# predicting.py
# Makes a prediction for ONE new row typed into the form, using the saved model.

import pandas as pd

from errors import UserFacingError
from preprocessing import prepare_inputs


def read_form_values(values, number_columns, category_columns):
    """Turn the form's {column: value} into a one-row table with the right types."""
    row = {}
    for name in number_columns:
        raw = values.get(name)
        if raw is None or str(raw).strip() == "":
            row[name] = None  # a blank is fine: the Pipeline fills it with the median
            continue
        try:
            row[name] = float(raw)
        except (TypeError, ValueError):
            raise UserFacingError(f"'{name}' must be a number (got '{raw}').")

    for name in category_columns:
        raw = values.get(name)
        if raw is None or str(raw).strip() == "":
            row[name] = None  # filled with the most common value by the Pipeline
        else:
            row[name] = str(raw)

    df = pd.DataFrame([row])
    return prepare_inputs(df, number_columns, category_columns)


def predict_one(bundle, values):
    """Returns {"prediction", "probabilities"} (probabilities only for classification)."""
    pipeline = bundle["pipeline"]
    X = read_form_values(values, bundle["number_columns"], bundle["category_columns"])

    raw_prediction = pipeline.predict(X)[0]

    if bundle["task_type"] == "regression":
        return {"prediction": round(float(raw_prediction), 4), "probabilities": None}

    # Classification: turn the number back into the original label (e.g. 1 -> "Yes").
    classes = bundle["classes"]
    label = classes[int(raw_prediction)]

    probabilities = None
    if hasattr(pipeline, "predict_proba"):
        try:
            chances = pipeline.predict_proba(X)[0]
            # pipeline.classes_ says which class number each probability belongs to.
            class_numbers = pipeline.classes_
            probabilities = []
            for i in range(len(chances)):
                label_for_i = classes[int(class_numbers[i])]
                probabilities.append({"label": str(label_for_i), "probability": round(float(chances[i]), 4)})
            probabilities.sort(key=lambda item: item["probability"], reverse=True)
        except Exception:
            probabilities = None  # some models can't give probabilities; the label is enough

    return {"prediction": label, "probabilities": probabilities}
