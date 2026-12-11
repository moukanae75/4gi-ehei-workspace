"""
4GI-Academy Backend Server (FastAPI + SQLite + Multimodal Workspace Scanner)
Port: 8420
"""

from __future__ import annotations

import json
import mimetypes
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import unicodedata
import uuid
from contextlib import asynccontextmanager, contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterator

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from extractor import extract_preview

# ---------------------------------------------------------------------------
# Paths & Constants
# ---------------------------------------------------------------------------
ACADEMY_DIR = Path(__file__).resolve().parent
WORKSPACE_DIR = ACADEMY_DIR.parent
DATA_DIR = ACADEMY_DIR / "data"
STATIC_DIR = ACADEMY_DIR / "static"
TRANSCRIPTS_DIR = ACADEMY_DIR / "transcripts"
DB_PATH = ACADEMY_DIR / "academy.db"

STATIC_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)
TRANSCRIPTS_DIR.mkdir(parents=True, exist_ok=True)

EXCLUDED_DIR_NAMES = {
    "bin",
    "obj",
    ".vs",
    "node_modules",
    ".git",
    "__pycache__",
    ".idea",
    "4GI-Academy",
}
EXCLUDED_REL_PREFIXES = (
    "4GI-ehei/S1/Programation.NET et ADO.NET/MyMvcApp/wwwroot/lib",
    "4GI-Academy",
)

EXT_TYPE_MAP = {
    # document
    ".pdf": "document",
    ".pptx": "document",
    ".ppt": "document",
    ".docx": "document",
    ".doc": "document",
    ".md": "document",
    ".txt": "document",
    ".rtf": "document",
    # image
    ".jpg": "image",
    ".jpeg": "image",
    ".png": "image",
    ".gif": "image",
    ".webp": "image",
    ".jfif": "image",
    ".bmp": "image",
    ".svg": "image",
    # audio
    ".mp3": "audio",
    ".wav": "audio",
    ".ogg": "audio",
    ".m4a": "audio",
    ".webm": "audio",
    ".aac": "audio",
    ".flac": "audio",
    ".opus": "audio",
    # code
    ".cs": "code",
    ".php": "code",
    ".py": "code",
    ".js": "code",
    ".ts": "code",
    ".ps1": "code",
    ".html": "code",
    ".htm": "code",
    ".css": "code",
    ".cshtml": "code",
    ".java": "code",
    ".sql": "code",
    ".sh": "code",
    ".bat": "code",
    # data
    ".ipynb": "data",
    ".csv": "data",
    ".json": "data",
    ".xlsx": "data",
    ".xls": "data",
    ".xml": "data",
    ".yaml": "data",
    ".yml": "data",
    ".csproj": "data",
    ".sln": "data",
}

EXTRA_MIME_TYPES = {
    ".jfif": "image/jpeg",
    ".webm": "audio/webm",
    ".m4a": "audio/mp4",
    ".opus": "audio/opus",
    ".ogg": "audio/ogg",
    ".flac": "audio/flac",
    ".ipynb": "application/json",
    ".ps1": "text/plain; charset=utf-8",
    ".cs": "text/plain; charset=utf-8",
    ".php": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
}
for _ext, _mime in EXTRA_MIME_TYPES.items():
    mimetypes.add_type(_mime, _ext)


# ---------------------------------------------------------------------------
# Helpers: Unicode & Path Security
# ---------------------------------------------------------------------------
def nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def resolve_workspace_path(rel_path: str) -> Path:
    """Resolve a relative workspace path strictly inside WORKSPACE_DIR."""
    if not rel_path or "\x00" in rel_path:
        raise HTTPException(status_code=400, detail="Chemin invalide.")

    cleaned = rel_path.replace("\\", "/").lstrip("/")
    parts = [p for p in cleaned.split("/") if p]
    if not parts or any(p in ("..", ".") for p in parts):
        raise HTTPException(status_code=403, detail="Accès refusé: traversée de chemin interdite.")

    if parts[0] in (".git", "4GI-Academy"):
        raise HTTPException(status_code=403, detail="Accès refusé à ce dossier système.")

    ws_resolved = WORKSPACE_DIR.resolve()
    candidate = WORKSPACE_DIR.joinpath(*parts)

    # Direct match first, then Unicode NFC/NFD fallback for Windows NTFS names
    if not candidate.exists():
        cur = WORKSPACE_DIR
        for seg in parts:
            next_p = cur / seg
            if next_p.exists():
                cur = next_p
                continue
            target_nfc = nfc(seg).casefold()
            matched = None
            if cur.is_dir():
                for entry in os.scandir(cur):
                    if nfc(entry.name).casefold() == target_nfc:
                        matched = Path(entry.path)
                        break
            if matched is None:
                raise HTTPException(status_code=404, detail=f"Fichier introuvable: {rel_path}")
            cur = matched
        candidate = cur

    resolved = candidate.resolve()
    if not resolved.is_relative_to(ws_resolved):
        raise HTTPException(status_code=403, detail="Accès refusé hors de l'espace de travail.")
    if not resolved.is_file():
        raise HTTPException(status_code=404, detail="La ressource demandée n'est pas un fichier.")
    return resolved


# ---------------------------------------------------------------------------
# JSON Data Loaders (Dynamic & Resilient)
# ---------------------------------------------------------------------------
def _load_json(path: Path, default: Any) -> Any:
    if not path.is_file():
        return default
    try:
        with open(path, "r", encoding="utf-8-sig") as fh:
            return json.load(fh)
    except Exception:
        return default


def load_registry() -> list[dict[str, Any]]:
    data = _load_json(DATA_DIR / "modules_registry.json", {})
    return data.get("modules", []) if isinstance(data, dict) else []


def load_timetable() -> dict[str, Any]:
    return _load_json(DATA_DIR / "timetable.json", {"days": [], "study_recommendations": []})


def load_glossary() -> dict[str, Any]:
    return _load_json(DATA_DIR / "glossary_fr_ar.json", {"categories": [], "decoder_drills": []})


def load_dojo() -> dict[str, Any]:
    return _load_json(DATA_DIR / "tech_labs.json", {"tracks": []})


def load_all_curricula() -> dict[str, dict[str, Any]]:
    merged: dict[str, dict[str, Any]] = {}
    for p in sorted(DATA_DIR.glob("curriculum_*.json")):
        part = _load_json(p, {})
        if isinstance(part, dict):
            for mod_id, payload in part.items():
                if isinstance(payload, dict):
                    merged[mod_id] = payload
    return merged


