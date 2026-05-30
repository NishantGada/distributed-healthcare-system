# Health Insurance Plan API — NestJS + GraphQL

A distributed system for managing health insurance plans. The API is built with
**NestJS + GraphQL** and is backed by **Redis** (write-side store), **RabbitMQ**
(event bus), and **Elasticsearch** (search/query side), with **Google OAuth 2.0**
for authentication.

> **Branches:** `main` holds the original Python/Flask + REST implementation.
> **`v2` (this branch)** replaces the API with NestJS + GraphQL; the
> Elasticsearch indexer (`consumer.py`) is still Python.

## Architecture

When a plan is created/updated/deleted, the API responds immediately after
writing to Redis and publishing an event to RabbitMQ. A separate background
worker (`consumer.py`) consumes that event and indexes the data into
Elasticsearch, preserving the nested parent–child relationships.

```
GraphQL client (Authorization: Bearer <Google ID token>)
      │  query / mutation
      ▼
  NestJS API (nest-api/)
      │   ──store────▶ Redis            (write-side store / source of truth)
      │   ──publish──▶ RabbitMQ queue   { operation, data }
      ▼
  responds immediately
                        ┊ (asynchronously)
                        ▼
                   consumer.py ──index──▶ Elasticsearch (read/query side)
```

This is a CQRS-style split: Redis is the command/write store, Elasticsearch is
the query/read store, and RabbitMQ is the event bus that keeps them eventually
consistent while decoupling the two services.

## Repository layout

| Path | Role |
|------|------|
| `nest-api/` | The NestJS + GraphQL API (resolvers, Redis & RabbitMQ providers, OAuth guard). See `nest-api/README.md`. |
| `consumer.py` | Background worker — drains the RabbitMQ queue and indexes into Elasticsearch. |
| `elasticsearch_config.py` | Elasticsearch index setup (parent-child mapping) and delete logic. |
| `test_queries.py` | Example Elasticsearch parent-child queries (manual testing). |
| `kibana_queries.md` | Raw queries to paste into Kibana / Dev Tools. |
| `requirements.txt` | Python dependencies for the consumer. |
| `.env.example` | Template for environment variables. |

## Prerequisites

Running instances of:

- **Redis**
- **RabbitMQ**
- **Elasticsearch** (7.x; the consumer pins the Python client to v7)

## Running

**1. The API (NestJS + GraphQL).** Full instructions in
[`nest-api/README.md`](nest-api/README.md):

```bash
cd nest-api
npm install
cp .env.example .env       # AUTH_DISABLED=true by default for local testing
npm run start:dev          # http://localhost:3000/graphql
```

**2. The indexer (Python consumer).** In a separate terminal, with Elasticsearch
running:

```bash
python -m venv venv
source venv/bin/activate
pip install pika "elasticsearch>=7.17,<8" python-dotenv
python consumer.py
```

The consumer reads the same RabbitMQ queue the API publishes to, so writes flow
through to Elasticsearch automatically.

## API operations

The GraphQL API (all requiring a valid Google ID token unless `AUTH_DISABLED`):

| Operation | Type | Description |
|-----------|------|-------------|
| `plan(objectId)` | query | Fetch a plan |
| `createPlan(input)` | mutation | Create a plan (validated input) |
| `patchPlan(objectId, patch, ifMatch)` | mutation | Partial update with optimistic concurrency |
| `deletePlan(objectId, ifMatch)` | mutation | Delete a plan and its nested objects |

Each `Plan` exposes a computed `etag` field; pass it back as `ifMatch` on
`patchPlan` / `deletePlan` for optimistic concurrency (the GraphQL equivalent of
an HTTP 412).
