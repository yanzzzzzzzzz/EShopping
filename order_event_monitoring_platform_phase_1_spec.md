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

