from logalert.services.log_parser import extract_log_signals, sanitize_log


def test_masks_password():
    sanitized, masked_types = sanitize_log("Config error: password=supersecret123")
    assert "supersecret123" not in sanitized
    assert "[REDACTED]" in sanitized
    assert "credential" in masked_types


def test_masks_bearer_token():
    sanitized, masked_types = sanitize_log("Authorization header: Bearer abcdefghij1234567890")
    assert "abcdefghij1234567890" not in sanitized
    assert "token" in masked_types


def test_masks_jwt():
    jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
    sanitized, masked_types = sanitize_log(f"Token received: {jwt}")
    assert jwt not in sanitized
    assert "[REDACTED_JWT]" in sanitized
    assert "jwt" in masked_types


def test_masks_email():
    sanitized, masked_types = sanitize_log("Contact user@example.com for details")
    assert "user@example.com" not in sanitized
    assert "[REDACTED_EMAIL]" in sanitized
    assert "email" in masked_types


def test_leaves_clean_log_unchanged():
    log = "ERROR service=orders HTTP 503: database connection pool exhausted"
    sanitized, masked_types = sanitize_log(log)
    assert sanitized == log
    assert masked_types == []


def test_detects_real_http_code():
    result = extract_log_signals("ERROR service=orders HTTP 503: database connection pool exhausted")
    assert result["http_codes"] == ["503"]


def test_ignores_duration_in_milliseconds():
    # Test regresyjny dla buga, ktory naprawilysmy: "500 milliseconds"
    # nie powinno byc traktowane jak kod HTTP.
    result = extract_log_signals("ERROR Redis connection timeout after 500 milliseconds")
    assert result["http_codes"] == []


def test_detects_log_levels():
    result = extract_log_signals("WARN something odd happened, then ERROR occurred")
    assert result["levels"] == ["ERROR", "WARN"]


def test_detects_exception_name():
    result = extract_log_signals("Caught NullPointerException while processing request")
    assert "NullPointerException" in result["exceptions"]


def test_detects_service_name():
    result = extract_log_signals("service=orders failed to respond")
    assert result["services"] == ["orders"]