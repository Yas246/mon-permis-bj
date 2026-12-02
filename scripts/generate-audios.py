#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Génère les audios TTS des questions (voix Microsoft gratuite via edge-tts).

Reprise après interruption : tout fichier présent et >= 1 Ko est sauté ; on ne
régénère que les manquants. Les échecs finaux sont listés et le script sort
en erreur s'il reste des audios manquants.

Usage :
  python scripts/generate-audios.py                      # génère tout ce qui manque
  python scripts/generate-audios.py --check              # liste les manquants, sans générer
  python scripts/generate-audios.py --ids=1,123,229      # sous-ensemble
  python scripts/generate-audios.py --voice=... --rate=+10% --concurrency=4
"""
import argparse
import asyncio
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSON_PATH = ROOT / "questions_reponses.json"
OUT_DIR = ROOT / "public" / "audios"

DEFAULT_VOICE = "fr-FR-VivienneMultilingualNeural"
MIN_BYTES = 1024
CONCURRENCY = 3
RETRIES = 2

def load_questions():
    data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    return data if isinstance(data, list) else data.get("questions", [])

def build_text(q):
    """« Question. ... Réponse A : ... Réponse B : ... » (la bonne réponse n'est pas révélée).

    Exercice visuel (au moins un choix sans texte, ex. 123) : lecture de
    l'énoncé seul — les choix sont des images à regarder à l'écran.
    """
    question = "Question. " + (q.get("question") or "").strip()
    choices = q.get("choices") or []
    texts = [
        (c.get("content") or "").strip() if isinstance(c, dict) else str(c).strip()
        for c in choices
    ]
    if texts and any(not t for t in texts):
        return question
    parts = [question]
    for i, t in enumerate(texts):
        parts.append("Réponse " + chr(ord("A") + i) + " : " + t + ".")
    return " ".join(parts)

def dest_for(qid):
    return OUT_DIR / ("q" + str(qid) + ".mp3")

def has_audio(qid):
    p = dest_for(qid)
    return p.exists() and p.stat().st_size >= MIN_BYTES

async def synth_one(edge_tts, q, voice, rate):
    dest = dest_for(int(q["id"]))
    dest.parent.mkdir(parents=True, exist_ok=True)
    comm = edge_tts.Communicate(build_text(q), voice, rate=rate)
    await comm.save(str(dest))
    if dest.stat().st_size < MIN_BYTES:
        raise RuntimeError("fichier généré trop court (< 1 Ko)")

async def run(questions, voice, rate, concurrency):
    import edge_tts
    sem = asyncio.Semaphore(concurrency)
    failures = []
    done = 0
    total = len(questions)
    t0 = time.time()

    async def one(q):
        nonlocal done
        qid = int(q["id"])
        async with sem:
            for attempt in range(RETRIES + 1):
                try:
                    await synth_one(edge_tts, q, voice, rate)
                    return
                except Exception as exc:
                    try:
                        dest_for(qid).unlink(missing_ok=True)
                    except OSError:
                        # Fichier verrouillé par un autre processus (ex. instance
                        # précédente toujours vivante) : réessayé à la relance.
                        pass
                    if attempt == RETRIES:
                        failures.append((qid, str(exc)))
                    else:
                        await asyncio.sleep(1.5 * (attempt + 1))
            done += 1
            if done % 10 == 0 or done == total:
                secs = time.time() - t0
                print("[%d/%d] (%.0f s écoulées)" % (done, total, secs), flush=True)

    await asyncio.gather(*[one(q) for q in questions])
    return failures

async def amain():
    # Console Windows : forcer l'UTF-8 pour des logs lisibles (pipes npm, etc.).
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default=DEFAULT_VOICE)
    ap.add_argument("--rate", default="+0%")
    ap.add_argument("--ids", default="", help="ex. 1,123,229")
    ap.add_argument("--check", action="store_true", help="liste les manquants sans générer")
    ap.add_argument("--concurrency", type=int, default=CONCURRENCY)
    args = ap.parse_args()

    questions = load_questions()
    if args.ids:
        wanted = {int(x) for x in args.ids.split(",") if x.strip()}
        questions = [q for q in questions if int(q["id"]) in wanted]

    missing = [q for q in questions if not has_audio(int(q["id"]))]
    if args.check:
        print("%d audio(s) manquant(s) sur %d" % (len(missing), len(questions)))
        for q in missing:
            partial = " (fichier partiel ?)" if dest_for(int(q["id"])).exists() else ""
            print("  -", q["id"], partial)
        return 1 if missing else 0

    if not missing:
        print("Rien à générer : tous les audios existent.")
        return 0

    print("%d audio(s) à générer sur %d (voix %s, concurrence %d)" % (
        len(missing), len(questions), args.voice, args.concurrency), flush=True)
    failures = await run(missing, args.voice, args.rate, args.concurrency)
    print("Terminé : %d OK, %d échec(s)" % (len(missing) - len(failures), len(failures)))
    for qid, err in failures[:20]:
        print("  ÉCHEC q%d : %s" % (qid, err[:100]))
    return 1 if failures else 0

if __name__ == "__main__":
    sys.exit(asyncio.run(amain()))
