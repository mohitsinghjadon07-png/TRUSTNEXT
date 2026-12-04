"""
TRUSTNEXT - Login Threat Detection Engine

Required CSV columns:
timestamp, username, source_ip, success

Optional columns:
country, device_id, user_agent

Detection type:
Rule-based heuristic detection.
"""

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any
import csv
import io
import ipaddress
import os

import numpy as np

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware


# --------------------------------------------------
# APPLICATION CONFIGURATION
# --------------------------------------------------

app = FastAPI(
    title="TrustNext Detection API",
    version="1.1.0"
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "TRUSTNEXT_FRONTEND_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


REQUIRED_COLUMNS = {
    "timestamp",
    "username",
    "source_ip",
    "success"
}

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_ROWS = 10000

BRUTE_FORCE_WINDOW_SECONDS = 10 * 60


# --------------------------------------------------
# BOOLEAN NORMALIZATION
# --------------------------------------------------

def parse_bool(value: Any) -> bool | None:

    value = str(value).strip().lower()

    if value in {
        "true", "1", "yes", "success", "successful"
    }:
        return True

    if value in {
        "false", "0", "no", "failure", "failed"
    }:
        return False

    return None


# --------------------------------------------------
# TIMESTAMP PARSING
# --------------------------------------------------

def parse_timestamp(value: str):

    if not value:
        return None

    try:

        parsed = datetime.fromisoformat(
            value.strip().replace("Z", "+00:00")
        )

        if parsed.tzinfo is None:
            return parsed.replace(tzinfo=timezone.utc)

        return parsed.astimezone(timezone.utc)

    except ValueError:
        return None


# --------------------------------------------------
# IP VALIDATION
# --------------------------------------------------

def is_public_ip(value: str) -> bool:

    try:

        return ipaddress.ip_address(
            value.strip()
        ).is_global

    except ValueError:

        return False


# --------------------------------------------------
# MAIN DETECTION ENGINE
# --------------------------------------------------

def analyze_rows(rows: list[dict]) -> dict:

    # Dictionary: login history grouped by username.
    user_history = defaultdict(list)

    # Dictionary: failed login timestamps grouped by source IP.
    ip_failure_times = defaultdict(list)

    # Dictionary + Set: unique users associated with each IP.
    ip_users = defaultdict(set)

    # List: normalized login records.
    parsed_rows = []

    # ----------------------------------------------
    # STEP 1: NORMALIZE INPUT RECORDS
    # ----------------------------------------------

    for row_number, raw in enumerate(rows, start=1):

        username = str(
            raw.get("username", "")
        ).strip()

        source_ip = str(
            raw.get("source_ip", "")
        ).strip()

        timestamp = str(
            raw.get("timestamp", "")
        ).strip()

        success = parse_bool(
            raw.get("success", "")
        )

        if not username:

            raise ValueError(
                f"Row {row_number + 1}: username cannot be blank."
            )

        if success is None:

            raise ValueError(
                f"Row {row_number + 1}: invalid success value."
            )

        parsed_time = parse_timestamp(timestamp)

        if parsed_time is None:

            raise ValueError(
                f"Row {row_number + 1}: invalid ISO-8601 timestamp."
            )

        if source_ip:

            try:
                ipaddress.ip_address(source_ip)

            except ValueError:

                raise ValueError(
                    f"Row {row_number + 1}: invalid IP address."
                )

        event = {

            "timestamp": timestamp,

            "parsed_time": parsed_time,

            "username": username,

            "source_ip": source_ip,

            "success": success,

            "country": str(
                raw.get("country", "Unknown")
            ).strip() or "Unknown",

            "device_id": str(
                raw.get("device_id", "")
            ).strip(),

            "user_agent": str(
                raw.get("user_agent", "Unknown")
            ).strip() or "Unknown",

            "row_number": row_number
        }

        parsed_rows.append(event)

        user_history[username].append(event)

        # Do not group missing IP addresses together.
        if source_ip:

            ip_users[source_ip].add(username)

            if not success:

                ip_failure_times[source_ip].append(
                    parsed_time
                )

    # ----------------------------------------------
    # STEP 2: DETECTION THRESHOLDS
    # ----------------------------------------------

    # Tuple: immutable detection configuration.
    thresholds = (5, 4, 80, 55, 25)

    (
        brute_force_limit,
        shared_user_limit,
        critical_cutoff,
        high_cutoff,
        medium_cutoff
    ) = thresholds

    # ----------------------------------------------
    # STEP 3: NUMPY STATISTICS
    # ----------------------------------------------

    success_array = np.array(
        [
            int(event["success"])
            for event in parsed_rows
        ],
        dtype=np.int8
    )

    failure_array = 1 - success_array

    failure_rate = (
        float(np.mean(failure_array))
        if failure_array.size
        else 0.0
    )

    # ----------------------------------------------
    # STEP 4: ANALYZE EACH LOGIN
    # ----------------------------------------------

    results = []

    for event in parsed_rows:

        score = 0

        # List: explainable detection reasons.
        reasons = []

        source_ip = event["source_ip"]

        history = user_history[
            event["username"]
        ]

        previous = [
            item
            for item in history
            if item["row_number"] < event["row_number"]
        ]

        # ------------------------------------------
        # RULE 1: FAILED AUTHENTICATION
        # ------------------------------------------

        if not event["success"]:

            score += 8

            reasons.append(
                "Authentication failure"
            )

        # ------------------------------------------
        # RULE 2: BRUTE-FORCE DETECTION
        # ------------------------------------------

        if source_ip:

            failures_in_window = sum(

                0 <= (
                    event["parsed_time"] - failed_at
                ).total_seconds() <= BRUTE_FORCE_WINDOW_SECONDS

                for failed_at in ip_failure_times[source_ip]
            )

            if failures_in_window >= brute_force_limit:

                score += 35

                reasons.append(
                    f"{failures_in_window} failed attempts "
                    "from this IP within a 10-minute window"
                )

        # ------------------------------------------
        # RULE 3: SHARED IP DETECTION
        # ------------------------------------------

        if source_ip:

            if len(ip_users[source_ip]) >= shared_user_limit:

                score += 18

                reasons.append(
                    "Source IP is associated with multiple usernames"
                )

        # ------------------------------------------
        # RULE 4: NEW IP / DEVICE DETECTION
        # ------------------------------------------

        if previous:

            known_ips = {
                item["source_ip"]
                for item in previous
                if item["source_ip"]
            }

            known_devices = {
                item["device_id"]
                for item in previous
                if item["device_id"]
            }

            if source_ip and source_ip not in known_ips:

                score += 18

                reasons.append(
                    "New source IP for this username"
                )

            if (
                event["device_id"]
                and event["device_id"] not in known_devices
            ):

                score += 16

                reasons.append(
                    "New device identifier for this username"
                )

        elif source_ip and is_public_ip(source_ip):

            score += 4

            reasons.append(
                "No earlier baseline exists in the uploaded data"
            )

        # ------------------------------------------
        # RULE 5: UNUSUAL LOGIN TIME
        # ------------------------------------------

        hour = event["parsed_time"].hour

        if hour < 5 or hour >= 23:

            score += 8

            reasons.append(
                "Login occurred during an unusual UTC hour"
            )

        # ------------------------------------------
        # STEP 5: RISK CLASSIFICATION
        # ------------------------------------------

        score = min(int(score), 100)

        if score >= critical_cutoff:

            severity = "Critical"

        elif score >= high_cutoff:

            severity = "High"

        elif score >= medium_cutoff:

            severity = "Medium"

        else:

            severity = "Low"

        result = {

            "event_id": f"TN-{event['row_number']:05d}",

            "timestamp": event["timestamp"],

            "username": event["username"],

            "source_ip": source_ip or "Unknown",

            "country": event["country"],

            "device_id": event["device_id"] or "Unknown device",

            "user_agent": event["user_agent"],

            "success": event["success"],

            "risk_score": score,

            "severity": severity,

            "reasons": reasons or [
                "No risk indicators detected by the configured rules"
            ]
        }

        results.append(result)

    # ----------------------------------------------
    # STEP 6: SUMMARY STATISTICS
    # ----------------------------------------------

    scores = np.array(
        [
            item["risk_score"]
            for item in results
        ],
        dtype=np.float64
    )

    summary = {

        "total_events": len(results),

        "successful_logins": int(
            np.sum(success_array)
        ),

        "failed_logins": int(
            np.sum(failure_array)
        ),

        "failure_rate": round(
            failure_rate * 100, 2
        ),

        "average_risk": round(
            float(np.mean(scores)), 2
        ) if scores.size else 0,

        "unique_identities": len({
            item["username"]
            for item in parsed_rows
        }),

        "critical": sum(
            item["severity"] == "Critical"
            for item in results
        ),

        "high": sum(
            item["severity"] == "High"
            for item in results
        ),

        "medium": sum(
            item["severity"] == "Medium"
            for item in results
        ),

        "low": sum(
            item["severity"] == "Low"
            for item in results
        )
    }

    # Sort highest-risk events first.
    results.sort(
        key=lambda item: item["risk_score"],
        reverse=True
    )

    return {
        "summary": summary,
        "events": results
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health():

    return {

        "status": "ok",

        "service": "TrustNext Detection API",

        "version": "1.1.0"
    }


# --------------------------------------------------
# CSV ANALYSIS API
# --------------------------------------------------

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):

    if (
        not file.filename
        or not file.filename.lower().endswith(".csv")
    ):

        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    # Read only one byte beyond the maximum allowed size.
    content = await file.read(
        MAX_FILE_BYTES + 1
    )

    if len(content) > MAX_FILE_BYTES:

        raise HTTPException(
            status_code=413,
            detail="CSV exceeds the 5 MB upload limit."
        )

    try:

        decoded = content.decode("utf-8-sig")

        reader = csv.DictReader(
            io.StringIO(decoded)
        )

        if not reader.fieldnames:

            raise HTTPException(
                status_code=400,
                detail="CSV has no header row."
            )

        missing = REQUIRED_COLUMNS - set(
            reader.fieldnames
        )

        if missing:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Missing required columns: "
                    + ", ".join(sorted(missing))
                )
            )

        rows = list(reader)

        if not rows:

            raise HTTPException(
                status_code=400,
                detail="CSV contains no data rows."
            )

        if len(rows) > MAX_ROWS:

            raise HTTPException(
                status_code=413,
                detail=f"Maximum supported rows: {MAX_ROWS}."
            )

        try:

            return analyze_rows(rows)

        except ValueError as exc:

            raise HTTPException(
                status_code=400,
                detail=str(exc)
            ) from exc

    except UnicodeDecodeError as exc:

        raise HTTPException(
            status_code=400,
            detail="CSV must be UTF-8 encoded."
        ) from exc

    except csv.Error as exc:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid CSV: {exc}"
        ) from exc
