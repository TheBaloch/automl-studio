# AutoML Studio

A no-code AutoML web app, a simplified clone of Google AutoML / PyCaret / DataRobot.
Upload a CSV, pick the column to predict, and the app cleans the data, trains 6
machine-learning models, ranks them, shows which columns mattered, and asks an AI
(Google Gemini) to explain the result in plain English. Then you can make
predictions and download the model and a report.

*Term project, Tools and Techniques for Data Science, ITU. Abdullah Baloch (MSCS26007). Option 2: AI-based data science tool.*

---

## Features

| Step | What happens |
|---|---|
| Upload | CSV upload (≤ 20 MB, ≤ 100 columns) or one of 3 built-in samples |
| Data overview | Rows, columns, types, missing values, duplicates, a chart for any column, first 10 rows |
| Target | Pick the column to predict; the task (classification / regression) is detected and can be overridden |
| Auto-cleaning | Drops IDs, dates, free text and constant columns; fills blanks; scales numbers; one-hot encodes categories |
| Training | Logistic/Linear Regression, Decision Tree, Random Forest, Gradient Boosting (HistGradientBoosting), XGBoost, KNN |
| Leaderboard | 80/20 split; ranked by weighted F1 (classification) or R² (regression); accuracy / RMSE and train time shown |
| Explain | Permutation feature importance, confusion matrix or actual-vs-predicted chart, Gemini explanation (template fallback), "ask the AI" box |
| Predict | A form built from the model's columns; shows the prediction and class probabilities |
| Download | Trained model (.pkl: cleaning + model in one Pipeline) and an HTML report (printable to PDF) |

## Tech stack

- **Frontend:** Next.js 16 (App Router, React 19, JavaScript), Astryx UI components, Tailwind CSS, Recharts
- **Backend:** Python + FastAPI, pandas, scikit-learn, XGBoost, joblib
- **AI:** Google Gemini API (free tier) via `google-genai`. Only the results summary is sent, never the data.
- **Storage:** local temp folder (`backend/data/`), files auto-deleted after 24 hours. No database.

---

## Run it locally (Windows / PowerShell)

You need Python 3.11+ (tested with 3.14), Node.js 20+ and git.

### 1. Backend (terminal 1)

```powershell
cd automl-studio\backend
python -m venv .venv
.venv\Scripts\Activate.ps1          # if blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 2. Gemini key (optional)

Copy `.env.example` to `.env` in the `automl-studio` folder and paste your free key from
https://aistudio.google.com/apikey. Without a key the app still works and shows a built-in explanation.

### 3. Frontend (terminal 2)

```powershell
cd automl-studio\frontend
npm install
npm run dev
```

Open http://localhost:3000 for the homepage, then click **Open the studio** (or go straight to http://localhost:3000/studio).

### Tests

```powershell
cd automl-studio\backend
pip install httpx                    # needed by FastAPI's TestClient
python smoke_test.py                 # trains on all 3 samples + a messy CSV, checks every route
```

The sample CSVs are already in `backend/samples/`. `python download_samples.py` re-creates them.

---

## Folder structure

```
automl-studio/
├── backend/                    FastAPI (Python)
│   ├── main.py                 routes only (thin)
│   ├── config.py               every setting and limit in one place
│   ├── errors.py               UserFacingError -> clear 4xx messages
│   ├── storage.py              the ONLY file that touches disk: CSV reading, IDs, save/load, 24 h cleanup
│   ├── column_rules.py         what is each column? (number/category/date/text, ID?) + task detection
│   ├── profiling.py            data overview (stats, chart data, preview)
│   ├── preprocessing.py        which columns to drop + the cleaning ColumnTransformer
│   ├── training.py             checks, 80/20 split, 6 models, scoring, leaderboard
│   ├── importance.py           permutation feature importance
│   ├── predicting.py           one-row prediction from the form
│   ├── explain.py              Gemini call + template fallback + "ask the AI"
│   ├── report.py               HTML report
│   ├── download_samples.py     creates the sample CSVs (run once)
│   ├── smoke_test.py           end-to-end test of every route
│   └── samples/                titanic, california_housing, telco_churn
├── frontend/                   Next.js (JavaScript)
│   ├── app/layout.js           page shell, global CSS
│   ├── app/providers.js        Astryx theme
│   ├── app/page.js             the homepage (/): what the app is, how it is built and deployed
│   ├── app/studio/page.js      the app itself (/studio): remembers the current step and the data
│   ├── components/             one file per screen section (components/home/ = homepage sections)
│   ├── lib/api.js              ALL calls to the backend
│   └── next.config.mjs         forwards /api to FastAPI in development
├── .env.example
└── README.md
```

---

## How the code flows

This section follows one complete journey through the code, from button click to result, file by file.

### A. Loading data: the user clicks the "Titanic passengers" sample

1. **`frontend/components/UploadStep.js`**: `handleSample("titanic")` calls `loadSampleDataset("titanic")`.
2. **`frontend/lib/api.js`**: `loadSampleDataset` sends `POST /api/datasets/sample/titanic`.
3. **`frontend/next.config.mjs`**: the dev server's `rewrites()` forwards anything under `/api/...` to `http://127.0.0.1:8000/api/...`. In production Nginx will do this job.
4. **`backend/main.py`**: `load_sample()` calls `storage.read_sample_bytes()`, then `create_dataset()`.
5. **`backend/storage.py`**:
   - `read_csv_bytes()` decodes the bytes (UTF-8, falling back to Latin-1) and detects the separator.
   - `tidy_text_cells()` trims spaces and turns number-like text into numbers.
   - It then checks the limits.
   - `save_dataset()` writes `data/datasets/<uuid>.csv` and returns the new `dataset_id`.
