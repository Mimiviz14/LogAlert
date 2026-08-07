# LogAlert AI

LogAlert AI to aplikacja RAG pomagająca programistom interpretować logi błędów i wybierać kolejne kroki diagnostyczne. Łączy lokalną bazę runbooków w ChromaDB z modelem LLM dostępnym przez Groq.

## Funkcje

- analiza pojedynczego logu w języku polskim;
- wyszukiwanie pasującego runbooka w lokalnej bazie wektorowej;
- walidacja kodów HTTP ograniczająca nietrafione dopasowania;
- identyfikator runbooka, wynik dopasowania i poziom pewności w odpowiedzi API;
- automatyczne maskowanie tokenów, haseł, kluczy i adresów e-mail przed wysłaniem logu do modelu;
- deterministyczne wyciąganie kodów HTTP, poziomów logów, wyjątków i usług;
- interfejs React z historią bieżącej sesji.

## Struktura

```text
backend/
  logalert/              # API Flask, serwisy i repozytoria
  data/runbooks/         # źródłowe dane wiedzy RAG
  tests/                 # testy API
  seed_db.py             # synchronizacja JSON → ChromaDB
frontend/
  src/services/api.js    # komunikacja z backendem
  src/data/sampleLogs.js # przykłady do prezentacji projektu
  src/App.jsx            # interfejs aplikacji
docs/evaluation/         # przypadki do oceny jakości retrievalu
```

## Uruchomienie lokalne

Wymagane są Python 3.11+ oraz Node.js 20+.

1. W katalogu `backend` utwórz środowisko wirtualne i zainstaluj zależności z `requirements.txt`.
2. Skopiuj `backend/.env.example` jako `backend/.env` i uzupełnij `GROQ_API_KEY`.
3. Z poziomu `backend` uruchom `python seed_db.py`, aby wczytać runbooki do ChromaDB.
4. Uruchom API: `python app.py`.
5. W drugim terminalu przejdź do `frontend`, zainstaluj pakiety i uruchom `npm run dev`.

Domyślnie frontend działa pod `http://localhost:5173`, a API pod `http://localhost:5000`.

## Testy

Z katalogu `backend` uruchom `pytest`.

Przypadki z `docs/evaluation/retrieval_cases.json` zawierają logi i oczekiwane
identyfikatory runbooków. Mogą służyć jako stały zestaw do mierzenia jakości RAG.

## Konfiguracja

Backend korzysta z `backend/.env`; szablon znajduje się w `backend/.env.example`. Frontend może użyć `frontend/.env` z `VITE_API_URL`, aby zmienić adres API.