# ---------------------------------------------------------------------------
# SQLite Database & Auto-Seeding
# ---------------------------------------------------------------------------
@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS step_progress (
                module_id TEXT NOT NULL,
                step_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'in_progress',
                score REAL NOT NULL DEFAULT 0,
                attempts INTEGER NOT NULL DEFAULT 0,
                used_remediation INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (module_id, step_id)
            );

            CREATE TABLE IF NOT EXISTS exam_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                module_id TEXT NOT NULL,
                score REAL NOT NULL,
                total_points REAL NOT NULL,
                duration_sec INTEGER NOT NULL DEFAULT 0,
                details_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                module_id TEXT NOT NULL,
                resource_path TEXT NOT NULL DEFAULT '',
                timestamp_sec REAL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS flashcards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                module_id TEXT NOT NULL,
                front_fr TEXT NOT NULL,
                front_ar TEXT NOT NULL DEFAULT '',
                back_ar TEXT NOT NULL,
                tag TEXT NOT NULL DEFAULT '',
                ease_factor REAL NOT NULL DEFAULT 2.5,
                interval_days INTEGER NOT NULL DEFAULT 0,
                repetitions INTEGER NOT NULL DEFAULT 0,
                next_review TEXT NOT NULL,
                last_reviewed TEXT,
                seed_key TEXT UNIQUE
            );

            CREATE TABLE IF NOT EXISTS dojo_progress (
                lab_id TEXT PRIMARY KEY,
                completed INTEGER NOT NULL DEFAULT 1,
                code TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS study_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                module_id TEXT NOT NULL DEFAULT '',
                minutes INTEGER NOT NULL,
                session_date TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS learning_journal (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entry_type TEXT NOT NULL DEFAULT 'mistake',
                module_id TEXT NOT NULL DEFAULT 'general',
                language_tag TEXT NOT NULL DEFAULT '',
                title TEXT NOT NULL,
                wrong_or_question TEXT NOT NULL DEFAULT '',
                fix_or_answer TEXT NOT NULL,
                prevention_rule TEXT NOT NULL DEFAULT '',
                resolved INTEGER NOT NULL DEFAULT 0,
                review_count INTEGER NOT NULL DEFAULT 0,
                seed_key TEXT UNIQUE,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )


def sync_seed_flashcards() -> None:
    """Idempotently seed flashcards from all loaded curriculum_*.json files."""
    curricula = load_all_curricula()
    if not curricula:
        return
    today = date.today().isoformat()
    with get_db() as conn:
        for mod_id, curr in curricula.items():
            cards = curr.get("flashcards", [])
            if not isinstance(cards, list):
                continue
            for idx, card in enumerate(cards):
                if not isinstance(card, dict):
                    continue
                front_fr = str(card.get("front_fr", "")).strip()
                front_ar = str(card.get("front_ar", "")).strip()
                back_ar = str(card.get("back_ar", "")).strip()
                tag = str(card.get("tag", "")).strip()
                if not (front_fr or front_ar) or not back_ar:
                    continue
                seed_key = f"{mod_id}::{idx}::{nfc(front_fr)[:80]}"
                conn.execute(
                    """
                    INSERT OR IGNORE INTO flashcards
                    (module_id, front_fr, front_ar, back_ar, tag, ease_factor, interval_days, repetitions, next_review, seed_key)
                    VALUES (?, ?, ?, ?, ?, 2.5, 0, 0, ?, ?)
                    """,
                    (mod_id, front_fr, front_ar, back_ar, tag, today, seed_key),
                )


# ---------------------------------------------------------------------------
# Workspace Resource Scanner
# ---------------------------------------------------------------------------
_REC_TS_RE = re.compile(r"(?:REC_)?(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})", re.IGNORECASE)

_KEYWORD_MODULE_RULES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"(dotnet|ado\.?net|csharp|c#|aspnet|razor|mvc|mani)", re.I), "s1-dotnet-ado"),
    (re.compile(r"(symfony|twig|doctrine|khadiri)", re.I), "s1-symfony"),
    (re.compile(r"(usine|haddouti|maven|junit|sonarqube)", re.I), "s1-devops-usine"),
    (re.compile(r"(docker|ansible|prometheus|grafana|devops)", re.I), "s2-devops-avance"),
    (re.compile(r"(nosql|mongo|sql3|benkoudad|bdd)", re.I), "s1-bd-nosql"),
    (re.compile(r"(parallel|reparti|berraajaa|mpi|socket|thread)", re.I), "s1-parallel-dist"),
    (re.compile(r"(reseau|securite|subnet|vlan|abad|firewall)", re.I), "s1-reseaux-sec"),
    (re.compile(r"(pfa|soutenance)", re.I), "s1-pfa"),
    (re.compile(r"(mouhib|adaboost|gradient.?boost|cnn|acp|foret)", re.I), "s2-ia-avancee"),
    (re.compile(r"(chehabi|numpy|naive.?bayes|regression|\bia\b)", re.I), "s1-tech-ia"),
    (re.compile(r"(langue|anglais|francais|salehi|fasla)", re.I), "s2-langues"),
    (re.compile(r"(spring|springboot)", re.I), "s2-springboot"),
    (re.compile(r"(aws|cloud|ec2|rds|iam)", re.I), "s2-cloud-aws"),
    (re.compile(r"(bigdata|datamining|hadoop|spark)", re.I), "s2-bigdata-dm"),
    (re.compile(r"(entrepren|gestion.?projet)", re.I), "s2-entrepreneuriat"),
]


def _parse_hhmm(hhmm: str) -> int | None:
    m = re.match(r"^\s*(\d{1,2})[h:](\d{2})\s*$", str(hhmm), re.I)
    if not m:
        return None
    return int(m.group(1)) * 60 + int(m.group(2))


def _parse_iso_date(d_str: str | None) -> date | None:
    if not d_str:
        return None
    try:
        return date.fromisoformat(d_str)
    except ValueError:
        return None


def _extract_rec_timestamp(name: str) -> datetime | None:
    m = _REC_TS_RE.search(name)
    if not m:
        return None
    try:
        return datetime(
            int(m.group(1)),
            int(m.group(2)),
            int(m.group(3)),
            int(m.group(4)),
            int(m.group(5)),
            int(m.group(6)),
        )
    except ValueError:
        return None


def _match_module_by_timetable(dt: datetime, timetable: dict[str, Any]) -> str | None:
    day_idx = dt.weekday()
    rec_mins = dt.hour * 60 + dt.minute
    rec_date = dt.date()

    day_obj = next((d for d in timetable.get("days", []) if d.get("day_index") == day_idx), None)
    if not day_obj:
        return None

    candidates: list[tuple[int, str]] = []
    for sess in day_obj.get("sessions", []):
        start_m = _parse_hhmm(sess.get("start", ""))
        end_m = _parse_hhmm(sess.get("end", ""))
        if start_m is None or end_m is None:
            continue
        if not (start_m - 30 <= rec_mins <= end_m + 15):
            continue

        alt = sess.get("alternating_sessions")
        if isinstance(alt, list) and alt:
            chosen = None
            for sub in alt:
                sd = _parse_iso_date(sub.get("start_date"))
                ed = _parse_iso_date(sub.get("end_date"))
                if sd and ed and sd <= rec_date <= ed:
                    chosen = sub.get("module_id")
                    break
            if not chosen:
                chosen = alt[0].get("module_id")
            if chosen:
                candidates.append((abs(rec_mins - start_m), chosen))
            continue

        mod_id = sess.get("module_id")
        if not mod_id:
            continue
        sd = _parse_iso_date(sess.get("start_date"))
        ed = _parse_iso_date(sess.get("end_date"))
        if sd and ed and not (sd <= rec_date <= ed):
            continue
        if sd and not ed and rec_date < sd:
            continue
        candidates.append((abs(rec_mins - start_m), mod_id))

    if not candidates:
        return None
    candidates.sort(key=lambda item: item[0])
    return candidates[0][1]


def _auto_match_loose_file(
    rel_posix: str,
    name: str,
    st: os.stat_result | None,
    timetable: dict[str, Any],
) -> tuple[str | None, datetime | None]:
    rec_dt = _extract_rec_timestamp(name)
    if rec_dt is not None:
        mod_id = _match_module_by_timetable(rec_dt, timetable)
        if mod_id:
            return mod_id, rec_dt

    norm_name = nfc(name).casefold()
    for pattern, mod_id in _KEYWORD_MODULE_RULES:
        if pattern.search(norm_name):
            return mod_id, rec_dt

    # Fallback: for loose files dropped inside 4GI-ehei/S1 or 4GI-ehei/S2, match mtime against timetable
    if st is not None and rel_posix.startswith(("4GI-ehei/S1/", "4GI-ehei/S2/")):
        mtime_dt = datetime.fromtimestamp(st.st_mtime)
        mod_id = _match_module_by_timetable(mtime_dt, timetable)
        if mod_id:
            return mod_id, rec_dt

    return None, rec_dt


