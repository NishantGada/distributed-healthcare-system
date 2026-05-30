# Demo 3 — NestJS + GraphQL API (v2)

A NestJS + code-first GraphQL rewrite of the plan API. It writes to the **same**
Redis instance and publishes to the **same** RabbitMQ queue as the original
Python service, so the existing `consumer.py` keeps indexing into Elasticsearch
unchanged.

```
GraphQL client
      │  query / mutation  (Authorization: Bearer <Google ID token>)
      ▼
  NestJS (PlansResolver → PlansService)
      │   ──store──▶  Redis            (write-side store, source of truth)
      │   ──publish─▶ RabbitMQ queue   { operation, data }
      ▼
  responds immediately
                        ┊ (asynchronously)
                        ▼
                   consumer.py ──index──▶ Elasticsearch (read/query side)
```

## Layout

| Path | Role |
|------|------|
| `src/plans/models/` | GraphQL object types (`Plan`, `CostShare`, `LinkedPlanService`, `LinkedService`) |
| `src/plans/dto/` | Validated input types for `createPlan`; `patch` uses a JSON scalar |
| `src/plans/plans.resolver.ts` | `plan` query; `createPlan` / `patchPlan` / `deletePlan` mutations; `etag` resolved field |
| `src/plans/plans.service.ts` | Redis key layout + RabbitMQ publish (ported from `app.py`) |
| `src/redis/` | ioredis provider |
| `src/rabbitmq/` | amqplib publisher (message shape matches the Python producer) |
| `src/auth/gql-auth.guard.ts` | Google OAuth 2.0 / OIDC ID-token verification |

## Run

```bash
cd nest-api
npm install
cp .env.example .env          # AUTH_DISABLED=true by default for local testing
npm run start:dev             # http://localhost:3000/graphql
```

Make sure Redis and RabbitMQ are up (same ones the Python consumer uses), and
run `python consumer.py` in the original project so writes flow through to
Elasticsearch.

## Optimistic concurrency

There is no HTTP ETag in GraphQL, so every `Plan` exposes a computed `etag`
field. Read it, then pass it back as the optional `ifMatch` argument on
`patchPlan` / `deletePlan`; a stale value returns a "precondition failed" error
— the GraphQL equivalent of the original HTTP `412`.

## Example operations

Create:

```graphql
mutation {
  createPlan(input: {
    objectId: "12xvxc345ssdsds-508"
    objectType: "plan"
    _org: "example.com"
    planType: "inNetwork"
    creationDate: "12-12-2017"
    planCostShares: { deductible: 2000, _org: "example.com", copay: 23, objectId: "1234vxc2324sdf-501", objectType: "membercostshare" }
    linkedPlanServices: [{
      objectId: "27283xvx9asdff-504"
      objectType: "planservice"
      _org: "example.com"
      linkedService: { _org: "example.com", objectId: "1234520xvc30asdf-502", objectType: "service", name: "Yearly physical" }
      planserviceCostShares: { deductible: 10, _org: "example.com", copay: 175, objectId: "1234512xvc1314asdfs-503", objectType: "membercostshare" }
    }]
  }) {
    objectId
    etag
  }
}
```

Read:

```graphql
query {
  plan(objectId: "12xvxc345ssdsds-508") {
    objectId
    planType
    etag
    linkedPlanServices { objectId linkedService { name } }
  }
}
```

Patch (top-level shallow merge) with concurrency check:

```graphql
mutation {
  patchPlan(
    objectId: "12xvxc345ssdsds-508"
    patch: { planType: "outNetwork" }
    ifMatch: "<etag-from-a-read>"
  ) { objectId planType etag }
}
```

Delete:

```graphql
mutation {
  deletePlan(objectId: "12xvxc345ssdsds-508")
}
```
