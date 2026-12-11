"""
4GI-Academy Local Lecture Audio Transcriber
Uses faster-whisper (int8 CPU) with per-module technical initial prompts,
benchmarking, resumable atomic JSON output, and 5-minute grouped Markdown transcripts.
"""

from __future__ import annotations

import argparse
import json
import os
import socket
import sys
import time
from pathlib import Path
from typing import Any

# Prefer IPv4 on Windows hosts where IPv6 stalls CDN/HuggingFace downloads
_orig_getaddrinfo = socket.getaddrinfo


def _ipv4_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    try:
        res = _orig_getaddrinfo(host, port, socket.AF_INET, type, proto, flags)
        if res:
            return res
    except socket.gaierror:
        pass
    return _orig_getaddrinfo(host, port, family, type, proto, flags)


socket.getaddrinfo = _ipv4_getaddrinfo

import av as _av

_orig_av_open = _av.open


def _compat_av_open(*args, **kwargs):
    kwargs.pop("metadata_errors", None)
    return _orig_av_open(*args, **kwargs)


_av.open = _compat_av_open

from faster_whisper import BatchedInferencePipeline, WhisperModel, decode_audio

ACADEMY_DIR = Path(__file__).resolve().parent
WORKSPACE_DIR = ACADEMY_DIR.parent
TRANSCRIPTS_DIR = ACADEMY_DIR / "transcripts"

# Ordered: Symfony first (3), then .NET (2), DevOps (2), Tech IA (1)
AUDIO_TARGETS: list[dict[str, str]] = [
    {
        "module_id": "s1-symfony",
        "module_title": "Symfony Framework (Mr. Khadiri)",
        "audio_rel_path": "4GI-ehei/S1/Symfony Framework/audio/REC_20261010_080446.m4a",
    },
    {
        "module_id": "s1-symfony",
        "module_title": "Symfony Framework (Mr. Khadiri)",
        "audio_rel_path": "4GI-ehei/S1/Symfony Framework/audio/REC_20261114_074912.m4a",
    },
    {
        "module_id": "s1-symfony",
        "module_title": "Symfony Framework (Mr. Khadiri)",
        "audio_rel_path": "4GI-ehei/S1/Symfony Framework/audio/REC_20261121_080948.m4a",
    },
    {
        "module_id": "s1-dotnet-ado",
        "module_title": "Programmation .NET et ADO.NET (Mr. Mani)",
        "audio_rel_path": "4GI-ehei/S1/Programation.NET et ADO.NET/audio/dotnet-1er-seance.m4a",
    },
    {
        "module_id": "s1-dotnet-ado",
        "module_title": "Programmation .NET et ADO.NET (Mr. Mani)",
        "audio_rel_path": "4GI-ehei/S1/Programation.NET et ADO.NET/audio/REC_20261028_160808.m4a",
    },
    {
        "module_id": "s1-devops-usine",
        "module_title": "Usine Logicielle - Outils DevOps (Mr. Haddouti)",
        "audio_rel_path": "4GI-ehei/S1/Usine logicielle(Outils Devops)/audio/REC_20261008_183209.m4a",
    },
    {
        "module_id": "s1-devops-usine",
        "module_title": "Usine Logicielle - Outils DevOps (Mr. Haddouti)",
        "audio_rel_path": "4GI-ehei/S1/Usine logicielle(Outils Devops)/audio/REC_20261029_182539.m4a",
    },
    {
        "module_id": "s1-tech-ia",
        "module_title": "Techniques de l'Intelligence Artificielle (Mr. Chehabi)",
        "audio_rel_path": "4GI-ehei/S1/Techniques de l_intelligence artificielle/audio/REC_20261010_103901.m4a",
    },
]

MODULE_PROMPTS: dict[str, str] = {
    "s1-symfony": (
        "Cours Symfony Framework PHP 8, architecture MVC, Controller, AbstractController, "
        "Route, Twig, template, Doctrine ORM, Entity, Repository, Migration, Composer, "
        "Form, Security, Request, Response, JsonResponse, injection de dépendances, EHEIM 4GI."
    ),
    "s1-dotnet-ado": (
        "Cours Programmation .NET et C#, ASP.NET Core MVC, ADO.NET, SqlConnection, "
        "SqlCommand, SqlDataReader, DataSet, DataTable, Razor, Controller, ViewModel, "
        "ViewBag, ViewData, Middleware, Dependency Injection, Visual Studio."
    ),
    "s1-devops-usine": (
        "Cours Usine Logicielle et outils DevOps, Git, GitFlow, Maven, pom.xml, "
        "JUnit 5, Mockito, SonarQube, Jenkins, pipeline CI/CD, Nexus, Docker, "
        "test unitaire, intégration continue, Mr Haddouti."
    ),
    "s1-tech-ia": (
        "Cours Techniques de l'Intelligence Artificielle, Python, NumPy, Machine Learning, "
        "apprentissage supervisé, régression linéaire, régression polynomiale, descente de gradient, "
        "fonction de coût MSE, Naive Bayes, arbre de décision, entropie, Gini, scikit-learn."
    ),
}


