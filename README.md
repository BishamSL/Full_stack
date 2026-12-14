# Full_stack

Learn full stack with professionals — a Scalable E-commerce Platform built over 8 weeks
(Angular, Node.js/Express, microservices, Redis, AWS, Docker, CI/CD).

- Roadmap & progress: [docs/roadmap.md](docs/roadmap.md)
- Requirements: [docs/requirements.md](docs/requirements.md)

## Structure
```
frontend/   Angular app
backend/    Express API (split into microservices in Week 2)
docs/       Roadmap, requirements, later: architecture & API docs
```

## Run locally

Backend:
```bash
cd backend
cp .env.example .env # then set DB_PASSWORD (your local PostgreSQL password) in .env
npm install
npm run db:create    # creates the "ecommerce" database if missing
npm run migrate      # creates/updates the tables
npm run dev          # http://localhost:3000/health
```

Frontend (start the backend first; open http://localhost:4200, not 127.0.0.1, so cookies and CORS match):
```bash
cd frontend
npm install
npm start            # http://localhost:4200
npm test             # unit tests (needs Chrome)
```
Log in as the seeded admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`) or register a customer.
