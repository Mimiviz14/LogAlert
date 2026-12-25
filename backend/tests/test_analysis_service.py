from logalert.services.analysis_service import validate_http_codes


def test_accepts_matching_http_code():
    query = "ERROR service=orders HTTP 503: database connection pool exhausted"
    runbook = "Błąd 503 Service Unavailable dla bazy danych: sprawdź limity puli."
    assert validate_http_codes(query, runbook) is True


def test_rejects_mismatched_http_code():
    query = "ERROR HTTP 404 Not Found"
    runbook = "Błąd 503 Service Unavailable dla bazy danych."
    assert validate_http_codes(query, runbook) is False


def test_accepts_when_query_has_no_http_code():
    query = "ERROR Redis connection timeout"
    runbook = "Dowolna treść runbooka bez kodu HTTP."
    assert validate_http_codes(query, runbook) is True


def test_duration_in_ms_is_not_treated_as_http_code():
    # Test regresyjny dla buga, ktory naprawilysmy: dopasowanie do
    # err_redis_timeout nie powinno byc odrzucane przez fałszywy "kod" 500.
    query = "ERROR Redis connection timeout after 500 milliseconds"
    runbook = "Błąd Redis timeout: sprawdź dostępność instancji Redis."
    assert validate_http_codes(query, runbook) is True