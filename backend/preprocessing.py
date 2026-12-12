# preprocessing.py
# Automatic cleaning, in two parts:
#   1. choose_feature_columns: decide which columns to drop (IDs, dates, free text, ...)
#   2. build_preprocessor: a scikit-learn ColumnTransformer that fills blanks,
#      scales numbers and one-hot encodes categories.
# The preprocessor is put in the SAME Pipeline as the model, so the saved .pkl
# can take raw values (e.g. "male", 22) and clean them the same way at predict time.

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

import config
from column_rules import is_date_column, is_id_column, is_number_column


def drop_rows_without_target(df, target):
    """We can't learn from rows where the answer is missing."""
    return df[df[target].notna()].reset_index(drop=True)


def choose_feature_columns(df, target):
    """Split the input columns into number columns and category columns.

    Returns (number_columns, category_columns, dropped) where dropped is a list of
    {"column": name, "reason": why} so the user can see what happened.
    """
    number_columns = []
    category_columns = []
    dropped = []

    for name in df.columns:
        if name == target:
            continue  # the target is never an input (and never dropped by these rules)

        series = df[name]
        unique_count = series.nunique(dropna=True)

        if unique_count <= 1:
            dropped.append({"column": name, "reason": "Same value in every row (nothing to learn from)"})
        elif is_id_column(series):
            dropped.append({"column": name, "reason": "Looks like an ID (every value is different)"})
        elif is_number_column(series):
            number_columns.append(name)
        elif is_date_column(series):
            dropped.append({"column": name, "reason": "Date column (dates are not used in this version)"})
        elif unique_count > config.HIGH_CARDINALITY_LIMIT:
            dropped.append({
                "column": name,
                "reason": f"Free text with {unique_count} different values (more than {config.HIGH_CARDINALITY_LIMIT})",
            })
        else:
            category_columns.append(name)

    return number_columns, category_columns, dropped


def prepare_inputs(df, number_columns, category_columns):
    """Make input columns the types the preprocessor expects.

    Used both at training time and at predict time, so the two always match:
      - number columns become floats (a blank becomes NaN)
      - category columns become text ("True", "male", "3"), blanks stay NaN
    """
    prepared = pd.DataFrame(index=df.index)
    for name in number_columns:
        prepared[name] = pd.to_numeric(df[name], errors="coerce").astype(float)
    for name in category_columns:
        text_values = []
        for value in df[name]:
            if pd.isna(value):
                text_values.append(np.nan)
            else:
                text_values.append(str(value))
        prepared[name] = pd.Series(text_values, index=df.index, dtype=object)
    return prepared


def build_preprocessor(number_columns, category_columns):
    """The cleaning steps, as one scikit-learn object."""
    number_steps = Pipeline([
        ("fill_blanks", SimpleImputer(strategy="median")),
        ("scale", StandardScaler()),
    ])

    category_steps = Pipeline([
        ("fill_blanks", SimpleImputer(strategy="most_frequent")),
        # handle_unknown: a value never seen in training (e.g. a new city) is
        # simply ignored instead of crashing the prediction.
        # max_categories: rare values are grouped, keeping the table small in memory.
        ("one_hot", OneHotEncoder(
            handle_unknown="infrequent_if_exist",
            max_categories=20,
            sparse_output=False,
        )),
    ])

    transformers = []
    if number_columns:
        transformers.append(("numbers", number_steps, number_columns))
    if category_columns:
        transformers.append(("categories", category_steps, category_columns))

    # sparse_threshold=0 -> always a normal (dense) table; some models need that.
    return ColumnTransformer(transformers, remainder="drop", sparse_threshold=0)
