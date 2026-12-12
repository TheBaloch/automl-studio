# column_rules.py
# Small rules that look at ONE column and decide what it is:
#   - is it a number, a category, a date, or free text?
#   - is it an ID column (useless for learning)?
#   - should the target be predicted as classification or regression?
# Both profiling.py (data overview) and preprocessing.py (cleaning) use these,
# so the overview screen and the training always agree.

import re
import warnings

import pandas as pd

import config


def is_number_column(series):
    # Booleans are technically numbers in pandas, but we treat them as categories.
    if pd.api.types.is_bool_dtype(series):
        return False
    return pd.api.types.is_numeric_dtype(series)


def is_whole_number_column(series):
    """True if the column is numeric and every value is a whole number (e.g. 1, 2, 3.0)."""
    if not is_number_column(series):
        return False
    values = series.dropna()
    if len(values) == 0:
        return False
    if pd.api.types.is_integer_dtype(values):
        return True
    # Floats like 3.0 still count as whole numbers (pandas makes int columns
    # with blanks into floats).
    return bool((values % 1 == 0).all())


# A date usually has digits plus a separator like - / or : (e.g. 2024-01-31, 31/01/2024, 10:30).
DATE_LIKE_PATTERN = re.compile(r"\d.*[-/:].*\d|\d{1,2}\s+[A-Za-z]{3,}\s+\d{2,4}|[A-Za-z]{3,}\s+\d{1,2},?\s+\d{2,4}")


def is_date_column(series):
    """True if a TEXT column mostly holds dates (we leave dates out, see README limitations)."""
    if pd.api.types.is_datetime64_any_dtype(series):
        return True
    if is_number_column(series) or pd.api.types.is_bool_dtype(series):
        return False

    values = series.dropna().astype(str)
    if len(values) == 0:
        return False
    sample = values.sample(min(len(values), 200), random_state=0)

    # Quick check first: most values must at least look like dates.
    looks_like_date = sample.str.contains(DATE_LIKE_PATTERN)
    if looks_like_date.mean() < config.DATE_DETECTION_SHARE:
        return False

    # Then really try to parse them.
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        parsed = pd.to_datetime(sample, errors="coerce", format="mixed")
    return parsed.notna().mean() >= config.DATE_DETECTION_SHARE


def is_id_column(series):
    """An ID column: TEXT or WHOLE-NUMBER values where every row is different.

    Decimal columns (e.g. Fare, Price) are never treated as IDs, even if all
    values differ, because real measurements are often all different.
    """
    if not (is_whole_number_column(series) or is_text_column(series)):
        return False
    return series.nunique(dropna=True) == len(series)


def is_text_column(series):
    """Text (string) column: not a number, not a boolean."""
    if is_number_column(series) or pd.api.types.is_bool_dtype(series):
        return False
    return True


def column_kind(series):
    """One simple label per column, shown on the overview screen.

    number    - numeric values
    boolean   - True/False
    date      - dates (ignored for training)
    category  - text with a few repeating values (e.g. Sex, Contract)
    text      - text with many different values (e.g. Name), ignored for training
    """
    if pd.api.types.is_bool_dtype(series):
        return "boolean"
    if is_number_column(series):
        return "number"
    if is_date_column(series):
        return "date"
    if series.nunique(dropna=True) > config.HIGH_CARDINALITY_LIMIT:
        return "text"
    return "category"


def detect_task_type(target_series):
    """Guess the task from the column we want to predict.

    - text or True/False                     -> classification
    - whole numbers with <= 10 unique values -> classification (e.g. 0/1, ratings 1-5)
    - any other numbers                      -> regression
    """
    values = target_series.dropna()
    if not is_number_column(values):
        return "classification"
    if is_whole_number_column(values) and values.nunique() <= config.CLASSIFICATION_MAX_UNIQUE_INTS:
        return "classification"
    return "regression"