def _classify_resource(rel_posix: str, ext: str, category_hint: str) -> str:
    if category_hint == "audio" and ext == ".webm":
        return "audio"
    return EXT_TYPE_MAP.get(ext, "other")


def _infer_category(rel_posix: str, folder_prefix: str | None, rtype_hint: str = "") -> str:
    if folder_prefix and rel_posix.startswith(folder_prefix + "/"):
        sub = rel_posix[len(folder_prefix) + 1 :]
        first_seg = sub.split("/", 1)[0] if "/" in sub else ""
        low = first_seg.lower()
        if low in ("cours", "tp", "exam", "images", "audio", "docs"):
            return first_seg
    parts_low = [p.lower() for p in rel_posix.split("/")]
    for cand in ("cours", "tp", "exam", "images", "audio", "docs"):
        if cand in parts_low:
            return cand
    if rtype_hint == "audio":
        return "audio"
    if rtype_hint == "image":
        return "images"
    return "general"


def scan_workspace_resources() -> list[dict[str, Any]]:
    modules = load_registry()
    timetable = load_timetable()

    # Build lookup tables with NFC-normalized keys
    extra_file_map: dict[str, str] = {}
    folder_entries: list[tuple[str, str, str]] = []  # (nfc_folder_lower, raw_folder, module_id)
    for mod in modules:
        mod_id = mod["id"]
        fp = mod.get("folder_path", "").strip("/")
        if fp:
            folder_entries.append((nfc(fp).casefold(), fp, mod_id))
        for ef in mod.get("extra_files", []):
            extra_file_map[nfc(ef.strip("/")).casefold()] = mod_id

    # Sort folders longest first
    folder_entries.sort(key=lambda x: len(x[0]), reverse=True)

    resources: list[dict[str, Any]] = []
    excluded_prefixes_norm = tuple(nfc(p).casefold() for p in EXCLUDED_REL_PREFIXES)

    def _walk(dir_path: Path, rel_parts: list[str]) -> None:
        try:
            entries = sorted(os.scandir(dir_path), key=lambda e: e.name.lower())
        except OSError:
            return

        for entry in entries:
            name = entry.name
            if entry.is_dir(follow_symlinks=False):
                if name in EXCLUDED_DIR_NAMES:
                    continue
                child_rel = "/".join(rel_parts + [name])
                child_norm = nfc(child_rel).casefold()
                if any(child_norm == pref or child_norm.startswith(pref + "/") for pref in excluded_prefixes_norm):
                    continue
                _walk(Path(entry.path), rel_parts + [name])
            elif entry.is_file(follow_symlinks=False):
                rel_posix = "/".join(rel_parts + [name])
                rel_norm = nfc(rel_posix).casefold()
                ext = Path(name).suffix.lower()

                try:
                    st: os.stat_result | None = entry.stat()
                    size_bytes = st.st_size
                    mtime_iso = datetime.fromtimestamp(st.st_mtime, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                except OSError:
                    st = None
                    size_bytes = 0
                    mtime_iso = ""

                # Match extra_files first, then module folder prefix, then timetable/keyword auto-match
                matched_mod_id = extra_file_map.get(rel_norm)
                matched_folder: str | None = None
                if matched_mod_id is None:
                    for folder_norm, raw_folder, mod_id in folder_entries:
                        if rel_norm.startswith(folder_norm + "/"):
                            matched_mod_id = mod_id
                            matched_folder = raw_folder
                            break

                rec_dt = _extract_rec_timestamp(name)
                if matched_mod_id is None:
                    if rel_norm == "emploi-du-temp.jpeg":
                        matched_mod_id = "general"
                    else:
                        auto_mod_id, rec_dt = _auto_match_loose_file(rel_posix, name, st, timetable)
                        matched_mod_id = auto_mod_id or "general"

                prelim_type = EXT_TYPE_MAP.get(ext, "other")
                category = _infer_category(rel_posix, matched_folder, prelim_type)
                rtype = _classify_resource(rel_posix, ext, category)

                item: dict[str, Any] = {
                    "id": rel_posix,
                    "name": name,
                    "path": rel_posix,
                    "module_id": matched_mod_id,
                    "category": category,
                    "type": rtype,
                    "ext": ext,
                    "size_bytes": size_bytes,
                    "modified_at": mtime_iso,
                }

                if rtype == "audio":
                    if rec_dt is not None:
                        item["recorded_at"] = rec_dt.strftime("%Y-%m-%dT%H:%M:%S")
                        item["display_title"] = f"تسجيل حصة {rec_dt.strftime('%Y-%m-%d')} ({rec_dt.strftime('%H:%M')})"
                    elif st is not None:
                        local_dt = datetime.fromtimestamp(st.st_mtime)
                        item["recorded_at"] = local_dt.strftime("%Y-%m-%dT%H:%M:%S")
                        item["display_title"] = f"{Path(name).stem} — {local_dt.strftime('%Y-%m-%d (%H:%M)')}"
                    else:
                        item["recorded_at"] = mtime_iso
                        item["display_title"] = Path(name).stem

                resources.append(item)

    _walk(WORKSPACE_DIR, [])
    return resources


# ---------------------------------------------------------------------------
# Curriculum & Progress Metrics Helpers
# ---------------------------------------------------------------------------
def _count_curriculum_steps(curr: dict[str, Any] | None) -> int:
    if not curr:
        return 0
    return sum(len(ch.get("steps", [])) for ch in curr.get("chapters", []) if isinstance(ch, dict))


def _compute_streak_days(dates_desc: list[str]) -> int:
    if not dates_desc:
        return 0
    unique_dates = sorted({date.fromisoformat(d) for d in dates_desc if d}, reverse=True)
    if not unique_dates:
        return 0
    today = date.today()
    if (today - unique_dates[0]).days > 1:
        return 0
    streak = 1
    for i in range(1, len(unique_dates)):
        if (unique_dates[i - 1] - unique_dates[i]).days == 1:
            streak += 1
        else:
            break
    return streak


def build_modules_summary() -> list[dict[str, Any]]:
    modules = load_registry()
    curricula = load_all_curricula()
    resources = scan_workspace_resources()
    today = date.today().isoformat()

    res_counts_by_mod: dict[str, dict[str, int]] = {}
    for r in resources:
        mid = r["module_id"]
        bucket = res_counts_by_mod.setdefault(
            mid, {"documents": 0, "images": 0, "audio": 0, "code_data": 0, "total": 0}
        )
        t = r["type"]
        if t == "document":
            bucket["documents"] += 1
        elif t == "image":
            bucket["images"] += 1
        elif t == "audio":
            bucket["audio"] += 1
        elif t in ("code", "data"):
            bucket["code_data"] += 1
        bucket["total"] += 1

    with get_db() as conn:
        step_rows = conn.execute("SELECT module_id, step_id, status FROM step_progress").fetchall()
        exam_rows = conn.execute(
            "SELECT module_id, MAX(score * 100.0 / CASE WHEN total_points > 0 THEN total_points ELSE 20 END) AS best_pct FROM exam_attempts GROUP BY module_id"
        ).fetchall()
        due_rows = conn.execute(
            "SELECT module_id, COUNT(*) AS due_cnt FROM flashcards WHERE next_review <= ? GROUP BY module_id",
            (today,),
        ).fetchall()

    mastered_by_mod: dict[str, int] = {}
    remediation_by_mod: dict[str, int] = {}
    for row in step_rows:
        mid = row["module_id"]
        if row["status"] == "mastered":
            mastered_by_mod[mid] = mastered_by_mod.get(mid, 0) + 1
        elif row["status"] == "needs_remediation":
            remediation_by_mod[mid] = remediation_by_mod.get(mid, 0) + 1

    exam_best_by_mod = {r["module_id"]: round(float(r["best_pct"]), 1) for r in exam_rows}
    due_by_mod = {r["module_id"]: int(r["due_cnt"]) for r in due_rows}

    result: list[dict[str, Any]] = []
    for mod in modules:
        mid = mod["id"]
        curr = curricula.get(mid)
        steps_total = _count_curriculum_steps(curr)
        steps_mastered = mastered_by_mod.get(mid, 0)
        steps_remediation = remediation_by_mod.get(mid, 0)
        rc = res_counts_by_mod.get(mid, {"documents": 0, "images": 0, "audio": 0, "code_data": 0, "total": 0})
        exam_best = exam_best_by_mod.get(mid)

        step_pct = (steps_mastered / steps_total * 100.0) if steps_total > 0 else 0.0
        if exam_best is not None:
            readiness_pct = round(0.7 * step_pct + 0.3 * exam_best, 1)
        else:
            readiness_pct = round(step_pct, 1)

        enriched = dict(mod)
        enriched.update(
            {
                "has_curriculum": curr is not None,
                "estimated_hours": curr.get("estimated_hours", 8) if curr else 8,
                "chapters_count": len(curr.get("chapters", [])) if curr else 0,
                "steps_total": steps_total,
                "steps_mastered": steps_mastered,
                "steps_needs_remediation": steps_remediation,
                "readiness_pct": min(100.0, readiness_pct),
                "exam_best_pct": exam_best,
                "flashcards_due": due_by_mod.get(mid, 0),
                "resource_counts": rc,
            }
        )
        result.append(enriched)
    return result


def build_global_stats() -> dict[str, Any]:
    modules = build_modules_summary()
    today = date.today().isoformat()
    with get_db() as conn:
        study_rows = conn.execute("SELECT minutes, session_date FROM study_sessions").fetchall()
        dojo_cnt = conn.execute("SELECT COUNT(*) FROM dojo_progress WHERE completed = 1").fetchone()[0]
        notes_cnt = conn.execute("SELECT COUNT(*) FROM notes").fetchone()[0]
        due_cards = conn.execute("SELECT COUNT(*) FROM flashcards WHERE next_review <= ?", (today,)).fetchone()[0]
        total_cards = conn.execute("SELECT COUNT(*) FROM flashcards").fetchone()[0]
        exams_taken = conn.execute("SELECT COUNT(*) FROM exam_attempts").fetchone()[0]

    total_minutes = sum(int(r["minutes"]) for r in study_rows)
    today_minutes = sum(int(r["minutes"]) for r in study_rows if r["session_date"] == today)
    streak_days = _compute_streak_days([r["session_date"] for r in study_rows])
    total_steps = sum(m["steps_total"] for m in modules)
    mastered_steps = sum(m["steps_mastered"] for m in modules)
    avg_readiness = round(sum(m["readiness_pct"] for m in modules) / len(modules), 1) if modules else 0.0

    return {
        "total_minutes": total_minutes,
        "today_minutes": today_minutes,
        "streak_days": streak_days,
        "total_steps": total_steps,
        "mastered_steps": mastered_steps,
        "avg_readiness_pct": avg_readiness,
        "dojo_completed": int(dojo_cnt),
        "notes_count": int(notes_cnt),
        "flashcards_due": int(due_cards),
        "flashcards_total": int(total_cards),
        "exams_taken": int(exams_taken),
    }


def export_journal_markdown() -> Path:
    """Synchronize learning_journal SQLite entries into TP/JOURNAL_ERREURS_ET_QUESTIONS.md."""
    journal_md_path = WORKSPACE_DIR / "TP" / "JOURNAL_ERREURS_ET_QUESTIONS.md"
    journal_md_path.parent.mkdir(parents=True, exist_ok=True)
    with get_db() as conn:
        rows = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM learning_journal ORDER BY resolved ASC, id DESC"
            ).fetchall()
        ]

    sections = [
        ("mistake", "## 1. أخطاء برمجية وقعتُ فيها وكيف أتجنب تكرارها (Mistakes & Golden Rules)"),
        ("question", "## 2. أسئلتي المفاهيمية وإجاباتها المركزة (Questions & Answers)"),
        ("observation", "## 3. ملاحظات هندسية وتقنية مهمة (Engineering Observations)"),
    ]
    lines = [
        "# 🛡️ سجل أخطائي وأسئلتي وملاحظاتي الهندسية (4GI Learning Journal)",
        "",
        "> يتم تحديث هذا الملف تلقائياً من قاعدة بيانات `4GI-Academy` (`academy.db`) لضمان عدم تكرار أي خطأ ومراجعة كل سؤال وملاحظة.",
        "",
    ]
    for kind, heading in sections:
        lines.append(heading)
        lines.append("")
        subset = [r for r in rows if r["entry_type"] == kind]
        if not subset:
            lines.append("_لا توجد عناصر مسجلة في هذا القسم بعد._")
            lines.append("")
            continue
        for r in subset:
            status = "✅ تم الإتقان" if r["resolved"] else "📌 قيد المراجعة"
            lang = f" | `{r['language_tag']}`" if r["language_tag"] else ""
            lines.append(f"### [{status}] {r['title']} (`{r['module_id']}`{lang})")
            if r["wrong_or_question"]:
                label = "السؤال / المشكل:" if kind == "question" else "الخطأ / الملاحظة:"
                lines.append(f"- **{label}** {r['wrong_or_question']}")
            lines.append(f"- **الحل / الإجابة:** {r['fix_or_answer']}")
            if r["prevention_rule"]:
                lines.append(f"- **القاعدة الذهبية لمنع التكرار:** {r['prevention_rule']}")
            lines.append("")

    journal_md_path.write_text("\n".join(lines), encoding="utf-8")
    return journal_md_path


