# report.py
# Builds a single, self-contained HTML report of a training run.
# It opens in any browser and can be saved as PDF with "Print -> Save as PDF".
# Every value from the user's data is escaped with html.escape so a column
# name like "<script>" can't run code in the report.

import html
import re

from explain import template_explanation


def esc(value):
    return html.escape(str(value))


def explanation_to_html(text):
    """Turn the explanation's small Markdown (### headings, **bold**, - bullets) into simple HTML."""
    blocks = []
    for line in text.split("\n"):
        line = line.strip()
        if not line:
            continue
        safe = esc(line)
        if safe.startswith("#"):
            blocks.append(f"<h3>{safe.lstrip('#').strip()}</h3>")
            continue
        heading = re.fullmatch(r"\*\*(.+?)\*\*:?", safe)
        if heading:
            blocks.append(f"<h3>{heading.group(1)}</h3>")
            continue
        safe = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", safe)
        if safe.startswith("- ") or safe.startswith("* "):
            blocks.append(f"<p class='bullet'>• {safe[2:]}</p>")
        else:
            blocks.append(f"<p>{safe}</p>")
    return "\n".join(blocks)


def leaderboard_html(results):
    if results["task_type"] == "classification":
        metric_keys = [("f1", "F1 (weighted)"), ("accuracy", "Accuracy")]
    else:
        metric_keys = [("r2", "R²"), ("rmse", "RMSE")]

    header = "<tr><th>Rank</th><th>Model</th>"
    for _, label in metric_keys:
        header += f"<th>{label}</th>"
    header += "<th>Train time (s)</th></tr>"

    rows = []
    for row in results["leaderboard"]:
        css = " class='best'" if row["model"] == results["best_model"] else ""
        cells = f"<td>{esc(row['rank'] or '–')}</td><td>{esc(row['model'])}</td>"
        for key, _ in metric_keys:
            if row["status"] == "ok":
                cells += f"<td>{row[key]:.4f}</td>"
            else:
                cells += "<td>failed</td>"
        cells += f"<td>{row['train_seconds']}</td>"
        rows.append(f"<tr{css}>{cells}</tr>")
    return f"<table>{header}{''.join(rows)}</table>"


def importance_html(results):
    features = results["feature_importance"][:15]
    if not features:
        return "<p>No importance data.</p>"
    biggest = max(abs(f["importance"]) for f in features) or 1.0
    rows = []
    for item in features:
        width = max(0.0, item["importance"]) / biggest * 100
        rows.append(
            f"<div class='bar-row'><span class='bar-label'>{esc(item['feature'])}</span>"
            f"<span class='bar'><span style='width:{width:.1f}%'></span></span>"
            f"<span class='bar-value'>{item['importance']:.4f}</span></div>"
        )
    return "".join(rows)


def list_html(items):
    if not items:
        return "<p>None.</p>"
    return "<ul>" + "".join(f"<li>{esc(item)}</li>" for item in items) + "</ul>"


def build_report_html(results):
    explanation = results.get("explanation")
    if explanation:
        explanation_text = explanation["text"]
    else:
        explanation_text = template_explanation(results)

    dropped = []
    for item in results["dropped_columns"]:
        dropped.append(f"{item['column']}: {item['reason']}")

    used = results["used_columns"]["number"] + results["used_columns"]["category"]

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>AutoML Studio report – {esc(results['target'])}</title>
<style>
  body {{ font-family: system-ui, -apple-system, Segoe UI, sans-serif; max-width: 900px; margin: 2rem auto; padding: 0 1rem; color: #1f2933; line-height: 1.5; }}
  h1 {{ margin-bottom: 0.2rem; }}
  .meta {{ color: #52606d; margin-top: 0; }}
  h2 {{ border-bottom: 1px solid #d9e2ec; padding-bottom: 0.3rem; margin-top: 2rem; }}
  h3 {{ margin: 1rem 0 0.2rem; font-size: 1rem; }}
  table {{ border-collapse: collapse; width: 100%; }}
  th, td {{ text-align: left; padding: 0.45rem 0.6rem; border-bottom: 1px solid #e4e7eb; }}
  tr.best {{ background: #e6f6ee; font-weight: 600; }}
  .cards {{ display: flex; gap: 1rem; flex-wrap: wrap; }}
  .card {{ border: 1px solid #d9e2ec; border-radius: 8px; padding: 0.7rem 1rem; min-width: 150px; }}
  .card b {{ display: block; font-size: 1.3rem; }}
  .bar-row {{ display: flex; align-items: center; gap: 0.6rem; margin: 0.25rem 0; }}
  .bar-label {{ width: 30%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }}
  .bar {{ flex: 1; background: #f0f4f8; height: 14px; border-radius: 3px; }}
  .bar span {{ display: block; height: 100%; background: #3b6fd8; border-radius: 3px; }}
  .bar-value {{ width: 70px; text-align: right; font-variant-numeric: tabular-nums; }}
  pre {{ background: #f5f7fa; padding: 0.8rem; border-radius: 6px; overflow-x: auto; }}
  .print {{ float: right; }}
  @media print {{ .print {{ display: none; }} }}
</style>
</head>
<body>
<button class="print" onclick="window.print()">Print / Save as PDF</button>
<h1>AutoML Studio report</h1>
<p class="meta">Dataset: {esc(results['file_name'])} · Created {esc(results['created_at'])} (UTC) · Run ID {esc(results['run_id'])}</p>

<div class="cards">
  <div class="card">Target<b>{esc(results['target'])}</b></div>
  <div class="card">Task<b>{esc(results['task_type'].title())}</b></div>
  <div class="card">Best model<b>{esc(results['best_model'])}</b></div>
  <div class="card">{esc(results['metric_name'])}<b>{results['leaderboard'][0]['score']:.4f}</b></div>
  <div class="card">Rows used<b>{results['rows_used']:,}</b></div>
</div>

<h2>Explanation</h2>
{explanation_to_html(explanation_text)}

<h2>Leaderboard</h2>
<p>Scores are measured on {results['test_rows']:,} test rows (20%) the models never saw while training.</p>
{leaderboard_html(results)}

<h2>Feature importance</h2>
<p>How much the score drops when a column's values are shuffled (permutation importance). Bigger = the model relies on it more.</p>
{importance_html(results)}

<h2>Data cleaning</h2>
<h3>Columns used ({len(used)})</h3>
{list_html(used)}
<h3>Columns dropped</h3>
{list_html(dropped)}
<h3>Warnings</h3>
{list_html(results['warnings'])}

<h2>Using the downloaded model</h2>
<p>The .pkl file holds the cleaning steps and the model together. It needs the same library versions (see requirements.txt).</p>
<pre>import joblib, pandas as pd
bundle = joblib.load("model.pkl")          # only load model files you trust
pipeline = bundle["pipeline"]
new_rows = pd.DataFrame([{{ ... }}])          # columns: {esc(', '.join(used))}
numbers = pipeline.predict(new_rows)
# classification: turn numbers back into labels with bundle["classes"][n]</pre>
</body>
</html>
"""