def format_ts(seconds: float) -> str:
    total = max(0, int(seconds))
    h, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h:02d}:{m:02d}:{s:02d}"
    return f"{m:02d}:{s:02d}"


def build_markdown_transcript(payload: dict[str, Any], module_title: str) -> str:
    duration_sec = float(payload.get("duration_sec", 0.0))
    model_name = payload.get("model", "")
    audio_name = payload.get("audio_name", "")
    segments = payload.get("segments", [])

    lines: list[str] = [
        f"# Transcription — {audio_name}",
        "",
        f"- **Module** : {module_title} (`{payload.get('module_id', '')}`)",
        f"- **Durée** : `{format_ts(duration_sec)}` ({round(duration_sec / 60, 1)} min)",
        f"- **Modèle** : `faster-whisper ({model_name}, int8)` — langue `{payload.get('language', 'fr')}`",
        f"- **Segments** : {len(segments)}",
        "",
        "---",
        "",
    ]

    if not segments:
        lines.append("_Aucun segment vocal détecté._")
        return "\n".join(lines) + "\n"

    current_block = -1
    for seg in segments:
        start = float(seg["start"])
        block_idx = int(start // 300)  # 5-minute blocks
        if block_idx != current_block:
            current_block = block_idx
            block_start = format_ts(block_idx * 300)
            block_end = format_ts((block_idx + 1) * 300)
            lines.extend(["", f"## Bloc {block_start} – {block_end}", ""])
        lines.append(f"- **[{format_ts(start)}]** {seg['text']}")

    return "\n".join(lines) + "\n"


def benchmark_models(audio_path: Path, sample_sec: int = 60) -> str:
    """Compare small vs base on a speech-dense 60s window and return chosen model name."""
    print(f"[Benchmark] Decoding {audio_path.name} (speech window min 10-11)...", flush=True)
    audio_16k = decode_audio(str(audio_path), sampling_rate=16000)
    offset = 16000 * 600 if len(audio_16k) > 16000 * (600 + sample_sec) else 0
    sample_audio = audio_16k[offset : offset + 16000 * sample_sec]
    actual_audio_sec = len(sample_audio) / 16000.0

    results: dict[str, float] = {}
    for candidate in ("small", "base"):
        t0 = time.perf_counter()
        model = WhisperModel(candidate, device="cpu", compute_type="int8", cpu_threads=8)
        pipe = BatchedInferencePipeline(model=model)
        t_load = time.perf_counter() - t0

        t1 = time.perf_counter()
        segs_iter, _ = pipe.transcribe(
            sample_audio,
            batch_size=16,
            chunk_length=15,
            without_timestamps=False,
            no_repeat_ngram_size=3,
            language="fr",
            beam_size=1,
            vad_filter=True,
            initial_prompt=MODULE_PROMPTS["s1-symfony"],
        )
        segs = list(segs_iter)
        t_trans = time.perf_counter() - t1
        speed_x = actual_audio_sec / max(t_trans, 0.001)
        results[candidate] = speed_x
        print(
            f"[Benchmark] model={candidate} (batched): load={t_load:.2f}s, transcribe={t_trans:.2f}s "
            f"for {actual_audio_sec:.1f}s dense audio => {speed_x:.2f}x realtime ({len(segs)} segments)",
            flush=True,
        )
        del pipe, model

    chosen = "small" if results.get("small", 0.0) >= 5.0 else "base"
    print(f"[Benchmark] Selected model: '{chosen}' (threshold >= 5.0x realtime for 'small')", flush=True)
    return chosen


def is_already_done(json_out: Path, md_out: Path) -> bool:
    if not (json_out.is_file() and json_out.stat().st_size > 100 and md_out.is_file() and md_out.stat().st_size > 50):
        return False
    try:
        with open(json_out, "r", encoding="utf-8") as fh:
            data = json.load(fh)
        return isinstance(data, dict) and isinstance(data.get("segments"), list) and len(data["segments"]) > 0
    except Exception:
        return False


def transcribe_all(model_choice: str = "auto", benchmark_only: bool = False) -> None:
    first_audio = WORKSPACE_DIR / AUDIO_TARGETS[0]["audio_rel_path"]
    if not first_audio.is_file():
        raise FileNotFoundError(f"Audio introuvable pour benchmark: {first_audio}")

    if model_choice == "auto":
        chosen_model = benchmark_models(first_audio, sample_sec=60)
    else:
        chosen_model = model_choice
        if benchmark_only:
            benchmark_models(first_audio, sample_sec=60)

    if benchmark_only:
        return

    print(
        f"[Init] Loading WhisperModel('{chosen_model}', device='cpu', compute_type='int8', cpu_threads=8) + BatchedInferencePipeline...",
        flush=True,
    )
    model = WhisperModel(chosen_model, device="cpu", compute_type="int8", cpu_threads=8)
    pipe = BatchedInferencePipeline(model=model)

    total_files = len(AUDIO_TARGETS)
    for idx, item in enumerate(AUDIO_TARGETS, start=1):
        mod_id = item["module_id"]
        mod_title = item["module_title"]
        rel_path = item["audio_rel_path"]
        audio_path = WORKSPACE_DIR / rel_path
        stem = audio_path.stem

        out_dir = TRANSCRIPTS_DIR / mod_id
        out_dir.mkdir(parents=True, exist_ok=True)
        json_out = out_dir / f"{stem}.json"
        md_out = audio_path.parent / f"{stem}_transcript.md"

        if is_already_done(json_out, md_out):
            print(f"[{idx}/{total_files}] SKIP (already transcribed): {rel_path}", flush=True)
            continue

        if not audio_path.is_file():
            print(f"[{idx}/{total_files}] MISSING: {rel_path}", flush=True)
            continue

        print(f"[{idx}/{total_files}] Transcribing {rel_path} ({mod_id})...", flush=True)
        t0 = time.perf_counter()
        prompt = MODULE_PROMPTS.get(mod_id, "Cours d'ingénierie informatique 4GI EHEIM.")
        segments_iter, info = pipe.transcribe(
            str(audio_path),
            batch_size=16,
            chunk_length=15,
            without_timestamps=False,
            no_repeat_ngram_size=3,
            language="fr",
            beam_size=1,
            vad_filter=True,
            initial_prompt=prompt,
        )

        segments: list[dict[str, Any]] = []
        last_log = t0
        for seg in segments_iter:
            txt = seg.text.strip()
            if txt:
                segments.append(
                    {
                        "start": round(float(seg.start), 2),
                        "end": round(float(seg.end), 2),
                        "text": txt,
                    }
                )
            now = time.perf_counter()
            if now - last_log >= 30.0:
                last_log = now
                dur = float(getattr(info, "duration", 0.0) or 0.0)
                pct = (float(seg.end) / dur * 100.0) if dur > 0 else 0.0
                print(
                    f"   ... progress {format_ts(seg.end)}/{format_ts(dur)} ({pct:.1f}%), {len(segments)} segments, elapsed {now - t0:.1f}s",
                    flush=True,
                )

        elapsed = time.perf_counter() - t0
        duration_sec = round(float(getattr(info, "duration", 0.0) or 0.0), 2)
        payload = {
            "module_id": mod_id,
            "audio_rel_path": rel_path,
            "audio_name": audio_path.name,
            "duration_sec": duration_sec,
            "language": "fr",
            "model": chosen_model,
            "segments": segments,
        }

        tmp_json = json_out.with_suffix(".json.tmp")
        with open(tmp_json, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
        os.replace(tmp_json, json_out)

        md_text = build_markdown_transcript(payload, mod_title)
        tmp_md = md_out.with_suffix(".md.tmp")
        with open(tmp_md, "w", encoding="utf-8") as fh:
            fh.write(md_text)
        os.replace(tmp_md, md_out)

        rtf = duration_sec / max(elapsed, 0.001)
        print(
            f"[{idx}/{total_files}] DONE {audio_path.name}: {len(segments)} segments, "
            f"duration={format_ts(duration_sec)}, elapsed={elapsed:.1f}s ({rtf:.2f}x realtime)",
            flush=True,
        )


def main() -> int:
    parser = argparse.ArgumentParser(description="Transcribe 4GI S1 lecture audios locally.")
    parser.add_argument("--model", default="auto", choices=["auto", "base", "small", "tiny", "medium"])
    parser.add_argument("--benchmark-only", action="store_true")
    args = parser.parse_args()
    transcribe_all(model_choice=args.model, benchmark_only=args.benchmark_only)
    return 0


if __name__ == "__main__":
    sys.exit(main())
