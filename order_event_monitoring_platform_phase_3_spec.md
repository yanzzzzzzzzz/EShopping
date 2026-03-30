# Order Event Monitoring Platform — Phase 3 Spec

## 1. Overview

### 1.1 Goal
將目前的事件驅動系統從「訂單 + 付款 + 通知」擴充成更接近真實產品流程的 **Order Lifecycle + Inventory Reservation** 系統。

Phase 3 的重點不是再加更多基礎設施，而是補齊實際業務流程，讓系統可以處理：

- 建立訂單後的庫存保留
- 付款成功後的庫存確認
- 付款失敗後的庫存釋放
- 庫存不足時的訂單拒絕
- 更完整的訂單狀態流轉

### 1.2 Outcome
完成後，系統應具備：

- inventory-service
- inventory reservation / confirm / release flow
- 更完整的 order lifecycle
- inventory 相關 Kafka events
- compensation-style 流程
- 可查詢訂單的完整處理狀態

---

## 2. Scope

### In Scope
- 新增 `inventory-service`
- 庫存保留流程
- 庫存確認流程
- 庫存釋放流程
- 訂單狀態擴充
- inventory event contract
- inventory 資料表
- 訂單與庫存的事件協作流程

### Out of Scope
- 真實商品後台管理
- 前端 UI
- 多倉庫支援
- CDC / Debezium
- Analytics pipeline
- Kubernetes deployment
- 強一致性 distributed transaction

---

## 3. Business Goal

目前 Phase 2 已經有可靠的事件處理能力，但仍缺少真實業務流程中的關鍵一段：**庫存管理**。

Phase 3 要讓系統能夠回答以下問題：

- 建立訂單後，商品有沒有先被保留？
- 如果商品不足，訂單要怎麼處理？
- 如果付款失敗，已保留的庫存怎麼釋放？
- 如果付款成功，保留中的庫存怎麼正式扣除？

---

## 4. High-Level Architecture

```text
Client
  |
  v
order-service --------------------> Postgres
  |
  | publish: order.created
  v
Kafka
  |
  +--------------------------> inventory-service
  |                               |
  |                               +--> reserve inventory
  |                               +--> publish inventory.reserved
  |                               +--> publish inventory.reserve_failed
  |
  +--------------------------> notification-service
  |
  +--------------------------> payment-service
                                  |
                                  +--> process payment
                                  +--> publish payment.completed / payment.failed

inventory-service reacts to payment events:
- payment.completed -> confirm inventory
- payment.failed    -> release inventory
```

---

## 5. Order Lifecycle

### 5.1 Order Status
新增 / 調整以下狀態：

- `CREATED`
- `RESERVATION_PENDING`
- `RESERVED`
- `OUT_OF_STOCK`
- `PENDING_PAYMENT`
- `PAID`
- `PAYMENT_FAILED`
- `CANCELLED`

### 5.2 Recommended Flow
建議的狀態流：

1. 建立訂單
   - `CREATED`
2. 發送 `order.created`
3. inventory-service 嘗試保留庫存
   - 保留成功 -> `RESERVED`
   - 保留失敗 -> `OUT_OF_STOCK`
4. reservation success 後，訂單可進入 `PENDING_PAYMENT`
5. 付款成功 -> `PAID`
6. 付款失敗 -> `PAYMENT_FAILED`
7. 付款失敗時，inventory-service 釋放 reservation

### 5.3 Simplified Rule
Phase 3 可以簡化成：

- `order.created` 後立即進入 `RESERVATION_PENDING`
- inventory 保留成功後更新為 `PENDING_PAYMENT`
- inventory 保留失敗後更新為 `OUT_OF_STOCK`

這樣能讓付款 API 只針對已經可付款的訂單處理。

---

## 6. Functional Requirements

### 6.1 Create Order
#### API
`POST /api/orders`

### Behavior
- 建立訂單與 order_items
- 初始狀態設為 `RESERVATION_PENDING`
- 發送 `order.created` event

### Result
- 訂單建立後，不代表可付款
- 需等待 inventory-service 回報 reservation result

---

### 6.2 Reserve Inventory
#### Trigger
由 `inventory-service` 消費 `order.created`

### Behavior
- 檢查每個商品是否有足夠庫存
- 若全部足夠：
  - 建立 reservation records
  - 扣減 available quantity
  - 發送 `inventory.reserved`
- 若任一不足：
  - 不進行部分成功
  - 發送 `inventory.reserve_failed`

### Rule
- Phase 3 使用 **all-or-nothing** reservation
- 不做 partial reservation

---

### 6.3 Update Order Status After Reservation
#### Trigger
由 `order-service` 消費 inventory events

### Behavior
- 收到 `inventory.reserved`
  - 將訂單更新為 `PENDING_PAYMENT`
- 收到 `inventory.reserve_failed`
  - 將訂單更新為 `OUT_OF_STOCK`

---

### 6.4 Process Payment
#### API
`POST /api/payments`

### Behavior
- 只允許狀態為 `PENDING_PAYMENT` 的訂單付款
- success:
  - 建立 payment record
  - 更新訂單為 `PAID`
  - 發送 `payment.completed`
