# importance.py
# "Which columns mattered most?" using PERMUTATION importance:
#   shuffle one column of the test data, predict again, and see how much the
#   score drops. A big drop = the model relied on that column.
# We run it on the whole Pipeline with the ORIGINAL columns, so "Sex" is one
# bar (not "Sex_male" and "Sex_female"), and it works for every model type.

from sklearn.inspection import permutation_importance

import config


def compute_feature_importance(pipeline, X_test, y_test, task_type):
    """Returns [{"feature", "importance", "std"}, ...], most important first."""
    # Cap the rows to keep this fast (each column is shuffled several times).
    if len(X_test) > config.IMPORTANCE_MAX_ROWS:
        X_sample = X_test.sample(config.IMPORTANCE_MAX_ROWS, random_state=config.RANDOM_STATE)
        y_sample = y_test[X_test.index.get_indexer(X_sample.index)]
    else:
        X_sample = X_test
        y_sample = y_test

    if task_type == "classification":
        scoring = "f1_weighted"
    else:
        scoring = "r2"

    result = permutation_importance(
        pipeline,
        X_sample,
        y_sample,
        scoring=scoring,
        n_repeats=config.IMPORTANCE_REPEATS,
        random_state=config.RANDOM_STATE,
        n_jobs=1,  # models already use several cores; avoid copying data into many processes
    )

    rows = []
    for i, column in enumerate(X_sample.columns):
        rows.append({
            "feature": column,
            "importance": round(float(result.importances_mean[i]), 4),
            "std": round(float(result.importances_std[i]), 4),
        })

    rows.sort(key=lambda row: row["importance"], reverse=True)
    return rows
