"""Mierzy jakość wyszukiwania RAG na podstawie docs/evaluation/retrieval_cases.json.
Testuje tylko retrieval (ChromaDB) — bez wywołania modelu Groq."""

import json
from pathlib import Path

from logalert import create_app
from logalert.repositories.runbook_repository import RunbookRepository
from logalert.services.analysis_service import validate_http_codes

CASES_FILE = Path(__file__).parent.parent / "docs" / "evaluation" / "retrieval_cases.json"


def evaluate():
    app = create_app()
    config = app.config
    repository = RunbookRepository(config)
    threshold = config["DISTANCE_THRESHOLD"]

    cases = json.loads(CASES_FILE.read_text(encoding="utf-8"))
    results = []

    for case in cases:
        match = repository.find_best_match(case["log"])
        # Ta sama logika odrzucania dopasowania co w prawdziwym API:
        # za duży dystans albo niezgodny kod HTTP = brak dopasowania.
        if match and (match["distance"] > threshold or not validate_http_codes(case["log"], match["content"])):
            match = None

        actual_id = match["id"] if match else "general_analysis"
        results.append({
            "id": case["id"],
            "expected": case["expected_runbook_id"],
            "actual": actual_id,
            "passed": actual_id == case["expected_runbook_id"],
        })

    passed_count = sum(1 for r in results if r["passed"])
    print(f"Wyniki ewaluacji retrieval ({passed_count}/{len(results)} trafień):\n")
    for r in results:
        status = "OK  " if r["passed"] else "BŁĄD"
        print(f"[{status}] {r['id']}: oczekiwano '{r['expected']}', otrzymano '{r['actual']}'")

    accuracy = round(passed_count / len(results) * 100, 1) if results else 0
    print(f"\nSkuteczność: {accuracy}%")
    return results


if __name__ == "__main__":
    evaluate()