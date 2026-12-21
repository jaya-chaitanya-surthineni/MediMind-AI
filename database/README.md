# Database

- `schema.sql` – MySQL 8 DDL for all tables (mounted automatically by `docker-compose.yml`).
- **Seed data** is created by the backend on first start (`SEED_DEMO=true`) because passwords must be hashed with BCrypt and the
  demo reports are parsed with the same extraction code the app uses for real uploads. It creates:
  - `demo@medimind.app` / `Demo@12345` (patient, three **fictional** lab reports from 2025)
  - `admin@medimind.app` / `Admin@12345` (admin, aggregate statistics only)
- Set `SEED_DEMO=false` for any real deployment.
