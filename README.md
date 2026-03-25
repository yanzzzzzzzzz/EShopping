# Order Event Monitoring Platform — Phase 1 MVP

An event-driven microservices system that simulates **Order → Payment → Notification** flow using Kafka, PostgreSQL, and Slack webhooks.

## Architecture

```
Client (curl)
     │
     ▼
order-service (3001) ──────► PostgreSQL
     │
     ▼
   Kafka (platform-events)
     │                  ▲
     ▼                  │
notification-service ◄──┤
     │                  │
     ▼            payment-service (3002) ──► PostgreSQL
   Slack
```

## Tech Stack

- **Language:** TypeScript
- **Runtime:** Node.js 20
- **Framework:** Express
- **Database:** PostgreSQL 15 + Prisma ORM
- **Messaging:** Apache Kafka (kafkajs)
- **Notification:** Slack Incoming Webhook
- **Container:** Docker + docker-compose

## Project Structure

```
├── apps/
│   ├── order-service/        # Create & query orders, publish order.created
│   ├── payment-service/      # Process payments, publish payment.completed/failed
│   └── notification-service/ # Consume Kafka events, send Slack messages
├── packages/
│   ├── shared-types/         # Shared TypeScript types & enums
│   └── shared-events/        # Event contracts & factory functions
├── prisma/
│   └── schema.prisma         # Database schema
├── infra/
│   └── docker-compose.yml    # Full stack docker-compose
└── package.json              # npm workspaces root
```

## Services

| Service | Port | Description |
|---------|------|-------------|
| order-service | 3001 | Create/query orders, publish events |
| payment-service | 3002 | Process payments, update order status |
| notification-service | 3003 | Consume events, send Slack notifications |

## Prerequisites

- Docker & Docker Compose
- (Optional) Slack Incoming Webhook URL

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Set in docker-compose |
| `KAFKA_BROKERS` | Kafka broker addresses | `kafka:29092` |
| `KAFKA_TOPIC` | Kafka topic name | `platform-events` |
| `SLACK_WEBHOOK_URL` | Slack webhook URL | (optional) |

## Quick Start

### 1. Clone & Setup

```bash
cd EShopping
```

### 2. (Optional) Configure Slack

Create a `.env` file in the `infra/` directory:

```bash
# infra/.env
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

### 3. Run with Docker Compose

```bash
cd infra
docker-compose up --build
```

This starts:

- PostgreSQL (port 5432)
- Zookeeper + Kafka (port 9092)
- order-service (port 3001)
- payment-service (port 3002)
- notification-service (port 3003)

### 4. Wait for services to be ready

Check health endpoints:

```bash
curl http://localhost:3001/health
curl http://localhost:3002/health
curl http://localhost:3003/health
```

## Demo Flow

### Step 1: Create an Order

```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "John Doe",
    "items": [
      {
        "productId": "prod-001",
        "productName": "Wireless Mouse",
        "quantity": 2,
        "unitPrice": 29.99
      },
      {
        "productId": "prod-002",
        "productName": "USB-C Hub",
        "quantity": 1,
        "unitPrice": 49.99
      }
    ]
  }'
```

**Response:** Returns the created order with `id` and `status: PENDING_PAYMENT`.

**Events:** `order.created` is published to Kafka → notification-service sends Slack message.

### Step 2: Query the Order

```bash
curl http://localhost:3001/api/orders/{orderId}
```

### Step 3: Process Payment (Success)

```bash
curl -X POST http://localhost:3002/api/payments \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "{orderId}",
    "result": "SUCCESS"
  }'
```

**Events:** `payment.completed` is published → Slack notification sent.

### Step 4: Verify Order Status Changed

```bash
curl http://localhost:3001/api/orders/{orderId}
```

Should show `status: PAID`.

### Step 5: (Optional) Simulate Payment Failure

Create another order, then:

```bash
curl -X POST http://localhost:3002/api/payments \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "{newOrderId}",
    "result": "FAILED"
  }'
```

**Events:** `payment.failed` is published → Slack notification sent.

## Kafka Events

All events are published to the `platform-events` topic with this envelope:

```json
{
  "eventId": "uuid",
  "eventType": "order.created | payment.completed | payment.failed",
  "occurredAt": "2024-01-01T00:00:00.000Z",
  "payload": { ... }
}
```

## Stopping

```bash
cd infra
docker-compose down
```

To also remove data volumes:

```bash
docker-compose down -v
```

## Local Development (without Docker)

1. Start PostgreSQL and Kafka locally
2. Run `npm install` at root
3. Run `npx prisma migrate dev --schema=prisma/schema.prisma`
4. Run `npx prisma generate --schema=prisma/schema.prisma`
5. Run each service: `npm run dev --workspace=apps/order-service`

## Phase 1 Limitations

- No authentication
- No retry/DLQ for failed events
- No Kubernetes deployment
- Simulated payment (no real payment gateway)
