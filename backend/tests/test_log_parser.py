from logalert.services.log_parser import extract_log_signals, sanitize_log


def test_sanitize_log_masks_common_secrets():
    safe_log, masked_types = sanitize_log("Authorization: Bearer abcdefghijklmnop email=dev@example.com")
    assert "abcdefghijklmnop" not in safe_log
    assert "dev@example.com" not in safe_log
    assert set(masked_types) == {"token", "email"}


def test_extract_log_signals_returns_useful_fields():
    result = extract_log_signals("ERROR service=payments HTTP 503 DatabaseTimeout")
    assert result["http_codes"] == ["503"]
    assert result["levels"] == ["ERROR"]
    assert result["services"] == ["payments"]
    assert result["exceptions"] == ["DatabaseTimeout"]