- failed:
  - 建立 payment record
  - 更新訂單為 `PAYMENT_FAILED`
  - 發送 `payment.failed`

### Validation
- 如果訂單為 `OUT_OF_STOCK` 或 `RESERVATION_PENDING`
  - 回傳 `409 Conflict` 或 `400 Bad Request`

---

### 6.5 Confirm Inventory
#### Trigger
由 `inventory-service` 消費 `payment.completed`

### Behavior
- 將 reservation 標記為 `CONFIRMED`
- 發送 `inventory.confirmed`

### Note
- confirmed 後不需要再釋放

---

### 6.6 Release Inventory
#### Trigger
由 `inventory-service` 消費 `payment.failed`

### Behavior
- 找到 reservation
- 將 reservation 標記為 `RELEASED`
- 補回 available quantity
- 發送 `inventory.released`

---

## 7. Service Responsibilities

### 7.1 order-service
負責：
- 建立訂單
- 查詢訂單
- 根據 inventory 事件更新訂單狀態
- 發送 `order.created`

不負責：
- 實際庫存扣減
- reservation 邏輯

---

### 7.2 payment-service
負責：
- 處理付款 API
- 建立 payment records
- 更新訂單付款狀態
- 發送 payment events

不負責：
- inventory release / confirm

---

### 7.3 inventory-service
負責：
- 管理商品庫存
- 建立 inventory reservations
- reservation confirm / release
- 發送 inventory events

---

### 7.4 notification-service
負責：
- 延續 Phase 1 / 2 的通知能力
- 可新增 inventory 相關通知

建議新增通知事件：
- `inventory.reserve_failed`
- `inventory.released`

---

## 8. Data Model

### 8.1 inventories
| column | type | note |
|---|---|---|
| id | uuid | PK |
| product_id | varchar | unique |
| product_name | varchar | not null |
| total_quantity | int | not null |
| available_quantity | int | not null |
| created_at | timestamp | not null |
| updated_at | timestamp | not null |

### 8.2 inventory_reservations
| column | type | note |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | not null |
| product_id | varchar | not null |
| quantity | int | not null |
| status | varchar | RESERVED / CONFIRMED / RELEASED |
| created_at | timestamp | not null |
| updated_at | timestamp | not null |

### 8.3 Optional Constraint
建議建立：
- index on `order_id`
- index on `product_id`
- unique or composite constraint 視設計而定

---

## 9. Event Contract

### 9.1 New Events
新增以下事件：

- `inventory.reserved`
- `inventory.reserve_failed`
- `inventory.confirmed`
- `inventory.released`

---

### 9.2 inventory.reserved
```json
{
  "eventId": "uuid",
  "eventType": "inventory.reserved",
  "occurredAt": "2026-03-30T10:00:00Z",
  "payload": {
    "orderId": "uuid",
    "items": [
      {
        "productId": "P001",
        "quantity": 2
      }
    ],
    "reservationStatus": "RESERVED"
  }
}
```

### 9.3 inventory.reserve_failed
```json
{
  "eventId": "uuid",
  "eventType": "inventory.reserve_failed",
  "occurredAt": "2026-03-30T10:00:00Z",
  "payload": {
    "orderId": "uuid",
    "reason": "INSUFFICIENT_STOCK",
    "failedItems": [
      {
        "productId": "P001",
        "requestedQuantity": 5,
        "availableQuantity": 2
      }
    ]
  }
}
```

### 9.4 inventory.confirmed
```json
{
  "eventId": "uuid",
  "eventType": "inventory.confirmed",
  "occurredAt": "2026-03-30T10:10:00Z",
  "payload": {
    "orderId": "uuid",
    "reservationStatus": "CONFIRMED"
  }
}
```

### 9.5 inventory.released
```json
{
  "eventId": "uuid",
  "eventType": "inventory.released",
  "occurredAt": "2026-03-30T10:10:00Z",
  "payload": {
    "orderId": "uuid",
    "reservationStatus": "RELEASED"
  }
}
```

---

## 10. API Changes

### 10.1 Create Order Response
`POST /api/orders`

Response example:
```json
{
  "orderId": "uuid",
  "status": "RESERVATION_PENDING",
  "totalAmount": 1200,
  "createdAt": "2026-03-30T10:00:00Z"
}
```

---

### 10.2 Get Order Response
`GET /api/orders/:orderId`

Response example:
```json
{
  "orderId": "uuid",
  "customerName": "Jack",
  "items": [
    {
      "productId": "P001",
      "productName": "Keyboard",
      "quantity": 1,
      "unitPrice": 1000,
      "subtotal": 1000
    }
  ],
  "totalAmount": 1000,
  "orderStatus": "PENDING_PAYMENT",
  "paymentStatus": null,
  "createdAt": "2026-03-30T10:00:00Z",
  "updatedAt": "2026-03-30T10:00:03Z"
}
```

---

### 10.3 Optional Inventory Query API
Phase 3 可選擇新增：

- `GET /api/inventory/:productId`
- `POST /api/inventory/seed`