def sync_seed_journal() -> None:
    """Idempotently seed learning_journal from DATA_DIR/learning_journal_seed.json."""
    seed_path = DATA_DIR / "learning_journal_seed.json"
    if not seed_path.is_file():
        return
    try:
        items = json.loads(seed_path.read_text(encoding="utf-8"))
    except Exception:
        return
    if not isinstance(items, list):
        return

    now = utc_now_iso()
    inserted = False
    with get_db() as conn:
        for item in items:
            if not isinstance(item, dict):
                continue
            seed_key = str(item.get("seed_key", "")).strip()
            title = str(item.get("title", "")).strip()
            fix_or_answer = str(item.get("fix_or_answer", "")).strip()
            if not seed_key or not title or not fix_or_answer:
                continue
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO learning_journal
                (entry_type, module_id, language_tag, title, wrong_or_question, fix_or_answer, prevention_rule, resolved, review_count, seed_key, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)
                """,
                (
                    str(item.get("entry_type", "mistake")).strip() or "mistake",
                    str(item.get("module_id", "general")).strip() or "general",
                    str(item.get("language_tag", "")).strip(),
                    title,
                    str(item.get("wrong_or_question", "")).strip(),
                    fix_or_answer,
                    str(item.get("prevention_rule", "")).strip(),
                    seed_key,
                    now,
                    now,
                ),
            )
            if cur.rowcount > 0:
                inserted = True

    md_path = WORKSPACE_DIR / "TP" / "JOURNAL_ERREURS_ET_QUESTIONS.md"
    if inserted or not md_path.is_file():
        export_journal_markdown()


# ---------------------------------------------------------------------------
# FastAPI App & Lifecycle
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    sync_seed_flashcards()
    sync_seed_journal()
    yield


app = FastAPI(title="4GI-Academy API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", response_class=HTMLResponse)
def serve_index():
    index_file = STATIC_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(str(index_file), media_type="text/html; charset=utf-8")
    return HTMLResponse(
        "<h1>4GI-Academy Backend Actif</h1><p>Frontend en cours de construction dans <code>4GI-Academy/static/index.html</code>.</p>"
    )


# ---------------------------------------------------------------------------
# Request Models
# ---------------------------------------------------------------------------
class StepProgressIn(BaseModel):
    module_id: str
    step_id: str
    status: str = Field(default="mastered")
    score: float = Field(default=100.0)
    attempts: int = Field(default=1)
    used_remediation: bool = Field(default=False)


class ExamAttemptIn(BaseModel):
    module_id: str
    score: float
    total_points: float = Field(default=20.0)
    duration_sec: int = Field(default=0)
    details: Any = Field(default_factory=dict)


class NoteIn(BaseModel):
    module_id: str
    resource_path: str = ""
    timestamp_sec: float | None = None
    content: str


class FlashcardIn(BaseModel):
    module_id: str
    front_fr: str
    front_ar: str = ""
    back_ar: str
    tag: str = ""


class FlashcardReviewIn(BaseModel):
    quality: int = Field(ge=0, le=5)


class DojoCompleteIn(BaseModel):
    lab_id: str
    code: str = ""


class DojoRunIn(BaseModel):
    language: str
    code: str


class PomodoroLogIn(BaseModel):
    module_id: str = "general"
    minutes: int = Field(ge=1, le=600)


class JournalEntryIn(BaseModel):
    entry_type: str = Field(default="mistake")
    module_id: str = Field(default="general")
    language_tag: str = Field(default="")
    title: str
    wrong_or_question: str = Field(default="")
    fix_or_answer: str
    prevention_rule: str = Field(default="")
    create_flashcard: bool = Field(default=False)


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/health")
def api_health() -> dict[str, Any]:
    sync_seed_flashcards()
    modules = load_registry()
    resources = scan_workspace_resources()
    curricula = load_all_curricula()
    return {
        "status": "ok",
        "modules_count": len(modules),
        "resources_count": len(resources),
        "curriculum_loaded": len(curricula),
    }


@app.get("/api/bootstrap")
def api_bootstrap() -> dict[str, Any]:
    sync_seed_flashcards()
    timetable = load_timetable()
    modules = build_modules_summary()
    stats = build_global_stats()
    glossary = load_glossary()
    dojo = load_dojo()

    glossary_count = sum(len(cat.get("entries", [])) for cat in glossary.get("categories", []))
    dojo_tracks_count = len(dojo.get("tracks", []))
    return {
        "timetable": timetable,
        "modules": modules,
        "stats": stats,
        "glossary_count": glossary_count,
        "dojo_tracks_count": dojo_tracks_count,
    }


@app.get("/api/timetable")
def api_timetable() -> dict[str, Any]:
    tt = load_timetable()
    modules = build_modules_summary()
    # Add adaptive priority focus based on lowest readiness among timetable S1 modules
    s1_on_tt = [m for m in modules if m.get("on_s1_timetable")]
    s1_on_tt.sort(key=lambda m: (m["readiness_pct"], -m["steps_needs_remediation"]))
    adaptive_focus = [
        {
            "module_id": m["id"],
            "title_ar": m["title_ar"],
            "title_fr": m["title_fr"],
            "readiness_pct": m["readiness_pct"],
            "flashcards_due": m["flashcards_due"],
        }
        for m in s1_on_tt[:3]
    ]
    out = dict(tt)
    out["adaptive_focus"] = adaptive_focus
    return out


@app.get("/api/modules")
def api_modules() -> list[dict[str, Any]]:
    return build_modules_summary()


@app.get("/api/modules/{module_id}")
def api_module_detail(module_id: str) -> dict[str, Any]:
    sync_seed_flashcards()
    modules = build_modules_summary()
    mod = next((m for m in modules if m["id"] == module_id), None)
    if mod is None:
        raise HTTPException(status_code=404, detail=f"Module inconnu: {module_id}")

    curricula = load_all_curricula()
    curriculum = curricula.get(module_id)
    resources = [r for r in scan_workspace_resources() if r["module_id"] == module_id]
    today = date.today().isoformat()

    with get_db() as conn:
        step_rows = conn.execute(
            "SELECT step_id, status, score, attempts, used_remediation, updated_at FROM step_progress WHERE module_id = ?",
            (module_id,),
        ).fetchall()
        notes_rows = conn.execute(
            "SELECT id, module_id, resource_path, timestamp_sec, content, created_at FROM notes WHERE module_id = ? ORDER BY id DESC",
            (module_id,),
        ).fetchall()
        fc_rows = conn.execute(
            "SELECT * FROM flashcards WHERE module_id = ? ORDER BY next_review ASC, id ASC",
            (module_id,),
        ).fetchall()
        exam_rows = conn.execute(
            "SELECT id, module_id, score, total_points, duration_sec, details_json, created_at FROM exam_attempts WHERE module_id = ? ORDER BY id DESC",
            (module_id,),
        ).fetchall()

    steps_map = {
        r["step_id"]: {
            "step_id": r["step_id"],
            "status": r["status"],
            "score": r["score"],
            "attempts": r["attempts"],
            "used_remediation": bool(r["used_remediation"]),
            "updated_at": r["updated_at"],
        }
        for r in step_rows
    }

    flashcards = []
    for r in fc_rows:
        d = dict(r)
        d["is_due"] = d["next_review"] <= today
        flashcards.append(d)

    exam_attempts = []
    for r in exam_rows:
        try:
            details = json.loads(r["details_json"])
        except Exception:
            details = {}
        exam_attempts.append(
            {
                "id": r["id"],
                "module_id": r["module_id"],
                "score": r["score"],
                "total_points": r["total_points"],
                "duration_sec": r["duration_sec"],
                "details": details,
                "created_at": r["created_at"],
            }
        )

    return {
        "module": mod,
        "curriculum": curriculum,
        "resources": resources,
        "progress": {
            "steps": steps_map,
            "steps_total": mod["steps_total"],
            "steps_mastered": mod["steps_mastered"],
            "readiness_pct": mod["readiness_pct"],
        },
        "notes": [dict(r) for r in notes_rows],
        "flashcards": flashcards,
        "exam_attempts": exam_attempts,
    }


@app.get("/api/resources")
def api_resources(
    module_id: str | None = Query(default=None),
    type: str | None = Query(default=None),
    q: str | None = Query(default=None),
) -> list[dict[str, Any]]:
    items = scan_workspace_resources()
    if module_id:
        items = [r for r in items if r["module_id"] == module_id]
    if type and type != "all":
        if type == "code_data":
            items = [r for r in items if r["type"] in ("code", "data")]
        else:
            items = [r for r in items if r["type"] == type]
    if q:
        needle = nfc(q).casefold().strip()
        items = [
            r
            for r in items
            if needle in nfc(r["name"]).casefold() or needle in nfc(r["path"]).casefold()
        ]
    return items


@app.get("/api/resources/file")
def api_resource_file(request: Request, path: str = Query(...)):
    resolved = resolve_workspace_path(path)
    ext = resolved.suffix.lower()
    mime_type = EXTRA_MIME_TYPES.get(ext) or mimetypes.guess_type(str(resolved))[0] or "application/octet-stream"
    file_size = resolved.stat().st_size

    range_header = request.headers.get("range")
    if range_header:
        match = re.match(r"bytes=(\d*)-(\d*)", range_header.strip())
        if not match or (not match.group(1) and not match.group(2)):
            raise HTTPException(status_code=416, detail="En-tête Range invalide.")
        start_str, end_str = match.groups()
        if not start_str and end_str:
            suffix_len = int(end_str)
            if suffix_len <= 0 or file_size == 0:
                raise HTTPException(
                    status_code=416,
                    detail="Plage d'octets demandée hors limites.",
                    headers={"Content-Range": f"bytes */{file_size}"},
                )
            start = max(0, file_size - suffix_len)
            end = file_size - 1
        else:
            start = int(start_str)
            end = int(end_str) if end_str else file_size - 1
        if start >= file_size or end < start:
            raise HTTPException(
                status_code=416,
                detail="Plage d'octets demandée hors limites.",
                headers={"Content-Range": f"bytes */{file_size}"},
            )
        end = min(end, file_size - 1)
        chunk_len = end - start + 1

        def _iter_file():
            with open(resolved, "rb") as fh:
                fh.seek(start)
                remaining = chunk_len
                while remaining > 0:
                    buf = fh.read(min(65536, remaining))
                    if not buf:
                        break
                    remaining -= len(buf)
                    yield buf

        headers = {
            "Content-Range": f"bytes {start}-{end}/{file_size}",
            "Accept-Ranges": "bytes",
            "Content-Length": str(chunk_len),
        }
        return StreamingResponse(_iter_file(), status_code=206, media_type=mime_type, headers=headers)

    return FileResponse(
        str(resolved),
        media_type=mime_type,
        headers={"Accept-Ranges": "bytes"},
    )


@app.get("/api/resources/preview")
def api_resource_preview(
    path: str = Query(...),
    page_start: int = Query(default=1, ge=1),
    page_end: int = Query(default=25, ge=1),
) -> dict[str, Any]:
    resolved = resolve_workspace_path(path)
    try:
        return extract_preview(resolved, page_start=page_start, page_end=page_end)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Erreur lors de l'extraction: {exc}") from exc


@app.get("/api/resources/transcript")
def api_resource_transcript(path: str = Query(...)) -> dict[str, Any]:
    if not path or "\x00" in path:
        raise HTTPException(status_code=400, detail="Chemin invalide.")
    cleaned = path.replace("\\", "/").lstrip("/")
    if any(seg in ("..", ".") for seg in cleaned.split("/")):
        raise HTTPException(status_code=403, detail="Accès refusé: traversée de chemin interdite.")

    target_norm = nfc(cleaned).casefold()
    stem = Path(cleaned).stem
    stem_norm = nfc(stem).casefold()

    matched_file: Path | None = None
    if TRANSCRIPTS_DIR.is_dir():
        for json_path in sorted(TRANSCRIPTS_DIR.rglob("*.json")):
            if nfc(json_path.stem).casefold() == stem_norm:
                data = _load_json(json_path, None)
                if isinstance(data, dict):
                    audio_rel = nfc(str(data.get("audio_rel_path", "")).replace("\\", "/")).casefold()
                    if audio_rel == target_norm or not audio_rel:
                        matched_file = json_path
                        break
                    if matched_file is None:
                        matched_file = json_path

    if matched_file is not None:
        data = _load_json(matched_file, {})
        if isinstance(data, dict) and isinstance(data.get("segments"), list):
            return {
                "available": True,
                "module_id": data.get("module_id", ""),
                "audio_rel_path": data.get("audio_rel_path", cleaned),
                "duration_sec": float(data.get("duration_sec", 0.0) or 0.0),
                "language": data.get("language", "fr"),
                "model": data.get("model", ""),
                "segments": data.get("segments", []),
            }

    return {
        "available": False,
        "duration_sec": 0.0,
        "model": "",
        "segments": [],
    }


@app.post("/api/resources/upload")
async def api_resource_upload(
    module_id: str = Form(...),
    category: str = Form("cours"),
    file: UploadFile = File(...),
) -> dict[str, Any]:
    modules = load_registry()
    mod = next((m for m in modules if m["id"] == module_id), None)
    if mod is None:
        raise HTTPException(status_code=404, detail=f"Module inconnu: {module_id}")

    allowed_cats = set(mod.get("upload_categories", ["cours", "TP", "exam", "images", "audio"]))
    safe_cat = category if category in allowed_cats else (mod.get("upload_categories") or ["cours"])[0]

    raw_name = Path(file.filename or f"upload_{uuid.uuid4().hex[:8]}").name
    safe_name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", raw_name).strip()
    if not safe_name or safe_name in (".", ".."):
        safe_name = f"resource_{uuid.uuid4().hex[:8]}"

    target_dir = WORKSPACE_DIR / mod["folder_path"] / safe_cat
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / safe_name

    # Avoid overwriting an existing file non-destructively
    if target_path.exists():
        stem = target_path.stem
        suffix = target_path.suffix
        stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        target_path = target_dir / f"{stem}_{stamp}{suffix}"

    content = await file.read()
    with open(target_path, "wb") as out:
        out.write(content)

    rel_posix = target_path.relative_to(WORKSPACE_DIR).as_posix()
    ext = target_path.suffix.lower()
    return {
        "id": rel_posix,
        "name": target_path.name,
        "path": rel_posix,
        "module_id": module_id,
        "category": safe_cat,
        "type": _classify_resource(rel_posix, ext, safe_cat),
        "ext": ext,
        "size_bytes": len(content),
        "modified_at": utc_now_iso(),
    }


@app.get("/api/search")
def api_search(q: str = Query(..., min_length=1)) -> dict[str, Any]:
    needle = nfc(q).casefold().strip()
    modules = load_registry()
    curricula = load_all_curricula()
    resources = scan_workspace_resources()
    glossary = load_glossary()
    dojo = load_dojo()

    mod_hits = [
        {
            "id": m["id"],
            "title_fr": m["title_fr"],
            "title_ar": m["title_ar"],
            "semester": m["semester"],
            "instructor": m["instructor"],
        }
        for m in modules
        if needle in nfc(m["title_fr"]).casefold()
        or needle in nfc(m["title_ar"]).casefold()
        or needle in nfc(m.get("instructor", "")).casefold()
        or any(needle in nfc(t).casefold() for t in m.get("tags", []))
    ]

    step_hits: list[dict[str, Any]] = []
    for mid, curr in curricula.items():
        for ch in curr.get("chapters", []):
            for st in ch.get("steps", []):
                blob = " ".join(
                    [
                        st.get("title_fr", ""),
                        st.get("title_ar", ""),
                        st.get("explanation_ar", "")[:400],
                    ]
                )
                if needle in nfc(blob).casefold():
                    step_hits.append(
                        {
                            "module_id": mid,
                            "chapter_id": ch.get("id"),
                            "step_id": st.get("id"),
                            "title_fr": st.get("title_fr", ""),
                            "title_ar": st.get("title_ar", ""),
                        }
                    )
                    if len(step_hits) >= 20:
                        break

    resource_hits = [
        r
        for r in resources
        if needle in nfc(r["name"]).casefold() or needle in nfc(r["path"]).casefold()
    ][:25]

    glossary_hits: list[dict[str, Any]] = []
    for cat in glossary.get("categories", []):
        for entry in cat.get("entries", []):
            blob = f"{entry.get('fr', '')} {entry.get('ar', '')} {entry.get('en', '')}"
            if needle in nfc(blob).casefold():
                glossary_hits.append(entry)
                if len(glossary_hits) >= 20:
                    break

    lab_hits: list[dict[str, Any]] = []
    for track in dojo.get("tracks", []):
        for lab in track.get("labs", []):
            blob = f"{lab.get('title_fr', '')} {lab.get('title_ar', '')} {lab.get('objective_ar', '')}"
            if needle in nfc(blob).casefold():
                lab_hits.append(
                    {
                        "track_id": track["id"],
                        "lab_id": lab["id"],
                        "title_fr": lab.get("title_fr", ""),
                        "title_ar": lab.get("title_ar", ""),
                        "level": lab.get("level", ""),
                    }
                )

    with get_db() as conn:
        journal_rows = conn.execute(
            "SELECT id, entry_type, module_id, language_tag, title, prevention_rule FROM learning_journal ORDER BY id DESC"
        ).fetchall()
    journal_hits: list[dict[str, Any]] = []
    for jr in journal_rows:
        blob = f"{jr['title']} {jr['language_tag']} {jr['prevention_rule']} {jr['module_id']}"
        if needle in nfc(blob).casefold():
            journal_hits.append(dict(jr))
            if len(journal_hits) >= 15:
                break

    total = len(mod_hits) + len(step_hits) + len(resource_hits) + len(glossary_hits) + len(lab_hits) + len(journal_hits)
    return {
        "query": q,
        "total": total,
        "modules": mod_hits,
        "steps": step_hits,
        "resources": resource_hits,
        "glossary": glossary_hits,
        "labs": lab_hits,
        "journal": journal_hits,
    }


@app.post("/api/progress/step")
def api_progress_step(payload: StepProgressIn) -> dict[str, Any]:
    now = utc_now_iso()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO step_progress (module_id, step_id, status, score, attempts, used_remediation, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(module_id, step_id) DO UPDATE SET
                status = excluded.status,
                score = excluded.score,
                attempts = MAX(step_progress.attempts, excluded.attempts),
                used_remediation = MAX(step_progress.used_remediation, excluded.used_remediation),
                updated_at = excluded.updated_at
            """,
            (
                payload.module_id,
                payload.step_id,
                payload.status,
                payload.score,
                payload.attempts,
                1 if payload.used_remediation else 0,
                now,
            ),
        )
    mod_summary = next((m for m in build_modules_summary() if m["id"] == payload.module_id), None)
    return {
        "status": "ok",
        "progress": payload.model_dump(),
        "updated_at": now,
        "module_readiness_pct": mod_summary["readiness_pct"] if mod_summary else 0.0,
    }


