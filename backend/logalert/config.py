"""Konfiguracja aplikacji pobierana ze zmiennych środowiskowych."""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")


class Config:
    DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    CHROMA_PATH = Path(os.getenv("CHROMA_PATH", BASE_DIR / "chroma_data"))
    CHROMA_COLLECTION = os.getenv("CHROMA_COLLECTION", "server_runbooks")
    EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
    DISTANCE_THRESHOLD = float(os.getenv("DISTANCE_THRESHOLD", "1.15"))
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
