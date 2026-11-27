# Smart Village Informatics & Development Dashboard

A mobile-first, multilingual civic technology platform connecting Citizens, Village Officers, and Super Admin for village statistics, development project tracking, and transparent grievance management.

## Documentation
- [Project Context](docs/PROJECT_CONTEXT.md)
- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [API Design](docs/API_DESIGN.md)
- [UI Design Guidelines](docs/UI_DESIGN_GUIDELINES.md)
- [Task Tracker](docs/TASK_TRACKER.md)
- [Data Provenance](data/DATA_PROVENANCE.md)

## Local Setup

### 1. Environment Variables
Copy the example templates and populate local values (never commit `.env` files):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 2. Run Backend (`server/`)
```bash
cd server
npm install
npm run dev
```

### 3. Run Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