@app.post("/api/progress/exam")
def api_progress_exam(payload: ExamAttemptIn) -> dict[str, Any]:
    now = utc_now_iso()
    details_json = json.dumps(payload.details, ensure_ascii=False)
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO exam_attempts (module_id, score, total_points, duration_sec, details_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload.module_id,
                payload.score,
                payload.total_points,
                payload.duration_sec,
                details_json,
                now,
            ),
        )
        attempt_id = cur.lastrowid
    return {
        "status": "ok",
        "id": attempt_id,
        "module_id": payload.module_id,
        "score": payload.score,
        "total_points": payload.total_points,
        "created_at": now,
    }


@app.get("/api/notes")
def api_get_notes(
    module_id: str | None = Query(default=None),
    resource_path: str | None = Query(default=None),
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []
    if module_id:
        clauses.append("module_id = ?")
        params.append(module_id)
    if resource_path is not None and resource_path != "":
        clauses.append("resource_path = ?")
        params.append(resource_path)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_db() as conn:
        rows = conn.execute(
            f"SELECT id, module_id, resource_path, timestamp_sec, content, created_at FROM notes {where_sql} ORDER BY COALESCE(timestamp_sec, 0) ASC, id DESC",
            tuple(params),
        ).fetchall()
    return [dict(r) for r in rows]


@app.post("/api/notes")
def api_create_note(payload: NoteIn) -> dict[str, Any]:
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Le contenu de la note est vide.")
    now = utc_now_iso()
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO notes (module_id, resource_path, timestamp_sec, content, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.module_id,
                payload.resource_path,
                payload.timestamp_sec,
                payload.content.strip(),
                now,
            ),
        )
        note_id = cur.lastrowid
    return {
        "id": note_id,
        "module_id": payload.module_id,
        "resource_path": payload.resource_path,
        "timestamp_sec": payload.timestamp_sec,
        "content": payload.content.strip(),
        "created_at": now,
    }


