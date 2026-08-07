from logalert import create_app


def test_health_check():
    response = create_app({"TESTING": True}).test_client().get("/health")
    assert response.status_code == 200
    assert response.json["status"] == "ok"


def test_alert_requires_log_field():
    response = create_app({"TESTING": True}).test_client().post("/api/alert", json={"log_message": "Database unavailable"})
    assert response.status_code == 400
    assert "log" in response.json["message"]


def test_alert_rejects_invalid_json_body():
    response = create_app({"TESTING": True}).test_client().post("/api/alert", data="not json", content_type="text/plain")
    assert response.status_code == 400
