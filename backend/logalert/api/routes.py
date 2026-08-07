"""Endpointy publicznego API."""

from flask import Blueprint, current_app, jsonify, request

from ..services.analysis_service import AnalysisService, InvalidLogError, ServiceConfigurationError

api = Blueprint("api", __name__)


def get_analysis_service():
    service = current_app.extensions.get("analysis_service")
    if service is None:
        service = AnalysisService(current_app.config)
        current_app.extensions["analysis_service"] = service
    return service


@api.post("/alert")
def analyze_alert():
    payload = request.get_json(silent=True) or {}
    raw_log = payload.get("log", "")
    if not isinstance(raw_log, str) or not raw_log.strip():
        return jsonify({"status": "error", "message": "Pole 'log' jest wymagane."}), 400
    if len(raw_log) > 20_000:
        return jsonify({"status": "error", "message": "Log nie może przekraczać 20 000 znaków."}), 400
    try:
        return jsonify({"status": "success", **get_analysis_service().analyze(raw_log.strip())})
    except ServiceConfigurationError as error:
        current_app.logger.error("Configuration error: %s", error)
        return jsonify({"status": "error", "message": "Usługa nie jest skonfigurowana."}), 503
    except InvalidLogError as error:
        return jsonify({"status": "error", "message": str(error)}), 400
    except Exception:
        current_app.logger.exception("Unexpected error during log analysis")
        return jsonify({"status": "error", "message": "Wystąpił nieoczekiwany błąd serwera."}), 500
