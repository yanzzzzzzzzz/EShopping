# Order Event Monitoring Platform — Phase 1 MVP Spec

## 1. Overview

### 1.1 Product Name
**Order Event Monitoring Platform**

### 1.2 Goal
建立一個最小可跑的事件驅動系統，模擬「建立訂單 → 付款處理 → 發送通知」流程。

### 1.3 MVP Outcome
- 建立訂單
- 模擬付款成功 / 失敗
- Kafka event 流
- Slack 通知
- 查詢訂單狀態

---

## 2. Scope

### In Scope
- order-service
- payment-service
- notification-service
- PostgreSQL
- Kafka
- Docker Compose

### Out of Scope
- 金流串接
- Auth
- Kubernetes
- CDC / Debezium
- Data pipeline

---

## 3. Architecture

```
Client
  |
  v
order-service -----> Postgres
  |
  v
Kafka ---------> notification-service -----> Slack
  ^
  |
payment-service -----> Postgres
```

---

## 4. Domain Model

### Order Status
- PENDING_PAYMENT
- PAID
- PAYMENT_FAILED

### Payment Status
- COMPLETED
- FAILED

---

## 5. Data Model

### orders
- id (uuid)
- customer_name
- total_amount
- status
- created_at
- updated_at

### order_items
- id
- order_id
- product_id
- product_name
- quantity
- unit_price
- subtotal

### payments
- id
- order_id
- status
- processed_at
- created_at

---

## 6. API

### Create Order
POST /api/orders

### Get Order
GET /api/orders/:orderId

### Process Payment
POST /api/payments

---

## 7. Event Contract

### Topic
platform-events

### order.created
```json
{
  "eventType": "order.created",
  "payload": {
    "orderId": "uuid"
  }
}
```

### payment.completed / payment.failed
```json
{
  "eventType": "payment.completed",
  "payload": {
    "orderId": "uuid"
  }
}
```

---

## 8. Services

### order-service
- 建立訂單
- 發送 event

### payment-service
- 處理付款
- 更新訂單
- 發送 event

### notification-service
- 消費 Kafka
- 發送 Slack

---

## 9. Env

```
DATABASE_URL=
KAFKA_BROKERS=
KAFKA_TOPIC=platform-events
SLACK_WEBHOOK_URL=
```

---

## 10. Run

```
docker-compose up
```

---

## 11. Demo Flow

1. 建立訂單
2. 查詢訂單
3. 模擬付款
4. 查看 Slack 通知

---

## 12. AI Coding Prompt

```
Build a Node.js + TypeScript system with 3 services (order, payment, notification), Kafka messaging, PostgreSQL storage, and Slack webhook integration.
```


---

# Phase 2 — Reliability & Resilience Spec

## 1. Overview

### Goal
Enhance the Phase 1 event-driven system to be **resilient, fault-tolerant, and production-like**.

Focus on:
- Retry mechanisms
- Dead Letter Queue (DLQ)
- Idempotency
- Observability improvements

---

## 2. Objectives

By the end of Phase 2, the system should:

- Handle transient failures automatically via retry
- Prevent duplicate processing
- Route failed events to DLQ
- Provide visibility into event processing

---

## 3. Scope

### In Scope
- Retry mechanism (consumer side)
- Dead Letter Queue (DLQ)
- Idempotency handling
- Structured logging
- Correlation ID tracking

### Out of Scope
- Inventory service (Phase 3)
- CDC / Debezium
- Kubernetes deployment
- Metrics platform (Datadog full integration)

---

## 4. Architecture Changes

```text
Kafka (platform-events)
        |
        v
notification-service
        |
   retry logic
        |
        +--> success
        |
        +--> failure --> DLQ (platform-events-dlq)
```

---

## 5. Retry Mechanism

### Requirements
- Retry on transient failures (e.g. Slack API failure)
- Max retry count: 3
- Exponential backoff (e.g. 1s, 2s, 4s)

### Behavior
- On failure:
  - Increment retry count
  - Retry until max reached
- If still failing:
  - Send to DLQ

---

## 6. Dead Letter Queue (DLQ)

### Topic
`platform-events-dlq`

### DLQ Event Format
```json
{
  "eventId": "uuid",
  "eventType": "payment.completed",
  "failedAt": "timestamp",
  "retryCount": 3,
  "error": "Slack API failed",
  "originalEvent": { ... }
}
```

### Requirements
- Must log all DLQ events
- Must not lose original payload

---

## 7. Idempotency

### Goal
Prevent duplicate processing when:
- Kafka re-delivers messages
- Consumer restarts

### Strategy

#### notification-service
- Store processed `eventId`
- Skip if already processed

#### payment-service (optional enhancement)
- Prevent duplicate payment insert
- Unique constraint on (orderId, status)

---

## 8. Logging & Observability

### Structured Logging
Each log should include:
- timestamp
- service name
- eventId
- correlationId
- eventType
- status (start / success / fail)

### Correlation ID
- Generated at API entry
- Passed through Kafka message headers
- Logged in all services

---

## 9. Kafka Enhancements

### Message Headers
Include:
- correlationId
- retryCount

### Consumer Behavior
- Manual commit only after success
- Do not commit on failure

---

## 10. Acceptance Criteria

### Retry
- Failed Slack call retries automatically
- Retry stops after max attempts

### DLQ
- Failed events appear in DLQ topic
- DLQ payload includes error and retry count

### Idempotency
- Duplicate events do NOT trigger duplicate Slack messages

### Logging
- Logs contain correlationId and eventId
- Can trace full flow from API → Kafka → consumer

---

## 11. Demo Flow

### Scenario 1: Retry Success
1. Force Slack failure (mock error)
2. Observe retry attempts
3. Eventually success

### Scenario 2: DLQ
1. Force permanent failure
2. Observe retries
3. Event sent to DLQ

### Scenario 3: Duplicate Event
1. Re-publish same eventId
2. Verify no duplicate processing

---

## 12. Future Extensions

- DLQ replay tool
- Metrics dashboard (retry rate, DLQ size)
- Inventory service (Phase 3)
- Outbox pattern
- Circuit breaker

---

## 13. AI Coding Prompt (Phase 2)

```text
Enhance the existing system by adding retry, DLQ, idempotency, and structured logging.

Requirements:
- Add retry (max 3 attempts, exponential backoff)
- Add DLQ topic and producer
- Add idempotency check using eventId
- Add correlationId propagation
- Add structured logging

Do not change existing APIs.
Keep backward compatibility with Phase 1.
```

