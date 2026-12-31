# Kami Sensei · Dzienny Radar Newsów (`tools/news-radar`)

Niezależne narzędzie CLI / cron, które raz dziennie przeszukuje światowe, japońskie i polskie źródła pod kątem:

1. **Trychologii** — leczenie włosów, łysienie, mikrobiom skóry głowy, badania naukowe (m.in. PubMed), nowinki.
2. **Head Spa** — japońskie Head Spa (ヘッドスパ, 頭浸浴), nowe metody, techniki i sprzęt zabiegowy.
3. **Dermatologii z gwiazdką** — **wyłącznie** dermatologia dotycząca **głowy, skóry głowy i włosów** (dermatologia twarzy, ciała i paznokci jest automatycznie odrzucana).
4. **Sprzętu i kamer** — urządzenia trychologiczne, wideotrychoskopy, kamery AI, sprzęt dermatologiczny do skóry głowy i urządzenia Head Spa.
5. **Nowych naturalnych produktów** — naturalne kosmetyki, wcierki, szampony i peelingi do przetestowania.

Wyniki są dzielone na trzy osobne sekcje w kolejności priorytetów:
- **🇵🇱 Polska** (rynek priorytetowy)
- **🇯🇵 Japonia** (rynek priorytetowy — tłumaczone z japońskiego na naturalny polski)
- **🌍 Świat** (reszta świata + świeże badania PubMed)

Dla każdego newsa otrzymujesz:
- krótki tytuł i 1-zdaniową esencję,
- **skrypt wideo na 20–30 sekund czytania** (50–70 słów + wbudowany tryb Telepromptera w raporcie HTML),
- **gotowy krótki post na LinkedIn / Instagram** z hashtagami,
- źródło (nazwa, data, język, bezpośredni link),
- **pobraną grafikę źródłową** zapisaną lokalnie w podfolderze `images/` (jeśli artykuł posiada grafikę).

---

## Szybki start

### 1. Skonfiguruj klucz Google Gemini API

```bash
cp tools/news-radar/.env.example tools/news-radar/.env
```