@app.delete("/api/notes/{note_id}")
def api_delete_note(note_id: int) -> dict[str, Any]:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Note introuvable.")
    return {"deleted": True, "id": note_id}


@app.get("/api/flashcards")
def api_get_flashcards(module_id: str | None = Query(default=None)) -> list[dict[str, Any]]:
    sync_seed_flashcards()
    today = date.today().isoformat()
    with get_db() as conn:
        if module_id:
            rows = conn.execute(
                "SELECT * FROM flashcards WHERE module_id = ? ORDER BY next_review ASC, id ASC",
                (module_id,),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM flashcards ORDER BY next_review ASC, id ASC").fetchall()

    out = []
    for r in rows:
        d = dict(r)
        d["is_due"] = d["next_review"] <= today
        out.append(d)
    return out


@app.post("/api/flashcards")
def api_create_flashcard(payload: FlashcardIn) -> dict[str, Any]:
    today = date.today().isoformat()
    seed_key = f"custom::{payload.module_id}::{uuid.uuid4().hex}"
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO flashcards (module_id, front_fr, front_ar, back_ar, tag, ease_factor, interval_days, repetitions, next_review, seed_key)
            VALUES (?, ?, ?, ?, ?, 2.5, 0, 0, ?, ?)
            """,
            (
                payload.module_id,
                payload.front_fr.strip(),
                payload.front_ar.strip(),
                payload.back_ar.strip(),
                payload.tag.strip(),
                today,
                seed_key,
            ),
        )
        card_id = cur.lastrowid
        row = conn.execute("SELECT * FROM flashcards WHERE id = ?", (card_id,)).fetchone()
    d = dict(row)
    d["is_due"] = True
    return d


@app.post("/api/flashcards/{card_id}/review")
def api_review_flashcard(card_id: int, payload: FlashcardReviewIn) -> dict[str, Any]:
    """Implement SM-2 Spaced Repetition Algorithm for quality 0..5."""
    with get_db() as conn:
        row = conn.execute("SELECT * FROM flashcards WHERE id = ?", (card_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Carte introuvable.")

        q = payload.quality
        ef = float(row["ease_factor"])
        reps = int(row["repetitions"])
        interval = int(row["interval_days"])

        if q < 3:
            reps = 0
            interval = 1
        else:
            if reps == 0:
                interval = 1
            elif reps == 1:
                interval = 6
            else:
                interval = max(1, round(interval * ef))
            reps += 1

        ef = max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
        next_review = (date.today() + timedelta(days=interval)).isoformat()
        now = utc_now_iso()

        conn.execute(
            """
            UPDATE flashcards
            SET ease_factor = ?, interval_days = ?, repetitions = ?, next_review = ?, last_reviewed = ?
            WHERE id = ?
            """,
            (round(ef, 3), interval, reps, next_review, now, card_id),
        )
        updated = conn.execute("SELECT * FROM flashcards WHERE id = ?", (card_id,)).fetchone()

    d = dict(updated)
    d["is_due"] = d["next_review"] <= date.today().isoformat()
    return d


@app.get("/api/dojo")
def api_dojo() -> dict[str, Any]:
    dojo = load_dojo()
    with get_db() as conn:
        rows = conn.execute("SELECT lab_id, completed, code, updated_at FROM dojo_progress").fetchall()
    completed_map = {r["lab_id"]: dict(r) for r in rows}
    out = dict(dojo)
    out["completed_labs"] = completed_map
    return out


@app.post("/api/dojo/complete")
def api_dojo_complete(payload: DojoCompleteIn) -> dict[str, Any]:
    now = utc_now_iso()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO dojo_progress (lab_id, completed, code, updated_at)
            VALUES (?, 1, ?, ?)
            ON CONFLICT(lab_id) DO UPDATE SET
                completed = 1,
                code = excluded.code,
                updated_at = excluded.updated_at
            """,
            (payload.lab_id, payload.code, now),
        )
        cnt = conn.execute("SELECT COUNT(*) FROM dojo_progress WHERE completed = 1").fetchone()[0]
    return {"status": "ok", "lab_id": payload.lab_id, "completed_count": int(cnt)}


