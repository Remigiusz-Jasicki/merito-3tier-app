# SalaGo

SalaGo to aplikacja edukacyjna do przeglądania i zarządzania salami uczelnianymi. W aktualnej wersji użytkownik może wyświetlać listę sal, filtrować ją według dostępności i minimalnej pojemności oraz dodawać, edytować i usuwać sale. Aplikacja nie obsługuje jeszcze rezerwacji terminów, logowania ani powiadomień.

## Aktualny stan projektu

- Frontend: React i Vite.
- Backend: Node.js i Express, REST API.
- Baza danych: lokalna SQLite (`backend/salago.db`).
- Integracja: HTTP JSON pomiędzy frontendem a backendem, zapytania SQL do SQLite.
- Środowisko: lokalne. Integracja z Azure SQL Database i automatyczne wdrożenie nie zostały jeszcze wykonane.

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

Adres bazowy: `http://localhost:3000/api`.

| Metoda | Endpoint | Opis | Sukces | Typowe błędy |
|---|---|---|---|---|
| GET | `/sale` | Pobranie listy sal | 200 | — |
| GET | `/sale/:id` | Pobranie wskazanej sali | 200 | 404 |
| POST | `/sale` | Utworzenie sali | 201 | 400 |
| PUT | `/sale/:id` | Pełna aktualizacja sali | 200 | 400, 404 |
| DELETE | `/sale/:id` | Usunięcie sali | 204 (bez treści) | 404 |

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

## Ograniczenia i dalsze prace

- SQLite jest bazą lokalną i nie dowodzi integracji z Azure SQL Database wymaganej docelowo w projekcie chmurowym.
- Przed wdrożeniem do Azure trzeba przygotować bazę Azure SQL, połączenie backendu z nią oraz konfigurację sieci i sekretów.
- Obecna wersja nie realizuje rezerwacji sal, powiadomień ani logowania Microsoft 365.
- Build frontendu został przetestowany lokalnie; automatyczny pipeline CI/CD i wdrożenie chmurowe wymagają osobnej konfiguracji.

## Praca zespołowa

| Osoba | Rola |
|---|---|
| Remigiusz Jasicki | PM / DevOps |
| Bartosz Bowszys | Frontend |
| Filip Sontowski | Backend |
| Oliwier Hanc | DBA |

Zmiany należy przygotowywać na osobnych gałęziach, poddawać przeglądowi w Pull Request i dopiero potem scalać do `main`.

Projekt realizowany w ramach zajęć na WSB Merito Wrocław.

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
