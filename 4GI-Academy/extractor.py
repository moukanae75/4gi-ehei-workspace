"""
4GI-Academy Multimodal Document Extractor
Supports PDF (PyMuPDF / pypdf), PPTX (python-pptx), DOCX (python-docx),
Jupyter Notebooks (.ipynb), and UTF-8/fallback text & code files with LRU caching.
"""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

try:
    from pptx import Presentation
except ImportError:
    Presentation = None

try:
    import docx
except ImportError:
    docx = None


LANGUAGE_BY_EXT = {
    ".cs": "csharp",
    ".php": "php",
    ".ps1": "powershell",
    ".py": "python",
    ".js": "javascript",
    ".ts": "typescript",
    ".java": "java",
    ".sql": "sql",
    ".html": "html",
    ".htm": "html",
    ".css": "css",
    ".xml": "xml",
    ".cshtml": "razor",
    ".csproj": "xml",
    ".sln": "text",
    ".json": "json",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".sh": "bash",
    ".bat": "batch",
    ".md": "markdown",
    ".csv": "csv",
    ".txt": "text",
    ".rtf": "text",
}

MAX_TEXT_BYTES = 200_000
MAX_DOCX_PARAGRAPHS = 300


def _safe_read_text(file_path: Path, max_bytes: int = MAX_TEXT_BYTES) -> tuple[str, bool]:
    """Read text file safely trying UTF-8 variants then Latin-1/CP1252."""
    file_size = file_path.stat().st_size
    truncated = file_size > max_bytes
    with open(file_path, "rb") as fh:
        raw = fh.read(max_bytes)

    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            return raw.decode(encoding), truncated
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace"), truncated


def _extract_pdf(file_path: Path, page_start: int, page_end: int) -> dict[str, Any]:
    pages: list[dict[str, Any]] = []
    page_count = 0

    if fitz is not None:
        with fitz.open(str(file_path)) as doc:
            page_count = len(doc)
            start = max(1, page_start)
            end = min(page_count, max(start, page_end)) if page_count > 0 else 0
            for idx in range(start - 1, end):
                page_obj = doc.load_page(idx)
                text = page_obj.get_text("text") or ""
                pages.append({"page": idx + 1, "text": text.strip()})
    elif PdfReader is not None:
        reader = PdfReader(str(file_path))
        page_count = len(reader.pages)
        start = max(1, page_start)
        end = min(page_count, max(start, page_end)) if page_count > 0 else 0
        for idx in range(start - 1, end):
            text = reader.pages[idx].extract_text() or ""
            pages.append({"page": idx + 1, "text": text.strip()})
    else:
        return {
            "kind": "pdf",
            "title": file_path.stem,
            "page_count": 0,
            "page_start": page_start,
            "page_end": page_end,
            "pages": [],
            "truncated": False,
            "error": "Aucun lecteur PDF (PyMuPDF/pypdf) disponible.",
        }

    start = max(1, page_start) if page_count > 0 else 0
    end = min(page_count, max(start, page_end)) if page_count > 0 else 0
    truncated = page_count > 0 and (end < page_count or start > 1)
    return {
        "kind": "pdf",
        "title": file_path.stem,
        "page_count": page_count,
        "page_start": start,
        "page_end": end,
        "pages": pages,
        "truncated": truncated,
    }


def _extract_pptx(file_path: Path, page_start: int, page_end: int) -> dict[str, Any]:
    if Presentation is None:
        return {
            "kind": "pptx",
            "title": file_path.stem,
            "page_count": 0,
            "slides": [],
            "truncated": False,
            "error": "python-pptx n'est pas installé.",
        }

    prs = Presentation(str(file_path))
    total_slides = len(prs.slides)
    start = max(1, page_start) if total_slides > 0 else 0
    end = min(total_slides, max(start, page_end)) if total_slides > 0 else 0

    slides_out: list[dict[str, Any]] = []
    for idx, slide in enumerate(prs.slides, start=1):
        if idx < start or idx > end:
            continue
        slide_title = ""
        if slide.shapes.title and slide.shapes.title.has_text_frame:
            slide_title = slide.shapes.title.text_frame.text.strip()

        chunks: list[str] = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                txt = "\n".join(p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip())
                if txt and txt != slide_title:
                    chunks.append(txt)
            elif shape.has_table:
                rows_txt = []
                for row in shape.table.rows:
                    cells_txt = [c.text.strip().replace("\n", " ") for c in row.cells]
                    if any(cells_txt):
                        rows_txt.append(" | ".join(cells_txt))
                if rows_txt:
                    chunks.append("\n".join(rows_txt))

        notes_text = ""
        try:
            if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
                notes_text = slide.notes_slide.notes_text_frame.text.strip()
        except Exception:
            notes_text = ""

        slides_out.append(
            {
                "slide": idx,
                "title": slide_title or f"Slide {idx}",
                "text": "\n\n".join(chunks),
                "notes": notes_text,
            }
        )

    return {
        "kind": "pptx",
        "title": file_path.stem,
        "page_count": total_slides,
        "page_start": start,
        "page_end": end,
        "slides": slides_out,
        "truncated": total_slides > 0 and (end < total_slides or start > 1),
    }


