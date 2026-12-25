# LogAlert AI

Gdy strona albo aplikacja przestaje działać, zostawia po sobie techniczny zapis błędu, czyli log. LogAlert AI tłumaczy taki zapis na zwykły język i podpowiada, co zrobić krok po kroku.

![Ekran główny LogAlert AI](logalert.png)

**Jak to działa w skrócie:** wklejasz log, aplikacja ukrywa hasła i adresy e-mail, szuka podobnego przypadku w swojej bazie wiedzy, a AI na tej podstawie pisze wyjaśnienie po polsku.

## Szczegóły techniczne

LogAlert AI to aplikacja RAG pomagająca programistom interpretować logi błędów i wybierać kolejne kroki diagnostyczne. Łączy lokalną bazę runbooków w ChromaDB z modelem LLM dostępnym przez Groq.

## Funkcje

- analiza pojedynczego logu w języku polskim, z krokami diagnostycznymi w formie listy numerowanej;
- wyszukiwanie pasującego runbooka w lokalnej bazie wektorowej (RAG);
- walidacja kodów HTTP ograniczająca nietrafione dopasowania;
- identyfikator runbooka, wynik dopasowania i poziom pewności w odpowiedzi API;
- automatyczne maskowanie tokenów, haseł, kluczy i adresów e-mail przed wysłaniem logu do modelu;
- deterministyczne wyciąganie kodów HTTP, poziomów logów, wyjątków i usług;
- interfejs React z historią bieżącej sesji.

## Struktura

```text
backend/
  logalert/                  # API Flask, serwisy i repozytoria
  data/runbooks/              # źródłowe dane wiedzy RAG
  tests/                       # testy jednostkowe i API
  seed_db.py                   # synchronizacja JSON → ChromaDB
  evaluate_retrieval.py        # ewaluacja jakości retrievalu RAG
frontend/
  src/services/api.js          # komunikacja z backendem
  src/data/sampleLogs.js       # przykłady do prezentacji projektu
  src/App.jsx                  # interfejs aplikacji
docs/evaluation/                # przypadki do oceny jakości retrievalu
```

## Uruchomienie lokalne

Wymagane są Python 3.11+ oraz Node.js 20+.

1. W katalogu `backend` utwórz środowisko wirtualne i zainstaluj zależności z `requirements.txt`.
2. Skopiuj `backend/.env.example` jako `backend/.env` i uzupełnij `GROQ_API_KEY`.
3. Z poziomu `backend` uruchom `python seed_db.py`, aby wczytać runbooki do ChromaDB.
4. Uruchom API: `python app.py`.
5. W drugim terminalu przejdź do `frontend`, zainstaluj pakiety (`npm install`) i uruchom `npm run dev`.

Backend i frontend to dwa osobne procesy — oba muszą działać jednocześnie, w dwóch oddzielnych terminalach. Domyślnie frontend działa pod `http://localhost:5173`, a API pod `http://localhost:5000`.

## Testy

Z katalogu `backend` uruchom:

```
pytest -v
```

Pokrywa to maskowanie danych wrażliwych (`sanitize_log`), ekstrakcję sygnałów z logu (`extract_log_signals`), walidację dopasowań (`validate_http_codes`) oraz podstawowe endpointy API.

### Ewaluacja jakości retrievalu

`docs/evaluation/retrieval_cases.json` zawiera zestaw logów z oczekiwanymi identyfikatorami runbooków. Skrypt `evaluate_retrieval.py` testuje sam mechanizm wyszukiwania (ChromaDB + walidacja kodów HTTP), bez wywoływania modelu Groq:

```
python evaluate_retrieval.py
```

Aktualny wynik na zestawie testowym: **5/5 (100%)**.

## Konfiguracja

Backend korzysta z `backend/.env`; szablon znajduje się w `backend/.env.example`. Frontend może użyć `frontend/.env` z `VITE_API_URL`, aby zmienić adres API.
