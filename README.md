# Kami Sensei

Monorepo aplikacji **Kami Sensei** (React + Vite + TypeScript + Tailwind/shadcn/ui + Node.js/Express + Prisma + PostgreSQL + Docker Compose).

## Struktura projektu

```text
kami-sensei/
├── apps/
│   ├── web/            # Frontend React (Vite, Tailwind, shadcn/ui, TanStack Query)
│   └── api/            # Backend API (Express, TypeScript, Zod, Prisma ORM)
├── docker-compose.yml      # Środowisko deweloperskie (Postgres + API + Web z HMR)
├── docker-compose.prod.yml # Nadpisanie pod produkcję (Nginx + skompilowane API)
└── .env.example            # Szablon zmiennych środowiskowych
```

## Uruchomienie przez Docker (zalecane)

1. Skopiuj plik `.env.example` do `.env` (jeśli jeszcze nie istnieje) i ewentualnie zmień hasło bazy.
2. Uruchom cały stack deweloperski:

```bash
npm run docker:up
```

- Frontend (Vite HMR): `http://localhost:5180`
- Backend API + Healthcheck: `http://localhost:4000/api/health`
- PostgreSQL: `localhost:5435`

Przy starcie kontener `api` automatycznie synchronizuje schemat bazy (`prisma db push`) i zasila ją początkowymi wpisami Journal oraz terminami szkoleń (`seed.ts`).

### Tryb produkcyjny (Nginx + zoptymalizowany build)

```bash
npm run docker:prod:up
```

Aplikacja jest wtedy serwowana przez Nginx pod `http://localhost:8080` (z proxy `/api/` do kontenera `api`).

## Praca lokalna (bez kontenerów aplikacji)

Jeśli wolisz uruchamiać Node/Vite bezpośrednio na komputerze, a w Dockerze trzymać tylko PostgreSQL:

```bash
docker compose up -d postgres
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev:api   # terminal 1
npm run dev:web   # terminal 2
```

Podgląd bazy danych w przeglądarce (Prisma Studio):

```bash
npm run db:studio
```

## Modele bazy danych (`apps/api/prisma/schema.prisma`)

- `Post` — wpisy w sekcji **Journal** (artykuły / newsy)
- `Course` & `TrainingSession` — kursy i nadchodzące terminy **Kami Sensei Academy**
- `ConsultationRequest` — zgłoszenia z formularza **Consultation**
- `User` — konta administratorów/redaktorów (gotowe pod przyszły panel `/admin`)
- `SiteSetting` — ustawienia i edytowalne parametry strony
