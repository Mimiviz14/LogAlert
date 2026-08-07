"""Fabryka aplikacji Flask dla LogAlert AI."""

from flask import Flask
from flask_cors import CORS

from .api.routes import api
from .config import Config


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    app.register_blueprint(api, url_prefix="/api")

    @app.get("/health")
    def health_check():
        return {"status": "ok", "service": "logalert-ai"}

    return app