@app.post("/api/dojo/run")
def api_dojo_run(payload: DojoRunIn) -> dict[str, Any]:
    lang = payload.language.strip().lower()
    if lang not in ("python", "javascript"):
        raise HTTPException(status_code=400, detail="Langage non pris en charge. Utilisez 'python' ou 'javascript'.")

    if len(payload.code) > 50_000:
        raise HTTPException(status_code=400, detail="Code trop volumineux (max 50 Ko).")

    suffix = ".py" if lang == "python" else ".js"
    with tempfile.TemporaryDirectory(prefix="4gi_dojo_") as tmp_dir:
        script_path = Path(tmp_dir) / f"main{suffix}"
        script_path.write_text(payload.code, encoding="utf-8")

        cmd = [sys.executable, "-u", str(script_path)] if lang == "python" else ["node", str(script_path)]
        env = dict(os.environ)
        env["PYTHONIOENCODING"] = "utf-8"

        try:
            proc = subprocess.run(
                cmd,
                cwd=tmp_dir,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=5,
                env=env,
            )
            return {
                "stdout": proc.stdout[:32768],
                "stderr": proc.stderr[:32768],
                "exit_code": proc.returncode,
                "timed_out": False,
            }
        except subprocess.TimeoutExpired as exc:
            stdout = exc.stdout.decode("utf-8", errors="replace") if isinstance(exc.stdout, bytes) else (exc.stdout or "")
            stderr = exc.stderr.decode("utf-8", errors="replace") if isinstance(exc.stderr, bytes) else (exc.stderr or "")
            return {
                "stdout": stdout[:16384],
                "stderr": (stderr + "\n[Timeout] Exécution interrompue après 5 secondes.").strip(),
                "exit_code": -1,
                "timed_out": True,
            }
        except FileNotFoundError as exc:
            return {
                "stdout": "",
                "stderr": f"Interpréteur introuvable pour {lang}: {exc}",
                "exit_code": 127,
                "timed_out": False,
            }


