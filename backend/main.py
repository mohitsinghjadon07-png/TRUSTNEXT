"""
TrustNext login-risk analysis API.

Expected CSV columns:
timestamp, username, source_ip, success, country, device_id, user_agent
This is a transparent heuristic detector, not a trained ML model.
"""
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any
import csv
import io
import ipaddress
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="TrustNext Detection API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to your deployed frontend origin in production.
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

REQUIRED_COLUMNS = {"timestamp", "username", "source_ip", "success"}
MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_ROWS = 10000

def parse_bool(value: Any) -> bool:
    """Normalize common CSV representations of boolean authentication outcomes."""
    return str(value).strip().lower() in {"true", "1", "yes", "success", "successful"}

def parse_timestamp(value: str):
    """Parse ISO-8601 timestamps and normalize naive timestamps to UTC."""
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed.astimezone(timezone.utc)
    except ValueError:
        return None

def is_public_ip(value: str) -> bool:
    """Return whether an address is globally routable; invalid addresses are not treated as public."""
    try:
        return ipaddress.ip_address(value.strip()).is_global
    except ValueError:
        return False

def analyze_rows(rows: list[dict]) -> dict:
    """
    Score each login with explainable signals.
    Uses list/dict/tuple data structures and NumPy arrays for aggregate statistics.
    """
    user_history: dict[str, list[dict]] = defaultdict(list)
    ip_failures: dict[str, int] = defaultdict(int)
    ip_users: dict[str, set] = defaultdict(set)
    parsed_rows: list[dict] = []

    for row_number, raw in enumerate(rows, start=1):
        # Dictionary: normalized representation of each CSV record.
        event = {
            "timestamp": str(raw.get("timestamp", "")).strip(),
            "username": str(raw.get("username", "unknown")).strip() or "unknown",
            "source_ip": str(raw.get("source_ip", "")).strip(),
            "success": parse_bool(raw.get("success", "")),
            "country": str(raw.get("country", "Unknown")).strip() or "Unknown",
            "device_id": str(raw.get("device_id", "unknown-device")).strip() or "unknown-device",
            "user_agent": str(raw.get("user_agent", "Unknown")).strip() or "Unknown",
            "row_number": row_number,
        }
        event["parsed_time"] = parse_timestamp(event["timestamp"])
        parsed_rows.append(event)
        user_history[event["username"]].append(event)
        ip_users[event["source_ip"]].add(event["username"])
        if not event["success"]:
            ip_failures[event["source_ip"]] += 1

    # Tuple: immutable configuration thresholds (failed attempts, shared users, risk bands).
    thresholds = (5, 4, 80, 55, 25)
    brute_force_limit, shared_user_limit, critical_cutoff, high_cutoff, medium_cutoff = thresholds

    # NumPy array: numeric success/failure telemetry for aggregate metrics.
    success_array = np.array([1 if e["success"] else 0 for e in parsed_rows], dtype=np.int8)
    failure_array = 1 - success_array
    failure_rate = float(np.mean(failure_array)) if len(failure_array) else 0.0

    results = []
    for event in parsed_rows:
        score = 0
        reasons: list[str] = []  # List: explainable detection indicators.
        source_ip = event["source_ip"]
        history = user_history[event["username"]]
        previous = [p for p in history if p["row_number"] < event["row_number"]]

        if not event["success"]:
            score += 8
            reasons.append("Authentication failure")

        if ip_failures[source_ip] >= brute_force_limit:
            score += 35
            reasons.append(f"Source IP has {ip_failures[source_ip]} failed attempts in this file")

        if len(ip_users[source_ip]) >= shared_user_limit:
            score += 18
            reasons.append("Source IP is associated with multiple usernames")

        if previous:
            known_ips = {p["source_ip"] for p in previous}
            known_devices = {p["device_id"] for p in previous}
            if source_ip and source_ip not in known_ips:
                score += 18
                reasons.append("New source IP for this username")
            if event["device_id"] and event["device_id"] not in known_devices:
                score += 16
                reasons.append("New device identifier for this username")
        elif source_ip and is_public_ip(source_ip):
            # First observed login is not inherently malicious; this is a low-confidence signal.
            score += 4
            reasons.append("No earlier baseline exists in the uploaded data")

        # Time anomaly: flag a login outside typical local business hours as a weak signal.
        if event["parsed_time"] and (event["parsed_time"].hour < 5 or event["parsed_time"].hour >= 23):
            score += 8
            reasons.append("Login occurred during an unusual UTC hour")

        score = int(min(score, 100))
        severity = (
            "Critical" if score >= critical_cutoff else
            "High" if score >= high_cutoff else
            "Medium" if score >= medium_cutoff else "Low"
        )
        results.append({
            "event_id": f"TN-{event['row_number']:05d}",
            "timestamp": event["timestamp"],
            "username": event["username"],
            "source_ip": source_ip or "Unknown",
            "country": event["country"],
            "device_id": event["device_id"],
            "user_agent": event["user_agent"],
            "success": event["success"],
            "risk_score": score,
            "severity": severity,
            "reasons": reasons or ["No high-confidence risk indicators in supplied fields"],
        })

    scores = np.array([item["risk_score"] for item in results], dtype=np.float64)
    # Variables + NumPy calculations produce summary statistics used by the UI.
    summary = {
        "total_events": len(results),
        "successful_logins": int(np.sum(success_array)),
        "failed_logins": int(np.sum(failure_array)),
        "failure_rate": round(failure_rate * 100, 2),
        "average_risk": round(float(np.mean(scores)), 2) if scores.size else 0,
        "critical": sum(item["severity"] == "Critical" for item in results),
        "high": sum(item["severity"] == "High" for item in results),
        "medium": sum(item["severity"] == "Medium" for item in results),
        "low": sum(item["severity"] == "Low" for item in results),
    }
    results.sort(key=lambda item: item["risk_score"], reverse=True)
    return {"summary": summary, "events": results}

@app.get("/health")
def health():
    return {"status": "ok", "service": "TrustNext Detection API", "version": "1.0.0"}

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a CSV file.")
    content = await file.read()
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="CSV exceeds the 5 MB upload limit.")
    try:
        decoded = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(decoded))
        if not reader.fieldnames:
            raise HTTPException(status_code=400, detail="CSV has no header row.")
        missing = REQUIRED_COLUMNS - set(reader.fieldnames)
        if missing:
            raise HTTPException(status_code=400, detail=f"Missing required columns: {', '.join(sorted(missing))}")
        rows = list(reader)
        if not rows:
            raise HTTPException(status_code=400, detail="CSV contains no data rows.")
        if len(rows) > MAX_ROWS:
            raise HTTPException(status_code=413, detail=f"Maximum supported rows: {MAX_ROWS}.")
        return analyze_rows(rows)
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded.")
    except csv.Error as exc:
        raise HTTPException(status_code=400, detail=f"Invalid CSV: {exc}")
