# Health Insurance Plan REST API

A REST API for managing health insurance plans, backed by Redis, RabbitMQ, and
Elasticsearch, with Google OAuth 2.0 for authentication.

## Architecture

When a plan is created/updated/deleted, the API responds immediately after
writing to Redis and dropping a message on a RabbitMQ queue. A separate
background worker (`consumer.py`) reads that queue and indexes the data into
Elasticsearch, preserving the nested parent–child relationships.

```
Client (Bearer token)
      │  POST/PATCH/DELETE /plans
      ▼
  app.py ──validate──▶ use_case_schema.py
      │   ──store────▶ Redis            (source of truth for GET)
      │   ──publish──▶ RabbitMQ queue
      ▼
  responds immediately
                        ┊ (asynchronously)
                        ▼
                   consumer.py ──index──▶ Elasticsearch (searchable)
```

### Files

| File | Role |
|------|------|
| `app.py` | Flask web server — the REST endpoints |
| `oauth.py` | Google OAuth 2.0 bearer-token verification |
| `use_case_schema.py` | JSON Schema describing a valid plan |
| `redis_config.py` | Redis client (fast key/value store) |
| `rabbitmq_config.py` | Publishes change messages to the queue |
| `consumer.py` | Background worker — drains the queue into Elasticsearch |
| `elasticsearch_config.py` | Index setup (parent-child mapping) and delete logic |
| `helper_functions.py` | ETag generation for caching / concurrency |
| `test_queries.py` | Example Elasticsearch queries (manual testing) |
| `kibana_queries.md` | Raw queries to paste into Kibana |

## Prerequisites

Running instances of:

- **Redis**
- **RabbitMQ**
- **Elasticsearch** (with a compatible client; see `requirements.txt`)

## Setup

```bash
# 1. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment variables
cp .env.example .env
# then edit .env with your own values
```

## Running

Start the two processes in separate terminals (both need the `.env` and the
backing services running):

```bash
# Terminal 1 — the API (http://localhost:8080)
python app.py

# Terminal 2 — the background indexer
python consumer.py
```

## API

All endpoints require a valid Google ID token:
`Authorization: Bearer <token>`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Health/welcome message |
| `POST` | `/plans` | Create a plan (validated against the schema) |
| `GET` | `/plans/<id>` | Fetch a plan (supports `If-None-Match` → `304`) |
| `PATCH` | `/plans/<id>` | Partial update (supports `If-Match` → `412` on conflict) |
| `DELETE` | `/plans/<id>` | Delete a plan and all its nested objects |