@app.get("/api/glossary")
def api_glossary() -> dict[str, Any]:
    return load_glossary()


@app.post("/api/pomodoro/log")
def api_pomodoro_log(payload: PomodoroLogIn) -> dict[str, Any]:
    today = date.today().isoformat()
    now = utc_now_iso()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO study_sessions (module_id, minutes, session_date, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (payload.module_id, payload.minutes, today, now),
        )
    return {"status": "ok", "stats": build_global_stats()}


@app.get("/api/journal")
def api_get_journal(
    entry_type: str = Query(default=""),
    module_id: str = Query(default=""),
    q: str = Query(default=""),
) -> dict[str, Any]:
    sync_seed_journal()
    with get_db() as conn:
        all_rows = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM learning_journal ORDER BY resolved ASC, id DESC"
            ).fetchall()
        ]

    counts = {
        "total": len(all_rows),
        "mistake": sum(1 for r in all_rows if r["entry_type"] == "mistake"),
        "question": sum(1 for r in all_rows if r["entry_type"] == "question"),
        "observation": sum(1 for r in all_rows if r["entry_type"] == "observation"),
        "resolved": sum(1 for r in all_rows if r["resolved"]),
    }

    filtered = all_rows
    if entry_type and entry_type != "ALL":
        if entry_type == "unresolved":
            filtered = [r for r in filtered if not r["resolved"]]
        else:
            filtered = [r for r in filtered if r["entry_type"] == entry_type]
    if module_id and module_id != "ALL":
        filtered = [r for r in filtered if r["module_id"] == module_id]
    if q.strip():
        needle = nfc(q.strip()).casefold()
        filtered = [
            r
            for r in filtered
            if needle
            in nfc(
                f"{r['title']} {r['language_tag']} {r['wrong_or_question']} {r['fix_or_answer']} {r['prevention_rule']}"
            ).casefold()
        ]

    return {
        "entries": filtered,
        "counts": counts,
        "markdown_path": "TP/JOURNAL_ERREURS_ET_QUESTIONS.md",
    }


@app.post("/api/journal")
def api_create_journal_entry(payload: JournalEntryIn) -> dict[str, Any]:
    kind = payload.entry_type.strip().lower()
    if kind not in ("mistake", "question", "observation"):
        kind = "mistake"
    title = payload.title.strip()
    fix = payload.fix_or_answer.strip()
    if not title or not fix:
        raise HTTPException(status_code=400, detail="العنوان والحل/الإجابة مطلوبان.")

    now = utc_now_iso()
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO learning_journal
            (entry_type, module_id, language_tag, title, wrong_or_question, fix_or_answer, prevention_rule, resolved, review_count, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
            """,
            (
                kind,
                payload.module_id.strip() or "general",
                payload.language_tag.strip(),
                title,
                payload.wrong_or_question.strip(),
                fix,
                payload.prevention_rule.strip(),
                now,
                now,
            ),
        )
        new_id = cur.lastrowid
        if payload.create_flashcard:
            back = fix
            if payload.prevention_rule.strip():
                back = f"{fix}\n\nالقاعدة الذهبية: {payload.prevention_rule.strip()}"
            conn.execute(
                """
                INSERT INTO flashcards (module_id, front_fr, front_ar, back_ar, tag, ease_factor, interval_days, repetitions, next_review)
                VALUES (?, ?, ?, ?, ?, 2.5, 0, 0, ?)
                """,
                (
                    payload.module_id.strip() or "general",
                    payload.language_tag.strip() or title,
                    title,
                    back,
                    "سجل الأخطاء والأسئلة",
                    date.today().isoformat(),
                ),
            )
        row = dict(conn.execute("SELECT * FROM learning_journal WHERE id = ?", (new_id,)).fetchone())

    export_journal_markdown()
    return row


@app.post("/api/journal/{entry_id}/toggle")
def api_toggle_journal_entry(entry_id: int) -> dict[str, Any]:
    now = utc_now_iso()
    with get_db() as conn:
        row = conn.execute("SELECT * FROM learning_journal WHERE id = ?", (entry_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="العنصر غير موجود.")
        new_resolved = 0 if row["resolved"] else 1
        conn.execute(
            "UPDATE learning_journal SET resolved = ?, review_count = review_count + 1, updated_at = ? WHERE id = ?",
            (new_resolved, now, entry_id),
        )
        updated = dict(conn.execute("SELECT * FROM learning_journal WHERE id = ?", (entry_id,)).fetchone())
    export_journal_markdown()
    return updated


@app.delete("/api/journal/{entry_id}")
def api_delete_journal_entry(entry_id: int) -> dict[str, Any]:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM learning_journal WHERE id = ?", (entry_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="العنصر غير موجود.")
    export_journal_markdown()
    return {"status": "deleted", "id": entry_id}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("server:app", host="127.0.0.1", port=8420, reload=False)