Otwórz `tools/news-radar/.env` i wklej swój klucz z [Google AI Studio](https://aistudio.google.com/apikey):

```env
GEMINI_API_KEY=twoj_klucz_tutaj
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 2. Sprawdź konfigurację

```bash
npm run radar:check
```

### 3. Uruchom skanowanie

```bash
npm run radar:run
```

Po 1–3 minutach w folderze `tools/news-radar/reports/YYYY-MM-DD/` (oraz pod skrótem `reports/latest/`) pojawią się:
- `report.html` — interaktywny raport z filtrami, kopiowaniem 1-klikiem, Teleprompterem i podglądem grafik,
- `report.md` — raport Markdown,
- `report.json` — ustrukturyzowany JSON,
- `images/` — folder z pobranymi grafikami ze źródeł.

> Chcesz obejrzeć format raportu przed dodaniem klucza API? Uruchom `npm run radar:demo`.

---

## Przydatne opcje CLI

```bash
# Tylko rynek polski i japoński
npm run radar:run -- --market poland,japan

# Więcej newsów na rynek i dłuższe okno czasowe (np. po urlopie)
npm run radar:run -- --max-per-market 8 --lookback-days 7

# Ponowne uruchomienie tego samego dnia (z pominięciem historii data/seen.json)
npm run radar:run -- --ignore-history

# Bez pobierania grafik lokalnie
npm run radar:run -- --no-images

# Ręczne wysłanie już wygenerowanego raportu (np. z dzisiaj) na Google Drive
npm run radar:upload
npm run radar:upload -- 2026-12-17

# Ręczne wysłanie zapisanego raportu jako newsletter e-mail
npm run radar:email
npm run radar:email -- 2026-12-22
npm run radar:email -- 2026-12-22 --to bartek@kamisensei.com

# Jednorazowe uruchomienie bez wysyłki e-mail
npm run radar:run -- --no-email
```

---

## Newsletter e-mail (`ola@kamisensei.com`, `bartek@kamisensei.com`)

Po zakończeniu skanowania i uploadu na Google Drive narzędzie może automatycznie wysłać gotowy, estetyczny **newsletter HTML + plain text** (z miniaturkami grafik inline, skryptami wideo 20–30 s, postami LinkedIn/Instagram oraz przyciskiem bezpośrednio do dzisiejszego folderu Google Drive).

- Domyślni odbiorcy: `EMAIL_TO=ola@kamisensei.com,bartek@kamisensei.com`
- Konfiguracja SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) jest **automatycznie dziedziczona z głównego `.env`** w katalogu `kami-sensei` (zarówno lokalnie, jak i w kontenerze Docker na OVH), więc jeśli działa już formularz kontaktowy na `ssl0.ovh.net:465`, newsletter nie wymaga wpisywania hasła drugi raz.
- W razie potrzeby można wyłączyć wysyłkę (`EMAIL_ENABLED=false`) lub nadpisać odbiorców / SMTP w `tools/news-radar/.env`.

---

## Automatyczna synchronizacja z Google Drive

Każdy nowo wygenerowany raport może automatycznie trafiać jako podfolder `YYYY-MM-DD/` (z natywnym Google Doc `Raport YYYY-MM-DD`, jednoplikowym `report.html` z wbudowanymi grafikami, `report.md`, `report.json` oraz podfolderem `images/`) na Twój Dysk Google.

W `tools/news-radar/.env` ustaw:

```env
GDRIVE_UPLOAD_ENABLED=true
GDRIVE_FOLDER_ID=14j8vaEJPSw3eUW5O7JGbD-ipwUtuwgLP
# Opcjonalnie dla lokalnego crona poza Antigravity (Google Drive for Desktop):
GDRIVE_SYNC_DIR=/Users/.../Library/CloudStorage/GoogleDrive-.../My Drive/Kami Sensei/Raporty dniowe - neews feed
```

- Wewnątrz **Antigravity** (w tym w codziennej automatyzacji `/automation`) upload działa bezpośrednio przez wtyczkę `gdrive` na podstawie `GDRIVE_FOLDER_ID`.
- Na serwerze **OVH / Linux VPS** upload działa natywnie przez **Google Drive REST API v3 (OAuth2 Refresh Token)** — bez Antigravity i bez żadnych zewnętrznych aplikacji.
- W lokalnym cronie macOS poza Antigravity wystarczy ustawić `GDRIVE_SYNC_DIR` na zsynchronizowany folder Dysku Google.
- Wystarczy raz udostępnić folder nadrzędny (`Raporty dniowe - neews feed`) wybranym osobom na Google Drive — każdy nowy dzienny podfolder automatycznie odziedziczy dostęp.

---

## Wdrożenie produkcyjne na OVH (prywatny cron + Google Drive, bez dostępu z `kami-sensei.co`)

Usługa `news-radar` w `docker-compose.prod.yml` działa pod profilem `radar`, **nie ma żadnego serwera HTTP, żadnych wystawionych portów ani tras w Nginx** — nie jest w żaden sposób dostępna z `kami-sensei.co`.

### Krok 1 (jednorazowo na komputerze): wygeneruj `GDRIVE_REFRESH_TOKEN`

1. W [Google Cloud Console](https://console.cloud.google.com/apis/library/drive.googleapis.com) włącz **Google Drive API**.
2. W **Google Auth Platform → Audience** ustaw status aplikacji na **In production** *(nie wymaga weryfikacji Google dla własnego konta — gwarantuje, że `refresh_token` nie wygaśnie po 7 dniach)*.
3. W **Google Auth Platform → Clients → Create Client** utwórz klienta typu **Desktop app**.
4. Wpisz `GDRIVE_CLIENT_ID` oraz `GDRIVE_CLIENT_SECRET` do lokalnego `tools/news-radar/.env` i uruchom:
   ```bash
   npm run radar:gdrive-auth
   ```
5. Zaloguj się w przeglądarce kontem Google — terminal wypisze gotowy blok z `GDRIVE_REFRESH_TOKEN`.

### Krok 2 (na serwerze OVH): plik `.env`, build i cron

1. Na serwerze OVH utwórz `tools/news-radar/.env` na bazie `.env.example` i wklej `GEMINI_API_KEY` oraz 5 linii `GDRIVE_*` z kroku 1.
2. Zrób deploy:
   ```bash
   ./deploy-ovh.sh
   ```
   *(Automatycznie przebuduje obraz `news-radar`, jeśli na serwerze istnieje `tools/news-radar/.env`.)*
3. Przetestuj jedno pełne uruchomienie z OVH (wraz z wysyłką na Google Drive):
   ```bash
   bash tools/news-radar/scripts/run-ovh-cron.sh --ignore-history
   cat tools/news-radar/logs/radar-$(date +%Y-%m-%d).log
   ```
4. Dopisz codzienne uruchamianie do crona (np. codziennie o 07:00 czasu polskiego):
   ```bash
   bash tools/news-radar/scripts/install-ovh-cron.sh 7 0
   ```

---

## Automatyczne uruchamianie raz dziennie (Cron / macOS LaunchAgent / Daemon)

### Opcja 1: macOS LaunchAgent (zalecana na Macu — uruchamia się też po wybudzeniu)

```bash
bash tools/news-radar/scripts/install-schedule.sh 7 0 --install-launchd
```

*(Uruchamia raport codziennie o 07:00. Logi trafiają do `tools/news-radar/logs/`.)*

### Opcja 2: Klasyczny `crontab`

Wyświetl gotowy wpis do `crontab -e`:

```bash
bash tools/news-radar/scripts/install-schedule.sh 7 0
```

### Opcja 3: Wbudowany daemon `node-cron`

```bash
npm run radar:daemon
# lub z natychmiastowym pierwszym uruchomieniem:
npm run radar:daemon -- --run-now
```

---

## Dostosowywanie źródeł

Wszystkie zapytania Google News (PL / JP / Global), kanały RSS, zapytania PubMed oraz prompty wyszukiwania Gemini Search są w jednym czytelnym pliku:
- `tools/news-radar/config/sources.json`

Możesz dowolnie dodawać własne portale RSS, marki sprzętu lub japońskie słowa kluczowe bez dotykania kodu.
