# smoke_test.py
# Quick end-to-end check of the API WITHOUT starting a server:
#     python smoke_test.py
# It loads the 3 samples plus a deliberately messy CSV, trains, explains,
# predicts and downloads, and prints a short summary of each step.
# (Needs: pip install httpx — FastAPI's TestClient uses it.)

import time

from fastapi.testclient import TestClient

from main import app

MESSY_CSV = (
    "customer id;Age ;Income;City;Signup Date;Notes;Bought\n"
    + "\n".join(
        f"C{i:03d};{'' if i % 7 == 0 else 20 + i % 40};{' ' if i % 11 == 0 else 1000 + (i * 37) % 900};"
        f"{['Lahore', 'Karachi', 'Islamabad', '  Lahore '][i % 4]};2024-0{1 + i % 9}-1{i % 9};note number {i};"
        f"{'yes' if (i * 13) % 5 > 1 else 'no'}"
        for i in range(120)
    )
    + "\n;;;;;;\n"
).encode("latin-1")


def check(response, step):
    if response.status_code != 200:
        raise SystemExit(f"FAILED at {step}: {response.status_code} {response.text[:500]}")
    return response.json()


def run_one(client, profile, target, task_type=None):
    print(f"\n=== {profile['file_name']}  ({profile['rows']} rows, {profile['column_count']} columns) target={target}")
    started = time.perf_counter()
    results = check(client.post("/api/train", json={
        "dataset_id": profile["dataset_id"], "target": target, "task_type": task_type,
    }), "train")
    print(f"task={results['task_type']}  best={results['best_model']}  time={time.perf_counter() - started:.1f}s")
    for row in results["leaderboard"]:
        print(f"  #{row['rank']} {row['model']:<22} score={row['score']}  {row['status']}  {row['train_seconds']}s  {row['error'] or ''}")
    top = ", ".join(f"{f['feature']}={f['importance']}" for f in results["feature_importance"][:5])
    print("  top features:", top)
    print("  dropped:", [d["column"] for d in results["dropped_columns"]])
    print("  warnings:", results["warnings"])

    run_id = results["run_id"]
    explanation = check(client.post(f"/api/explain/{run_id}"), "explain")
    print(f"  explanation source={explanation['source']}  ({len(explanation['text'])} chars)")

    values = {}
    for field in results["form_fields"]:
        values[field["name"]] = field["default"]
    prediction = check(client.post(f"/api/predict/{run_id}", json={"values": values}), "predict")
    print("  prediction for default row:", prediction)

    model = client.get(f"/api/model/{run_id}")
    report = client.get(f"/api/report/{run_id}")
    print(f"  model.pkl {model.status_code} {len(model.content)} bytes, report {report.status_code} {len(report.content)} bytes")


def main():
    with TestClient(app) as client:
        print(check(client.get("/api/health"), "health"))
        samples = check(client.get("/api/samples"), "samples")["samples"]
        for sample in samples:
            profile = check(client.post(f"/api/datasets/sample/{sample['name']}"), "sample")
            run_one(client, profile, sample["target"])

        profile = check(client.post(
            "/api/datasets", files={"file": ("messy.csv", MESSY_CSV, "text/csv")}
        ), "upload messy")
        print("\nmessy columns:", [(c["name"], c["kind"]) for c in profile["columns"]])
        run_one(client, profile, "Bought")

        # Error cases should give clear messages, not crashes.
        print("\nerror checks:")
        print(" ", client.post("/api/train", json={"dataset_id": "../../etc", "target": "x"}).json())
        print(" ", client.post("/api/datasets", files={"file": ("a.txt", b"x", "text/plain")}).json())
        print(" ", client.post("/api/datasets", files={"file": ("a.csv", b"", "text/csv")}).json())
        print(" ", client.post("/api/train", json={"dataset_id": profile["dataset_id"], "target": "City", "task_type": "regression"}).json())


if __name__ == "__main__":
    main()