6. **`backend/profiling.py`**: `profile_dataset()` builds a small summary: types, missing values, stats, histogram bins, top values and 10 preview rows. Each column's type comes from **`column_rules.py`**.
7. The JSON goes back through Next.js to the browser. **`app/studio/page.js`** `handleDatasetLoaded()` stores it as `profile` and moves to step 1.
8. **`components/DataOverview.js`** and **`components/TargetPicker.js`** render from `profile`. Nothing more is fetched.

### B. Training: the user clicks "Train models"

1. **`TargetPicker.js`**: `handleTrain()` calls `trainModels(dataset_id, "Survived", null)` in **`lib/api.js`**, which sends `POST /api/train`.
2. **`main.py`**: `train()` takes `training_lock`, so only one job runs at a time and a second user gets a "busy" message. It then loads the CSV and calls `run_training()`.
3. **`training.py`**: `run_training()` does the following, in order:
   - `drop_rows_without_target()`. Rows with no answer can't be learned from.
   - `choose_task_type()` uses `detect_task_type()` from `column_rules.py`: text, or 10 or fewer whole numbers, means classification; anything else is regression.
   - `check_target()` checks for at least 30 rows and more than one class.
   - `limit_rows()` samples the data down to 50,000 rows.
   - `choose_feature_columns()` (**`preprocessing.py`**) drops ID, date, free-text and constant columns.
   - `prepare_inputs()` fixes the column types, and `LabelEncoder` turns class names into 0, 1, 2…
   - `split_data()` makes a stratified 80/20 split.
   - `train_all_models()` puts each of the 6 models in a `Pipeline([cleaning, model])`, fits it on the 80% and scores it on the 20% with `score_model()`. A crash marks that model "failed" and the rest carry on.
   - `rank_leaderboard()` sorts the models best first.
   - `compute_feature_importance()` (**`importance.py`**) runs permutation importance on the best Pipeline (up to 2,000 rows, 5 repeats). This gives one bar per original column.
   - It builds the form fields, the confusion matrix or scatter data, and the `results` dict.
4. **`storage.py`**: `save_run()` writes `data/runs/<run_id>/model.pkl`, a bundle with the Pipeline, class names and columns. It also writes `results.json`.
5. **`studio/page.js`**: `handleTrained()` stores `results` and shows step 2. **`ResultsSummary.js`**, **`Leaderboard.js`**, **`FeatureImportanceChart.js`** and **`ModelCheckChart.js`** draw from `results`.

### C. Explanation: AiExplanation appears

1. **`components/AiExplanation.js`**: a `useEffect` calls `explainRun(run_id)`, which sends `POST /api/explain/<run_id>`.
2. **`main.py`**: `explain()` loads `results.json`. If an explanation is already saved it returns that and doesn't spend the free quota again. Otherwise it calls `explain_results()`.
3. **`explain.py`**:
   - `build_results_summary()` keeps only the results: task, scores, top columns and row counts. No data rows are included.
   - `ask_gemini()` sends the summary with the prompt from `build_explanation_prompt()`.
   - On any failure (no key, quota, network) it falls back to `template_explanation()`.
4. The text is saved into `results.json` and rendered with Astryx `<Markdown>`.

### D. Prediction and downloads

1. **`components/PredictForm.js`** builds one input per item in `results.form_fields`: a number box with the median, or a dropdown with the known values. "Predict" calls `predict(run_id, values)`, which sends `POST /api/predict/<run_id>`.
2. **`main.py`** → **`storage.load_model()`** (only models this server created; user pickles are never loaded) → **`predicting.py`** `predict_one()`. It turns the form values into a one-row table, runs `pipeline.predict` and `predict_proba`, and maps the class number back to its label.
3. **`components/Downloads.js`** opens `/api/model/<run_id>` (FileResponse with the .pkl) and `/api/report/<run_id>` (**`report.py`** `build_report_html()`).

### Safety rules in the code

- **IDs:** all IDs are random UUIDs, checked by `storage.check_id()` before any file path is built. This blocks `../` tricks.
- **Pickles:** the app never loads a pickle a user uploaded. Uploads must be `.csv`, and only the first 20 MB + 1 byte is read.
- **Report:** every value in the HTML report is escaped.
- **Gemini:** only the results summary is sent to Gemini.

---

## Using the downloaded model

```python
import joblib, pandas as pd
bundle = joblib.load("automl_Survived_model.pkl")   # only load model files you trust
pipeline = bundle["pipeline"]
row = pd.DataFrame([{"Pclass": 3, "Sex": "male", "Age": 22, "SibSp": 1, "Parch": 0, "Fare": 7.25, "Embarked": "S"}])
number = pipeline.predict(row)[0]
print(bundle["classes"][number])     # classification: number -> label
```

Category values must be text, and the same library versions are needed (see `requirements.txt`).

## Limitations

- CSV tabular data only. Date and free-text columns are ignored.
- At most 50,000 rows are used, and models run with default settings (no tuning).
- There is no saved history: files are deleted after 24 hours.
- One training job runs at a time.

## Deployment

Docker, Docker Compose, Nginx and AWS Lightsail are added at the end (see the project plan).
