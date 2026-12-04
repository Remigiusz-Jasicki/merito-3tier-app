# SalaGo

[![CI/CD](https://github.com/Remigiusz-Jasicki/merito-3tier-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Remigiusz-Jasicki/merito-3tier-app/actions/workflows/ci.yml)

**Live URL (Backend API):** https://salago-backend.onrender.com (oraz endpoint metryk: `https://salago-backend.onrender.com/api/metrics`)

SalaGo to aplikacja edukacyjna do przeglądania i zarządzania salami uczelnianymi. W aktualnej wersji użytkownik może wyświetlać listę sal, filtrować ją według dostępności i minimalnej pojemności oraz dodawać, edytować i usuwać sale. Aplikacja nie obsługuje jeszcze rezerwacji terminów, logowania ani powiadomień.

## Aktualny stan projektu

- **Frontend:** React i Vite (obsługa listy sal, filtrowania po dostępności i minimalnej pojemności oraz operacji CRUD).
- **Backend:** Node.js i Express, REST API z walidacją danych, endpointem `/health` oraz endpointem metryk `/api/metrics`.
- **Baza danych:** lokalna SQLite (`backend/salago.db`) wykorzystywana przy uruchomieniu lokalnym oraz w testach.
- **Wdrożenie i CI/CD:** backend działa w chmurze pod adresem `https://salago-backend.onrender.com`, a proces budowania, wdrożenia oraz testów automatycznych (API i E2E) jest realizowany w GitHub Actions (`.github/workflows/ci.yml`).
- **Monitoring i FinOps:** zbierane są metryki wydajności procesu backendu i logi w Render, a koszty chmurowe są kontrolowane budżetem w Microsoft Azure (`SALAGO-Monthly-Budget`, limit 10 USD, progi 50% / 80% / 100%).
- **Zakres planowany:** pełna migracja bazy danych do Azure SQL Database oraz funkcje rezerwacji terminów, logowania i powiadomień pozostają w dalszych planach rozwoju.

## Praca zespołowa

| Osoba | Rola |
|---|---|
| Remigiusz Jasicki | PM / DevOps |
| Bartosz Bowszys | Frontend |
| Filip Sontowski | Backend |
| Oliwier Hanc | DBA |

Zmiany należy przygotowywać na osobnych gałęziach, poddawać przeglądowi w Pull Request i dopiero potem scalać do `main`.

Projekt realizowany w ramach zajęć na WSB Merito Wrocław.

## Architektura

```mermaid
flowchart TD
    A["Użytkownik w przeglądarce"] --> B["Frontend React i Vite"]
    B -->|"REST API HTTP"| C["Backend Express"]
    C -->|"Zapytania SQL"| D[("Lokalna baza SQLite")]
    D --> C
    C -->|"JSON"| B
```

## Struktura repozytorium

| Ścieżka | Znaczenie |
|---|---|
| `frontend/` | Interfejs React, formularz i lista sal |
| `frontend/src/services/api.js` | Wywołania REST API |
| `backend/server.js` | Endpointy CRUD i walidacja po stronie serwera |
| `backend/database.js` | Utworzenie bazy i tabeli SQLite, dane początkowe |
| `backend/salago.db` | Lokalny plik danych, ignorowany przez Git |
| `config/`, `docs/` | Katalogi pomocnicze projektu |

## Uruchomienie lokalne

Wymagane są Node.js 22, npm i dwa terminale. Polecenia `npm.cmd` są przeznaczone dla PowerShell w Windows; w innych powłokach można użyć `npm`.

### Backend

Otwórz terminal w folderze `backend` i uruchom:

```powershell
npm.cmd install
node server.js
```

API działa domyślnie na `http://localhost:3000`. Przy pierwszym uruchomieniu `backend/database.js` tworzy `salago.db`, tabelę `sale` i osiem przykładowych rekordów. Kolejne uruchomienia zachowują zapisane dane.

### Frontend

Otwórz drugi terminal w folderze `frontend` i uruchom:

```powershell
npm.cmd install
```

Utwórz lokalny plik `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_USE_MOCK=false
```

Następnie uruchom:

```powershell
npm.cmd run dev
```

Otwórz adres podany przez Vite, zwykle `http://localhost:5173`. Backend musi być uruchomiony równolegle. Zmienne `VITE_*` są widoczne po stronie przeglądarki, więc nie należy w nich umieszczać haseł.

### Budowanie frontendu

```powershell
cd frontend
npm.cmd run build
```

Wynikiem jest folder `frontend/dist/`.

## REST API

Adres bazowy lokalnie: `http://localhost:3000/api` (oraz produkcyjnie: `https://salago-backend.onrender.com`).

**Autoryzacja i dostęp:** W obecnej wersji edukacyjnej API nie wymaga logowania ani tokenów uwierzytelniających (endpointy są publicznie dostępne). W trybie lokalnym ruch z przeglądarki jest ograniczony przez politykę CORS do frontendu działającego na porcie `5173`.

**Parametry i nagłówki HTTP:** Żądania wysyłające lub aktualizujące dane (`POST`, `PUT`) powinny zawierać nagłówek `Content-Type: application/json` oraz komplet poprawnych pól obiektu sali w ciele żądania (JSON). Endpointy operujące na konkretnym rekordzie (`/sale/:id`) wymagają parametru ścieżki `:id` (identyfikatora sali).

| Metoda | Endpoint | Opis | Parametry / nagłówki | Autoryzacja | Sukces | Typowe błędy |
|---|---|---|---|---|---|---|
| GET | `/health` | Sprawdzenie stanu działania backendu | Brak | Brak (publiczny) | 200 OK | — |
| GET | `/api/metrics` | Metryki procesu backendu (żądania, czas odpowiedzi, CPU, RAM) | Brak | Brak (publiczny) | 200 OK | — |
| GET | `/sale` | Pobranie listy sal | Opcjonalne parametry zapytania (filtry) | Brak (publiczny) | 200 OK | — |
| GET | `/sale/:id` | Pobranie wskazanej sali | Parametr ścieżki `:id` | Brak (publiczny) | 200 OK | 404 Not Found |
| POST | `/sale` | Utworzenie sali | Nagłówek `Content-Type: application/json`, body JSON | Brak (publiczny) | 201 Created | 400 Bad Request |
| PUT | `/sale/:id` | Pełna aktualizacja sali | Parametr ścieżki `:id`, nagłówek `Content-Type: application/json`, body JSON | Brak (publiczny) | 200 OK | 400 Bad Request, 404 Not Found |
| DELETE | `/sale/:id` | Usunięcie sali | Parametr ścieżki `:id` | Brak (publiczny) | 204 No Content (bez treści) | 404 Not Found |

Przykładowe żądanie `POST /api/sale`:

```json
{
  "nazwa": "D101",
  "budynek": "D",
  "pietro": 1,
  "pojemnosc": 35,
  "wyposazenie": ["rzutnik", "tablica"],
  "dostepna": true
}
```

Przykładowa odpowiedź `201 Created` (identyfikator zależy od stanu bazy):

```json
{
  "id": 9,
  "nazwa": "D101",
  "budynek": "D",
  "pietro": 1,
  "pojemnosc": 35,
  "wyposazenie": ["rzutnik", "tablica"],
  "dostepna": true
}
```

Przykładowa odpowiedź błędu walidacji `400 Bad Request`:

```json
{ "error": "Niepoprawna pojemność" }
```

## Baza danych i walidacja

Tabela `sale` ma kolumny: `id` (klucz główny), `nazwa`, `budynek`, `pietro`, `pojemnosc`, `wyposazenie` i `dostepna`. Lista wyposażenia jest zapisywana jako JSON w kolumnie tekstowej, a dostępność jako wartość 0 lub 1. Backend konwertuje te dane do tablicy i wartości logicznej w odpowiedziach API.

Frontend sprawdza wymagane pola oraz poprawność piętra i pojemności. Backend niezależnie weryfikuje przesłane dane i zwraca status 400 dla niepoprawnych żądań. Interfejs wyświetla stan ładowania, komunikaty powodzenia oraz błędy połączenia lub zapisu.
## Monitoring i FinOps

### Monitoring aplikacji

Backend aplikacji SalaGo został wyposażony w podstawowe mechanizmy monitorowania działania API.

Dostępne są następujące informacje:
- liczba obsłużonych żądań HTTP,
- czas odpowiedzi API,
- wykorzystanie procesora CPU przez proces backendu,
- zużycie pamięci RAM przez proces backendu.

Dane pomiarowe są udostępniane przez endpoint:

`https://salago-backend.onrender.com/api/metrics`

Backend generuje również logi zawierające metodę HTTP, ścieżkę żądania, kod odpowiedzi oraz czas obsługi. Logi można przeglądać w konsoli Render, w zakładce **Logs**.

Na podstawie zebranych pomiarów przygotowano dashboard zawierający wykresy wykorzystania CPU, pamięci RAM, czasu odpowiedzi API oraz liczby zapytań HTTP.

Pomiary CPU i RAM dotyczą procesu Node.js, a nie całego środowiska hostingowego.

### FinOps i kontrola kosztów

W ramach kontroli kosztów infrastruktury chmurowej skonfigurowano budżet w Microsoft Azure.

Utworzony budżet:
- Nazwa: `SALAGO-Monthly-Budget`
- Miesięczny limit: 10 USD
- Próg ostrzegawczy 50%: 5 USD
- Próg ostrzegawczy 80%: 8 USD
- Próg ostrzegawczy 100%: 10 USD
- Powiadomienia: wiadomości e-mail po przekroczeniu skonfigurowanych progów.

Budżet umożliwia kontrolowanie wydatków i otrzymywanie informacji o zbliżaniu się do ustalonego limitu.

Dodatkowo wykorzystanie zasobów backendu jest analizowane na podstawie pomiarów CPU, RAM i czasu odpowiedzi API. Pozwala to oceniać obciążenie aplikacji i lepiej planować wykorzystanie zasobów.

## Sprawdzenie działania

1. Uruchom backend i frontend.
2. Sprawdź listę sal w interfejsie i pod adresem `http://localhost:3000/api/sale`.
3. Dodaj nową salę, zmień jej dane i sprawdź komunikaty sukcesu.
4. Spróbuj zapisać salę z pojemnością 0 — formularz powinien zablokować zapis.
5. Dodaj salę i uruchom ponownie backend — rekord powinien pozostać w SQLite.
6. Usuń testową salę i sprawdź odświeżoną listę.
7. Zatrzymaj backend i odśwież frontend — powinien pojawić się komunikat błędu połączenia.
8. Uruchom `npm.cmd run build` w folderze frontend.

## Testy automatyczne (Blok 11)

Projekt ma dwa poziomy testów automatycznych:

| Poziom | Narzędzie | Plik | Co sprawdza |
|---|---|---|---|
| Integracyjne (API) | Jest + Supertest | `backend/tests/api.test.js` | statusy HTTP, nagłówki, strukturę JSON endpointów `/health` i `/api/sale` |
| End-to-End (UI) | Playwright | `frontend/tests/e2e.spec.js` | dodanie sali przez formularz i jej pojawienie się w tabeli |

### Uruchomienie lokalne

Wymagany Node.js 22. Backend i frontend uruchamiasz w dwóch osobnych terminalach.

**1. Backend i testy API**

```
cd backend
npm install --ignore-scripts
npm start
```

Flaga `--ignore-scripts` jest potrzebna, bo bez niej npm na Windows próbuje kompilować bibliotekę `better-sqlite3` (błąd `gyp ERR! find VS`). Biblioteka ma gotowe binaria, więc kompilacja nie jest potrzebna.

W drugim terminalu:

```
cd backend
npm run test:api
```

Testy domyślnie łączą się z `http://localhost:3000`. Inny adres (np. produkcyjny) podajesz w zmiennej `LIVE_APP_URL`:

```
set LIVE_APP_URL=https://adres-api-w-chmurze   (Windows cmd)
npm run test:api
```

**2. Frontend i test E2E**

W `frontend/.env.local` ustaw `VITE_USE_MOCK=false` i `VITE_API_BASE_URL=http://localhost:3000/api`, a potem:

```
cd frontend
npm install
npx playwright install chromium
npm run dev
```

W kolejnym terminalu:

```
cd frontend
npm run test:e2e
npx playwright show-report
```

Frontend musi działać na porcie **5173**. Tylko z tego adresu backend przyjmuje zapytania (CORS).

### Wyniki w CI/CD

Testy uruchamia job **„Testy integracyjne i E2E (post-deploy)”** w `.github/workflows/ci.yml`, automatycznie po jobie `deploy`, w trybie headless.

- **Zielony job**: wszystkie testy API i E2E przeszły.
- **Czerwony job**: rozwiń krok, który się nie powiódł. Lista testów pokaże, która asercja zawiodła.
- Artefakt **`playwright-report`** (zawsze): pobierz zip z podsumowania przebiegu, rozpakuj i otwórz komendą `npx playwright show-report <folder>`.
- Artefakt **`playwright-test-results`** (tylko przy błędzie): zrzuty ekranu `.png`, nagrania `.webm`, ślady `trace.zip` (podgląd: `npx playwright show-trace trace.zip`) oraz logi backendu i frontendu.
