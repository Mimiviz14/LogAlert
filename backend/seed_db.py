"""Synchronizuje plik JSON z lokalną bazą wektorową."""

import json
from pathlib import Path

from logalert import create_app
from logalert.repositories.runbook_repository import RunbookRepository

RUNBOOKS_FILE = Path(__file__).parent / "data" / "runbooks" / "runbooks.json"


def main():
    runbooks = json.loads(RUNBOOKS_FILE.read_text(encoding="utf-8"))
    app = create_app()
    RunbookRepository(app.config).replace_all(runbooks)
    print(f"Zsynchronizowano {len(runbooks)} runbooków.")


if __name__ == "__main__":
    main()
