# FinMan

FinMan — Simple finance management app scaffold (FastAPI + MongoDB backend, React + Vite frontend).

Quick start (requires Docker):

1. Copy `.env.example` values into `.env` and adjust if needed.
2. Start services:

   docker compose up -d --build

3. Backend: http://localhost:8000 (OpenAPI at /docs)
4. Frontend: http://localhost:5173

Local MongoDB
-------------
You can run MongoDB locally or with Docker. The backend reads `MONGO_URI` from the environment (see `backend/.env.example`). Example:

- Using a locally installed MongoDB (Windows):
  1. Install MongoDB Community Server and run the `mongod` service.
  2. Ensure a data directory exists (e.g., `C:\data\db`) and start: `mongod --dbpath C:\data\db`.
  3. Set `MONGO_URI=mongodb://localhost:27017/finman` (copy `backend/.env.example` to `.env`).

- Using Docker (if available):
  docker run -p 27017:27017 --name local-mongo -d mongo:6.0

After starting MongoDB run the backend:

  cd backend
  python -m venv .venv
  .\.venv\Scripts\activate
  pip install -r requirements.txt
  copy .env.example .env
  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

Verify DB connectivity using the health endpoint:

  curl http://localhost:8000/health

If `db` is unreachable the endpoint returns HTTP 503 with `{ "status": "error", "db": "unreachable" }`.

Dev accounts (local only)
-------------------------
The seed script (`backend/scripts/seed.py`) will create a couple of development users if they don't exist:

- Admin: `admin@example.com` / `password` (default)
- Dev user: `rathinasamy@gmail.com` / `Admin@102030` (added per request)

You can override these by setting environment variables before running the seed script:

- `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- `DEV_USER_EMAIL`, `DEV_USER_PASSWORD`

Run the seed script after starting your local MongoDB and backend:

  python -m backend.scripts.seed

Notes:
- Auth uses JWT (sample implementation). Replace secrets before production.
- This is a scaffold; add features and tests as needed.
