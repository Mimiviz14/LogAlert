"""Łączy wyszukiwanie RAG z generowaniem odpowiedzi LLM."""

import re

from groq import Groq

from ..repositories.runbook_repository import RunbookRepository
from .log_parser import extract_log_signals, sanitize_log


class InvalidLogError(ValueError):
    pass


class ServiceConfigurationError(RuntimeError):
    pass


HTTP_CODE_PATTERN = re.compile(
    r"\b[45]\d{2}\b(?!\s*(?:ms|s|sec|secs|second|seconds|millisecond|milliseconds|min|minutes)\b)",
    re.IGNORECASE,
)


def validate_http_codes(user_query, runbook_content):
    """Odrzuca runbook dla innego kodu 4xx/5xx niż ten z logu."""
    query_codes = set(HTTP_CODE_PATTERN.findall(user_query))
    return not query_codes or query_codes.issubset(set(HTTP_CODE_PATTERN.findall(runbook_content)))


def build_prompt(raw_log, runbook=None):
    context = runbook or "Brak dedykowanego runbooka w lokalnej bazie wiedzy."
    source_instruction = "Oprzyj rekomendacje na runbooku." if runbook else "Zaznacz, że to ogólna analiza automatyczna."
    return (
        "Jesteś ekspertem DevOps analizującym logi aplikacji. Odpowiedz po polsku, zwięźle i w Markdown. "
        "Podaj znaczenie błędu, prawdopodobną przyczynę, kroki diagnostyczne i bezpieczne kroki naprawcze. "
        "Kroki przedstaw jako numerowaną listę (1., 2., 3. ...), nie jako tabelę. "
        f"{source_instruction} Nie wymyślaj faktów.\n\nLog:\n{raw_log}\n\nKontekst RAG:\n{context}"
    )


class AnalysisService:
    def __init__(self, config):
        if not config.get("GROQ_API_KEY"):
            raise ServiceConfigurationError("Missing GROQ_API_KEY")
        self.threshold = config["DISTANCE_THRESHOLD"]
        self.repository = RunbookRepository(config)
        self.llm_client = Groq(api_key=config["GROQ_API_KEY"])

    def analyze(self, raw_log):
        if not raw_log:
            raise InvalidLogError("Treść logu nie może być pusta.")
        safe_log, masked_types = sanitize_log(raw_log)
        match = self.repository.find_best_match(safe_log)
        if match and (match["distance"] > self.threshold or not validate_http_codes(safe_log, match["content"])):
            match = None
        runbook = match["content"] if match else None
        completion = self.llm_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": build_prompt(safe_log, runbook)}],
            temperature=0.3,
        )
        return {
            "detected_issue_id": match["id"] if match else "general_analysis",
            "raw_runbook_context": runbook,
            "retrieval": self._build_retrieval_metadata(match),
            "log_summary": extract_log_signals(safe_log),
            "security": {"masked": bool(masked_types), "masked_types": masked_types},
            "ai_analysis": completion.choices[0].message.content,
        }

    def _build_retrieval_metadata(self, match):
        if not match:
            return {
                "matched": False,
                "source": "Ogólna analiza modelu",
                "confidence": "brak",
                "score": 0,
                "distance": None,
            }
        score = max(0, min(100, round((1 - match["distance"] / self.threshold) * 100)))
        confidence = "wysoka" if score >= 75 else "średnia" if score >= 45 else "niska"
        return {
            "matched": True,
            "source": "Lokalny runbook",
            "confidence": confidence,
            "score": score,
            "distance": round(match["distance"], 4),
        }