def _extract_docx(file_path: Path, page_start: int, page_end: int) -> dict[str, Any]:
    if docx is None:
        return {
            "kind": "docx",
            "title": file_path.stem,
            "page_count": 0,
            "paragraphs": [],
            "truncated": False,
            "error": "python-docx n'est pas installé.",
        }

    document = docx.Document(str(file_path))
    all_paragraphs: list[dict[str, Any]] = []
    for p in document.paragraphs:
        txt = p.text.strip()
        if txt:
            style_name = p.style.name if p.style else "Normal"
            all_paragraphs.append({"style": style_name, "text": txt})

    tables_out: list[list[list[str]]] = []
    for table in document.tables[:15]:
        t_rows: list[list[str]] = []
        for row in table.rows:
            t_rows.append([cell.text.strip() for cell in row.cells])
        if t_rows:
            tables_out.append(t_rows)

    total = len(all_paragraphs)
    # Virtual pagination by 30 paragraphs per page if caller paginates, or capped at MAX_DOCX_PARAGRAPHS
    limit = MAX_DOCX_PARAGRAPHS
    sliced = all_paragraphs[:limit]
    return {
        "kind": "docx",
        "title": file_path.stem,
        "page_count": max(1, (total + 29) // 30),
        "paragraph_count": total,
        "paragraphs": sliced,
        "tables": tables_out,
        "truncated": total > limit,
    }


def _extract_ipynb(file_path: Path) -> dict[str, Any]:
    text, truncated = _safe_read_text(file_path, max_bytes=1_000_000)
    data = json.loads(text)
    raw_cells = data.get("cells", [])
    cells_out: list[dict[str, Any]] = []

    for idx, cell in enumerate(raw_cells[:120], start=1):
        ctype = cell.get("cell_type", "code")
        src = cell.get("source", "")
        if isinstance(src, list):
            src = "".join(src)
        outputs_text: list[str] = []
        for out in cell.get("outputs", [])[:5]:
            if "text" in out:
                t = out["text"]
                outputs_text.append("".join(t) if isinstance(t, list) else str(t))
            elif "data" in out and isinstance(out["data"], dict):
                if "text/plain" in out["data"]:
                    tp = out["data"]["text/plain"]
                    outputs_text.append("".join(tp) if isinstance(tp, list) else str(tp))
        cells_out.append(
            {
                "index": idx,
                "cell_type": ctype,
                "source": src,
                "outputs": outputs_text,
            }
        )

    return {
        "kind": "ipynb",
        "title": file_path.stem,
        "page_count": len(raw_cells),
        "cells": cells_out,
        "truncated": truncated or len(raw_cells) > 120,
    }


def _extract_text_like(file_path: Path) -> dict[str, Any]:
    ext = file_path.suffix.lower()
    text, truncated = _safe_read_text(file_path)
    language = LANGUAGE_BY_EXT.get(ext, "text")

    if ext == ".md":
        kind = "markdown"
    elif ext == ".csv":
        kind = "csv"
    elif ext == ".json":
        kind = "json"
    elif language in ("text",):
        kind = "text"
    else:
        kind = "code"

    lines = text.splitlines()
    return {
        "kind": kind,
        "title": file_path.name,
        "language": language,
        "page_count": 1,
        "line_count": len(lines),
        "text": text,
        "truncated": truncated,
    }


@lru_cache(maxsize=64)
def _cached_extract(resolved_str: str, mtime_ns: int, page_start: int, page_end: int) -> dict[str, Any]:
    file_path = Path(resolved_str)
    ext = file_path.suffix.lower()

    if ext == ".pdf":
        return _extract_pdf(file_path, page_start, page_end)
    if ext == ".pptx":
        return _extract_pptx(file_path, page_start, page_end)
    if ext == ".docx":
        return _extract_docx(file_path, page_start, page_end)
    if ext == ".ipynb":
        return _extract_ipynb(file_path)
    if ext in LANGUAGE_BY_EXT or ext in (".log", ".ini", ".cfg", ".conf", ".env"):
        return _extract_text_like(file_path)

    return {
        "kind": "unsupported",
        "title": file_path.name,
        "page_count": 0,
        "text": "",
        "truncated": False,
        "message": f"Aperçu texte non pris en charge pour l'extension {ext or '(aucune)'}.",
    }


def extract_preview(file_path: Path, page_start: int = 1, page_end: int = 25) -> dict[str, Any]:
    """
    Extract preview payload from a workspace file with LRU caching.
    Caps PDF/PPTX extraction to [page_start, page_end] (default 1..25).
    """
    resolved = file_path.resolve()
    stat = os.stat(resolved)
    safe_start = max(1, int(page_start))
    safe_end = max(safe_start, min(safe_start + 99, int(page_end)))
    return _cached_extract(str(resolved), stat.st_mtime_ns, safe_start, safe_end)
