"""Ekstrakcja sygnałów z logów i maskowanie wrażliwych danych."""

import re

SENSITIVE_PATTERNS = (
    ("token", re.compile(r"(?i)\b(bearer\s+)[a-z0-9._~+\-/=]{12,}"), r"\1[REDACTED]"),
    ("credential", re.compile(r"(?i)\b(api[_-]?key|secret|password|token)\s*([=:])\s*[^\s,;]+"), r"\1\2 [REDACTED]"),
    ("jwt", re.compile(r"\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b"), "[REDACTED_JWT]"),
    ("email", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"), "[REDACTED_EMAIL]"),
)

HTTP_CODE_PATTERN = re.compile(
    r"\b[1-5]\d{2}\b(?!\s*(?:ms|s|sec|secs|second|seconds|millisecond|milliseconds|min|minutes)\b)",
    re.IGNORECASE,
)


def sanitize_log(raw_log):
    """Maskuje typowe sekrety przed użyciem danych w RAG i LLM."""
    sanitized = raw_log
    masked_types = []
    for secret_type, pattern, replacement in SENSITIVE_PATTERNS:
        sanitized, replacements = pattern.subn(replacement, sanitized)
        if replacements:
            masked_types.append(secret_type)
    return sanitized, masked_types


def extract_log_signals(log):
    """Zwraca małą, deterministyczną metrykę pomocną w diagnozie."""
    http_codes = sorted(set(HTTP_CODE_PATTERN.findall(log)))
    levels = sorted(set(level.upper() for level in re.findall(r"\b(DEBUG|INFO|WARN(?:ING)?|ERROR|FATAL|CRITICAL)\b", log, re.I)))
    exceptions = sorted(set(re.findall(r"\b([A-Za-z_][\w.]*(?:Exception|Error|Timeout))\b", log)))
    services = re.findall(r"(?i)\b(?:service|component|app)\s*[=:]\s*([\w-]+)", log)
    return {
        "http_codes": http_codes,
        "levels": levels,
        "exceptions": exceptions[:3],
        "services": sorted(set(services))[:3],
    }