# explain.py
# Plain-English explanation of the results, written by Google Gemini.
#
# Privacy: we send ONLY the results summary (task, scores, top columns, row count),
# NEVER the raw data rows.
# Reliability: if there is no API key, the free limit is reached, or the call
# fails for any reason, we return a simple built-in template instead, so the
# demo never breaks.

import json

import config


# ---------- What we send to the AI ----------

def build_results_summary(results):
    """A small summary of the results. This is the only thing the AI sees."""
    leaderboard = []
    for row in results["leaderboard"]:
        entry = {"model": row["model"], "status": row["status"]}
        for key in ("f1", "accuracy", "r2", "rmse"):
            if key in row:
                entry[key] = row[key]
        leaderboard.append(entry)

    top_features = []
    for row in results["feature_importance"][:8]:
        top_features.append({"column": row["feature"], "importance": row["importance"]})

    dropped = []
    for row in results["dropped_columns"]:
        dropped.append(row["column"])

    return {
        "target_column": results["target"],
        "task_type": results["task_type"],
        "rows_used": results["rows_used"],
        "test_rows": results["test_rows"],
        "classes": results["classes"],
        "best_model": results["best_model"],
        "ranking_metric": results["metric_name"],
        "leaderboard": leaderboard,
        "top_features": top_features,
        "dropped_columns": dropped,
        "warnings": results["warnings"],
    }


def build_explanation_prompt(summary):
    return (
        "You are helping a business user with no data science background understand "
        "the results of an automatic machine-learning tool.\n\n"
        "Results (JSON):\n"
        f"{json.dumps(summary, indent=2)}\n\n"
        "Write a clear explanation in plain English (about 180-250 words) in Markdown.\n"
        "Use exactly these four headings, copied word for word, each on its own line:\n"
        "### What the model predicts\n"
        "### How good it is\n"
        "### What matters most\n"
        "### Things to keep in mind\n\n"
        "What to write under each heading (do NOT copy these instructions into the answer):\n"
        "1. What the model predicts: one or two sentences.\n"
        "2. How good it is: the best model's score in everyday words "
        "(F1/accuracy: share of correct answers, balanced across classes; R²: how much of "
        "the ups and downs it explains; RMSE: typical size of an error in the target's units). "
        "Say whether it is weak, decent or strong.\n"
        "3. What matters most: the top 3-5 columns and what that suggests. "
        "Importance means the score drops when that column is shuffled; it shows the model "
        "relies on it, not that it causes the outcome. Importance numbers are drops in the "
        "score (e.g. 0.20), not percentages; compare them with each other rather than quoting them as %.\n"
        "4. Things to keep in mind: one to three practical cautions or next steps.\n\n"
        "No code, no tables, no LaTeX or math notation (write R² as plain text), "
        "no jargon without a short explanation."
    )


# ---------- Calling Gemini ----------

def ask_gemini(prompt):
    """Send a prompt to Gemini and return its text. Raises an error if anything fails."""
    if not config.GEMINI_API_KEY:
        raise RuntimeError("No GEMINI_API_KEY set")

    # Imported here so the app still starts even if the library has a problem.
    from google import genai
    from google.genai import types

    client = genai.Client(
        api_key=config.GEMINI_API_KEY,
        http_options=types.HttpOptions(timeout=config.GEMINI_TIMEOUT_SECONDS * 1000),
    )
    response = client.models.generate_content(model=config.GEMINI_MODEL, contents=prompt)
    text = (response.text or "").strip()
    if not text:
        raise RuntimeError("Gemini returned an empty answer")
    return text


# ---------- Fallback text ----------

def describe_score(results):
    best = results["leaderboard"][0]
    if results["task_type"] == "classification":
        f1 = best["f1"]
        if f1 >= 0.85:
            level = "strong"
        elif f1 >= 0.7:
            level = "decent"
        else:
            level = "weak"
        return (
            f"On {results['test_rows']} test rows it never saw during training, it got "
            f"{best['accuracy'] * 100:.1f}% of answers right (accuracy) and a weighted F1 score of "
            f"{f1:.2f} (1.0 would be perfect). That is a {level} result."
        )

    r2 = best["r2"]
    if r2 >= 0.8:
        level = "strong"
    elif r2 >= 0.5:
        level = "decent"
    else:
        level = "weak"
    return (
        f"On {results['test_rows']} test rows it never saw during training, it explains about "
        f"{max(r2, 0) * 100:.0f}% of the ups and downs in '{results['target']}' (R² = {r2:.2f}), "
        f"and a typical error is about {best['rmse']:.4g} (RMSE). That is a {level} result."
    )


def template_explanation(results):
    """A simple explanation built from the numbers, used when the AI is unavailable."""
    if results["task_type"] == "classification":
        what = f"which category '{results['target']}' falls into"
    else:
        what = f"the value of '{results['target']}'"

    top_names = []
    for row in results["feature_importance"][:3]:
        if row["importance"] > 0:
            top_names.append(f"'{row['feature']}'")
    if top_names:
        matters = "The model relied most on " + ", ".join(top_names) + ". Shuffling these columns hurt the score the most."
    else:
        matters = "No single column stood out as clearly important."

    # Markdown: "### " lines are headings; a blank line separates paragraphs.
    parts = [
        "### What the model predicts",
        f"The tool trained 6 models to predict {what}. The best one was {results['best_model']}.",
        "### How good it is",
        describe_score(results),
        "### What matters most",
        matters + " This shows what the model uses, not necessarily what causes the outcome.",
        "### Things to keep in mind",
        "Models used default settings (no tuning), so a specialist could likely improve the score. "
        "Check the results with someone who knows the data before making decisions.",
    ]
    return "\n\n".join(parts)


# ---------- Public functions used by main.py ----------

def explain_results(results):
    """Returns {"text", "source"} where source is "gemini" or "template"."""
    summary = build_results_summary(results)
    try:
        text = ask_gemini(build_explanation_prompt(summary))
        return {"text": text, "source": "gemini", "note": None}
    except Exception as error:
        note = "AI explanation unavailable, so a built-in summary is shown."
        if not config.GEMINI_API_KEY:
            note = "No Gemini API key configured, so a built-in summary is shown."
        print(f"[explain] Gemini failed, using template: {error}")
        return {"text": template_explanation(results), "source": "template", "note": note}


def answer_question(results, question):
    """'Ask AI about your results': answer a user question using only the results summary."""
    question = (question or "").strip()
    if not question:
        return {"text": "Please type a question.", "source": "template"}
    if len(question) > 500:
        question = question[:500]

    summary = build_results_summary(results)
    prompt = (
        "You explain machine-learning results to a non-technical business user. "
        "Base your answer on these results. You may add general background knowledge "
        "(about machine learning or the topic of the data) to help explain them, but make "
        "clear which parts come from the results and which are general knowledge. "
        "Never invent numbers that are not in the results.\n\n"
        f"Results (JSON):\n{json.dumps(summary, indent=2)}\n\n"
        f"Question: {question}\n\nAnswer in plain English, under 150 words."
    )
    try:
        return {"text": ask_gemini(prompt), "source": "gemini"}
    except Exception as error:
        print(f"[explain] Gemini question failed: {error}")
        return {
            "text": "The AI assistant is not available right now (no API key or the free limit was reached). "
                    "The explanation above and the charts still describe the results.",
            "source": "template",
        }
