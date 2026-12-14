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
cp .env.example .env
npm install
npm run dev          # http://localhost:3000/health
```

Frontend:
```bash
cd frontend
npm install
npm start            # http://localhost:4200
```