用途：
- demo 時查詢庫存
- 初始化測試資料

這不是必要，但很建議加。

---

## 11. Business Rules

### 11.1 Reservation Rule
- 一筆訂單中的所有商品都要成功保留，才算 reservation success
- 任一商品不足 -> 整筆訂單 reservation fail

### 11.2 Payment Rule
- 只有 `PENDING_PAYMENT` 的訂單可付款

### 11.3 Release Rule
- 只有 `RESERVED` reservation 才能 release
- `CONFIRMED` reservation 不可重複 release

### 11.4 Idempotency Rule
延續 Phase 2：
- inventory-service 對 eventId 做 idempotency
- payment.completed / payment.failed 重複投遞不應造成重複 confirm/release

---

## 12. Failure Handling

### 12.1 Insufficient Stock
- 發送 `inventory.reserve_failed`
- order status -> `OUT_OF_STOCK`

### 12.2 Duplicate Event
- 若同一 eventId 再次收到
- 直接 skip
- log duplicate detected

### 12.3 Reservation Already Released / Confirmed
- 不應再次更新庫存
- log and ignore

### 12.4 Downstream Failure
- 延續 Phase 2 retry / DLQ 機制
- inventory events 與 payment events 都納入相同可靠性策略

---

## 13. Observability

### Required Logs
每個 inventory 處理流程都應記錄：

- eventId
- correlationId
- orderId
- productId
- requested quantity
- available quantity
- reservation status
- processing result

### Traceability
需要可以從：
- create order API
- order.created
- inventory.reserved / reserve_failed
- payment.completed / payment.failed
- inventory.confirmed / released

一路追蹤完整流程。

---

## 14. Acceptance Criteria

### 14.1 Reservation Success
- 建立訂單後
- inventory-service 成功保留庫存
- order-service 收到 `inventory.reserved`
- 訂單狀態變成 `PENDING_PAYMENT`

### 14.2 Reservation Failure
- 商品庫存不足時
- 發送 `inventory.reserve_failed`
- 訂單狀態變成 `OUT_OF_STOCK`
- 不允許付款

### 14.3 Payment Success
- `PENDING_PAYMENT` 訂單可付款
- 付款成功後訂單變 `PAID`
- inventory reservation 變 `CONFIRMED`

### 14.4 Payment Failure
- 付款失敗後訂單變 `PAYMENT_FAILED`
- inventory reservation 變 `RELEASED`
- available quantity 補回

### 14.5 Idempotency
- 重複投遞 payment.completed 不會重複 confirm
- 重複投遞 payment.failed 不會重複 release

---

## 15. Demo Flow

### Demo 1: Happy Path
1. Seed inventory（例如 P001 = 10）
2. 建立訂單購買 P001 x 2
3. order.created 發送
4. inventory-service reserve success
5. 訂單狀態更新為 `PENDING_PAYMENT`
6. 呼叫付款成功 API
7. payment.completed 發送
8. inventory reservation confirm
9. 查詢訂單 -> `PAID`
10. 查詢庫存 -> available 減少

### Demo 2: Out of Stock
1. Seed inventory（例如 P002 = 1）
2. 建立訂單購買 P002 x 3
3. inventory reserve fail
4. 訂單狀態 -> `OUT_OF_STOCK`
5. 嘗試付款應失敗

### Demo 3: Payment Failed Compensation
1. Seed inventory（P003 = 5）
2. 建立訂單購買 P003 x 2
3. reservation success
4. 付款失敗
5. inventory release
6. 查詢庫存 -> available 恢復

---

## 16. Suggested Implementation Order

### Step 1
新增 inventory tables：
- inventories
- inventory_reservations

### Step 2
建立 inventory-service：
- consume `order.created`
- produce `inventory.reserved` / `inventory.reserve_failed`

### Step 3
讓 order-service consume inventory events 並更新 order status

### Step 4
讓 inventory-service consume payment events：
- `payment.completed`
- `payment.failed`

### Step 5
新增 inventory seed / query API（optional but recommended）

### Step 6
補上 README / curl demo / test cases

---

## 17. AI Coding Prompt (Phase 3)

```text
Enhance the existing order event monitoring platform by adding inventory reservation and order lifecycle management.

Requirements:
- Add a new inventory-service
- On order.created, reserve inventory for all order items
- If all items have enough stock, publish inventory.reserved
- If any item lacks stock, publish inventory.reserve_failed
- order-service must consume inventory events and update order status
- payment-service should only allow payment for PENDING_PAYMENT orders
- inventory-service must consume payment.completed and payment.failed
- On payment.completed, confirm reservation
- On payment.failed, release reservation and restore available quantity
- Use PostgreSQL + Prisma
- Keep existing retry / DLQ / idempotency mechanisms from Phase 2
- Keep backward compatibility where reasonable
- Add README updates and demo curl commands
```

---

## 18. Future Extensions

Phase 3 完成後可往下延伸：

- Admin API for order timeline
- Replay DLQ events
- Analytics pipeline
- Inventory dashboard
- Reservation timeout / auto-cancel
- Sagas with more explicit orchestration
- Kubernetes deployment

