# VM deployment (agentic.data-wizard.net)

The app runs on pn-vm with all data on the VM; no external database service is used.

- `eiu-db`: PostgreSQL 17 with pgvector (`pgvector/pgvector:pg17`), volume `eiu_pgdata`.
- `eiu-web`: this repository's `Dockerfile`, on `127.0.0.1:3020`. Cloudflare Tunnel
  (`/etc/cloudflared/config.yml`) routes agentic.data-wizard.net to that port.
- Volumes on `eiu-web`: `eiu_storage` → `/data/storage` (`STORAGE_DIR`) and
  `eiu_imports` → `/app/course-content/imported` (lessons imported from Drive).
- Both containers share the Docker network `eiu-net`.

The container applies `db/bootstrap.sql` and pending `db/migrations/*.sql` on start
(`scripts/migrate-db.mjs`), recording them in `schema_migrations`.

Environment file for `eiu-web`: `DATABASE_URL=postgres://eiu:<password>@eiu-db:5432/eiu`,
`PASSCODE_SESSION_SECRET`, `ADMIN_ACCESS_PASSWORD`, and optionally `GEMINI_API_KEY` and the
Google Drive variables from `.env.example`.

Redeploy:

```sh
docker build -t eiu-agentic-ai:local-db .
docker rm -f eiu-web
docker run -d --name eiu-web --restart unless-stopped --network eiu-net \
  -p 127.0.0.1:3020:3000 --env-file app.env \
  -v eiu_storage:/data/storage -v eiu_imports:/app/course-content/imported \
  eiu-agentic-ai:local-db
```

Backup: `docker exec eiu-db pg_dump -U eiu eiu > eiu-$(date +%F).sql`.
