// lib/api.js
// EVERY call from the frontend to the backend lives in this one file.
// Each function matches one FastAPI route in backend/main.py.
// Names (dataset_id, run_id, task_type) are the same on both sides.

const API_BASE = "/api";

// Turn a failed response into an Error with the backend's clear message.
async function readResponse(response) {
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (body && typeof body.detail === "string") {
      message = body.detail;
    } else if (body && Array.isArray(body.detail)) {
      // FastAPI validation errors come as a list.
      message = body.detail.map((item) => item.msg).join("; ");
    } else if (response.status === 502 || response.status === 504 || response.status === 500) {
      message = "The server is not reachable or crashed. Is the backend running on port 8000?";
    }
    throw new Error(message);
  }
  return body;
}

async function postJson(path, data) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data || {}),
  });
  return readResponse(response);
}

export async function getHealth() {
  return readResponse(await fetch(`${API_BASE}/health`));
}

export async function listSamples() {
  const body = await readResponse(await fetch(`${API_BASE}/samples`));
  return body.samples;
}

// Upload a CSV file -> { dataset_id, rows, columns, preview, ... }
export async function uploadDataset(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_BASE}/datasets`, { method: "POST", body: formData });
  return readResponse(response);
}

export async function loadSampleDataset(name) {
  return postJson(`/datasets/sample/${encodeURIComponent(name)}`);
}

// Train all models -> results (leaderboard, feature_importance, form_fields, ...)
// task_type: "classification", "regression" or null for automatic.
export async function trainModels(dataset_id, target, task_type) {
  return postJson("/train", { dataset_id, target, task_type });
}

export async function explainRun(run_id, refresh = false) {
  const query = refresh ? "?refresh=true" : "";
  return postJson(`/explain/${run_id}${query}`);
}

export async function askAboutRun(run_id, question) {
  return postJson(`/ask/${run_id}`, { question });
}

export async function predict(run_id, values) {
  return postJson(`/predict/${run_id}`, { values });
}

// Download links are plain URLs: the browser downloads the file itself.
export function modelDownloadUrl(run_id) {
  return `${API_BASE}/model/${run_id}`;
}

export function reportDownloadUrl(run_id) {
  return `${API_BASE}/report/${run_id}`;
}

export function reportViewUrl(run_id) {
  return `${API_BASE}/report/${run_id}?download=false`;
}
