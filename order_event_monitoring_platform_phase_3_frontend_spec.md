# Order Event Monitoring Platform — Phase 3 Frontend Spec

## 1. Overview

### 1.1 Goal
為目前已完成到 Phase 3 的後端系統補上一個 **輕量但可展示完整流程的前端介面**。

這個前端的目的不是做成正式電商產品，而是做成一個 **demo-oriented operations UI**，讓使用者或面試官可以直接看到：

- 建立訂單
- 庫存保留結果
- 付款成功 / 失敗
- 庫存確認 / 釋放
- 訂單目前處理狀態

### 1.2 Frontend Positioning
此階段前端定位為：

- 輕量展示介面
- 方便操作 demo flow
- 幫助理解事件驅動流程
- 不過度綁定未來 Phase 4 的細節

### 1.3 Outcome
完成後，前端應具備：

- 建立訂單頁
- 訂單列表頁
- 訂單詳情頁
- 庫存查詢 / seed 操作頁
- 付款操作頁
- 基本事件時間線顯示
- 清楚的狀態 badge 與錯誤提示

---

## 2. Scope

### In Scope
- Order create form
- Order list page
- Order detail page
- Payment action panel
- Inventory query / seed panel
- Timeline-style status visualization
- Basic loading / error / empty states
- Frontend API integration

### Out of Scope
- 真實登入 / 權限控管
- 完整 admin dashboard
- 多角色 UI
- 即時 websocket 更新
- 圖表分析頁
- DLQ / outbox / saga admin UI
- 真實購物車體驗優化
- 響應式 mobile-first 細節優化

---

## 3. Product Goal

目前後端系統在 Phase 3 已能處理以下流程：

- create order
- reserve inventory
- reservation fail if out of stock
- payment success / failed
- inventory confirm / release

但若只有 API 與資料庫，很難直觀展示系統價值。

這個前端的目標是讓使用者能夠直接操作並觀察：

- 一筆訂單從建立到付款完成的流程
- 庫存不足時的失敗結果
- 付款失敗後的補償流程
- 訂單狀態如何隨事件流轉

---

## 4. Recommended Tech Stack

### 4.1 Suggested Stack
建議使用：

- Vue 3
- TypeScript
- Vite
- Vuetify 3
- Pinia（optional）
- Vue Router
- Axios

### 4.2 Why
原因：

- 與你熟悉的 stack 一致
- 開發速度快
- 很適合做 dashboard / internal tool / demo UI
- 容易被 AI vibe coding 直接產出可跑版本

---

## 5. App Structure

建議前端分成以下主要頁面：

```text
App
├─ Dashboard / Home
├─ Create Order Page
├─ Orders Page
├─ Order Detail Page
├─ Inventory Page
└─ Shared Components
   ├─ StatusBadge
   ├─ TimelinePanel
   ├─ LoadingState
   ├─ ErrorAlert
   └─ ConfirmDialog (optional)
```

---

## 6. Core Pages and Features

## 6.1 Dashboard / Home Page
### Goal
作為 demo 入口，讓使用者快速了解系統目前可操作什麼。

### UI Content
顯示：
- 系統名稱
- 一段簡短介紹
- 快速操作按鈕
- 最近訂單列表（optional）
- demo scenario shortcuts

### Required Actions
按鈕可包含：
- Create Order
- View Orders
- Inventory Management

### Optional Widgets
可加：
- 總訂單數
- `PENDING_PAYMENT` 數量
- `PAID` 數量
- `OUT_OF_STOCK` 數量

這些若後端目前沒有 summary API，可先省略。

---

## 6.2 Create Order Page
### Goal
提供建立訂單的表單，讓使用者能快速模擬不同下單情境。

### Required Fields
- Customer Name
- Order Items（可動態新增 / 刪除）

每個 item 包含：
- Product ID
- Product Name
- Quantity
- Unit Price

### Behavior
- 可新增多筆 item
- 可自動計算 subtotal
- 可自動顯示 totalAmount
- submit 後呼叫 `POST /api/orders`

### Success Result
建立成功後：
- 顯示 orderId
- 顯示目前 status = `RESERVATION_PENDING`
- 可導向 order detail page

### Validation
前端至少檢查：
- customer name 不可空白
- item 至少 1 筆
- quantity > 0
- unit price > 0
- productId 不可空白
- productName 不可空白

### UX Requirements
- submit 時要有 loading 狀態
- 建立成功顯示 snackbar / alert
- 建立失敗顯示 error message

---

## 6.3 Orders Page
### Goal
顯示目前所有訂單，方便 demo 與快速查看狀態。

### Data Source
建議串接：
- `GET /api/orders`（若目前尚未有，可請 AI 一併補上簡單版）

### Table Columns
- Order ID
- Customer Name
- Total Amount
- Order Status
- Created At
- Updated At
- Actions

### Actions
- View Detail
- Optional: Process Payment

### Required UI
- 狀態 badge 顯示不同顏色
- 支援 loading state
- 支援 empty state
- 支援 error state

### Optional Filters
若成本不高，可加：
- Filter by status
- Search by orderId / customerName

但不是必須。

---

## 6.4 Order Detail Page
### Goal
這是前端最重要頁面，用來展示單筆訂單完整資訊與目前流程結果。

### Data Source
串接：
- `GET /api/orders/:orderId`

### Required Sections

#### A. Order Summary Card
顯示：
- Order ID
- Customer Name
- Total Amount
- Order Status
- Payment Status
- Created At
- Updated At

#### B. Order Items Table
顯示：
- Product ID
- Product Name
- Quantity
- Unit Price
- Subtotal

#### C. Action Panel
根據狀態顯示可執行動作。

例如：
- 若 `PENDING_PAYMENT` → 顯示付款按鈕
- 若 `OUT_OF_STOCK` → 顯示無法付款提示
- 若 `PAID` → 顯示已完成
- 若 `PAYMENT_FAILED` → 顯示付款失敗資訊

#### D. Timeline Panel
用簡單時間線顯示流程進度，例如：
- Order Created
- Reservation Pending
- Inventory Reserved / Reserve Failed
- Payment Completed / Payment Failed
- Inventory Confirmed / Released

### Timeline Rule
因為 Phase 3 尚未有正式 saga timeline API，所以可先用現有狀態推導簡化版 timeline。

例如：
- `RESERVATION_PENDING` → 前兩步顯示進行中
- `PENDING_PAYMENT` → 表示 inventory reserved 成功
- `OUT_OF_STOCK` → 表示 inventory reserve failed
- `PAID` → 表示 payment completed + inventory confirmed
- `PAYMENT_FAILED` → 表示 payment failed + inventory released

### Note
這個 timeline 不必完全真實事件回放，只要作為 **Phase 3 demo visualization** 即可。

---

## 6.5 Payment Action Panel
### Goal
讓使用者可以直接對可付款訂單模擬付款成功或失敗。

### Trigger Position
建議放在：
- Order Detail Page
- 或 Orders Page 的 action menu

### Actions
提供兩個按鈕：
- Pay Success
- Pay Failed

### API
呼叫：
- `POST /api/payments`

建議 request body 至少包含：
```json
{
  "orderId": "uuid",
  "result": "SUCCESS"
}
```
或
```json
{
  "orderId": "uuid",
  "result": "FAILED"
}
```

### Behavior
- 若訂單狀態不是 `PENDING_PAYMENT`
  - 禁用按鈕或不顯示
- API 成功後重新抓訂單詳情
- 顯示結果 toast

### UX
- 執行中要 disable 按鈕
- 成功 / 失敗都要有明確提示

---

## 6.6 Inventory Page
### Goal
讓 demo 使用者可以先 seed inventory，並查看目前商品庫存狀態。

### Data Source
若後端已有 optional API，可使用：
- `GET /api/inventory/:productId`
- `POST /api/inventory/seed`

若尚未有 inventory list API，可請 AI 補一個簡單版：
- `GET /api/inventory`

### Required Sections

#### A. Seed Inventory Form
欄位：
- Product ID
- Product Name
- Total Quantity
- Available Quantity

按下 submit 後呼叫 seed API。

#### B. Inventory List Table
顯示：
- Product ID
- Product Name
- Total Quantity
- Available Quantity
- Updated At

### Use Cases
這一頁主要支援三個 demo：
- happy path 前先 seed 足夠庫存
- out of stock scenario 前 seed 少量庫存
- payment failed 後回來看 available quantity 是否恢復

---

## 7. Shared UI Components

## 7.1 StatusBadge
### Goal
用統一樣式顯示狀態。

### Supported Status
至少包含：
- `RESERVATION_PENDING`
- `PENDING_PAYMENT`
- `PAID`
- `PAYMENT_FAILED`
- `OUT_OF_STOCK`
- `CANCELLED`（先預留，雖然 Phase 3 可能未用到）
- `RESERVED`
- `CONFIRMED`
- `RELEASED`

### Requirement
每種狀態要有明顯可辨識顏色。

---

## 7.2 TimelinePanel
### Goal
以視覺化方式顯示流程進度。

### Input
接受 order detail data，根據 status 映射出 timeline steps。

### Default Steps
- Order Created
- Reservation Pending
- Inventory Reserved
- Payment Completed
- Inventory Confirmed

### Failure Branches
需要能顯示：
- Inventory Reserve Failed
- Payment Failed
- Inventory Released

---

## 7.3 LoadingState
### Goal
所有主要頁面都要有一致 loading UI。

### Required Usage
- page initial loading
- form submitting
- table refreshing

---

## 7.4 ErrorAlert
### Goal
統一顯示 API 錯誤與操作失敗訊息。

### Requirement
- 顯示 human-readable message
- 若有後端 message，可適度保留

---

## 8. State Management

## 8.1 Suggested Strategy
若前端規模不大，可先用：
- component local state + composables

若想更整潔，可加：
- Pinia stores

### Recommended Stores (optional)
- useOrderStore
- useInventoryStore
- useUiStore

但這不是必須。

---

## 9. API Integration Requirements

### 9.1 Expected APIs
前端應至少串以下 API：

- `POST /api/orders`
- `GET /api/orders/:orderId`
- `GET /api/orders`（建議補）
- `POST /api/payments`
- `GET /api/inventory`（建議補）
- `POST /api/inventory/seed`
- `GET /api/inventory/:productId`（optional）

### 9.2 API Client
建議建立：
- `src/api/orderApi.ts`
- `src/api/paymentApi.ts`
- `src/api/inventoryApi.ts`

避免 component 內直接寫 axios。

### 9.3 Error Handling
- 統一攔截 API error
- 轉成可顯示文字
- 409 / 400 / 500 要有不同提示

例如：
- 400/409: 顯示業務錯誤
- 500: 顯示系統錯誤，請稍後再試

---

## 10. UX / UI Requirements

### 10.1 Design Direction
建議風格：
- 簡潔
- 偏 dashboard / internal tool
- 強調狀態與流程可讀性
- 不追求華麗動畫

### 10.2 Required UX
- 表單 submit 有 loading
- 按鈕在執行時 disable
- 每頁都有 empty state
- 每頁都有 error state
- 操作成功後有 toast/snackbar

### 10.3 Nice-to-have
- 每次操作後自動 refresh 詳情
- copy orderId 按鈕
- 狀態變更後 smooth scroll 到 timeline

---

## 11. Routing

建議 routes：

```text
/                       -> Dashboard
/orders                 -> Orders Page
/orders/create          -> Create Order Page
/orders/:orderId        -> Order Detail Page
/inventory              -> Inventory Page
```

---

## 12. Timeline Mapping Logic

由於 Phase 3 不一定有完整事件查詢 API，前端可先用簡化規則推導 timeline：

### Case 1: `RESERVATION_PENDING`
- Order Created -> completed
- Reservation Pending -> in progress
- Others -> pending

### Case 2: `PENDING_PAYMENT`
- Order Created -> completed
- Reservation Pending -> completed
- Inventory Reserved -> completed
- Payment Completed -> pending
- Inventory Confirmed -> pending

### Case 3: `OUT_OF_STOCK`
- Order Created -> completed
- Reservation Pending -> completed
- Inventory Reserve Failed -> failed

### Case 4: `PAID`
- Order Created -> completed
- Reservation Pending -> completed
- Inventory Reserved -> completed
- Payment Completed -> completed
- Inventory Confirmed -> completed

### Case 5: `PAYMENT_FAILED`
- Order Created -> completed
- Reservation Pending -> completed
- Inventory Reserved -> completed
- Payment Failed -> failed
- Inventory Released -> completed

這樣即可支撐 Phase 3 的展示需求。

---

## 13. Demo Scenarios to Support

### Demo 1: Happy Path
1. 在 Inventory Page seed 商品 P001 = 10
2. Create Order 購買 P001 x 2
3. 進入 Order Detail Page
4. 看到狀態變成 `PENDING_PAYMENT`
5. 按 Pay Success
6. 訂單狀態變 `PAID`
7. timeline 顯示完成

### Demo 2: Out of Stock
1. 在 Inventory Page seed 商品 P002 = 1
2. 建立訂單購買 P002 x 3
3. Order Detail 顯示 `OUT_OF_STOCK`
4. 付款按鈕不可用
5. timeline 顯示 reserve failed

### Demo 3: Payment Failed Compensation
1. 在 Inventory Page seed 商品 P003 = 5
2. 建立訂單購買 P003 x 2
3. 訂單變 `PENDING_PAYMENT`
4. 按 Pay Failed
5. 訂單變 `PAYMENT_FAILED`
6. 回 Inventory Page 確認 available quantity 已恢復

---

## 14. Non-Functional Requirements

### 14.1 Simplicity First
這個前端重點是：
- 快速可跑
- 好展示
- 好維護
- 未來容易接 Phase 4

### 14.2 Avoid Overengineering
此階段不要加入：
- 複雜全域狀態
- 過度抽象的 design system
- 過多 reusable pattern
- 微前端
- websocket 即時同步

### 14.3 Extensibility for Phase 4
前端元件設計要盡量讓未來可延伸：
- timeline panel 之後可直接接 saga timeline API
- detail page 之後可加 cancellation reason
- inventory page 之後可加 reservation detail
- admin page 之後可加 DLQ / outbox monitor

---

## 15. Suggested File Structure

```text
src/
  api/
    orderApi.ts
    paymentApi.ts
    inventoryApi.ts
  components/
    StatusBadge.vue
    TimelinePanel.vue
    LoadingState.vue
    ErrorAlert.vue
  composables/
    useOrders.ts
    useInventory.ts
  pages/
    DashboardPage.vue
    OrdersPage.vue
    CreateOrderPage.vue
    OrderDetailPage.vue
    InventoryPage.vue
  router/
    index.ts
  types/
    order.ts
    inventory.ts
    payment.ts
  utils/
    timelineMapper.ts
    formatters.ts
  App.vue
  main.ts
```

---

## 16. Acceptance Criteria

### 16.1 Create Order
- 可透過前端表單建立訂單
- 成功後可跳轉到詳情頁

### 16.2 Orders List
- 可看到訂單列表
- 可看到每筆訂單目前狀態

### 16.3 Order Detail
- 可顯示完整訂單資料
- 可顯示 item 列表
- 可顯示 timeline

### 16.4 Payment Actions
- `PENDING_PAYMENT` 訂單可操作付款成功或失敗
- 操作後 UI 狀態會更新

### 16.5 Inventory Page
- 可 seed 商品庫存
- 可查詢目前庫存狀態

### 16.6 UX Basics
- loading / empty / error states 都存在
- 狀態 badge 清楚可辨識
- 錯誤訊息可理解

---

## 17. Suggested Implementation Order

### Step 1
建立基本專案骨架：
- Vue 3 + TS + Vite + Vuetify
- router
- API client

### Step 2
完成 Inventory Page
- 先能 seed 與查看 inventory

### Step 3
完成 Create Order Page
- 可成功建立訂單

### Step 4
完成 Orders Page
- 可列出所有訂單

### Step 5
完成 Order Detail Page
- 顯示詳情與 timeline

### Step 6
加入 Payment Action Panel
- 成功 / 失敗操作

### Step 7
補 loading / empty / error states
- 整體 polish

---

## 18. AI Vibe Coding Prompt

```text
Build a frontend for the existing Phase 3 Order Event Monitoring Platform.

Tech stack:
- Vue 3
- TypeScript
- Vite
- Vuetify 3
- Vue Router
- Axios

Goal:
Create a lightweight demo-oriented operations UI for the backend system that already supports order creation, inventory reservation, payment processing, and inventory release/confirm flows.

Requirements:
1. Create a dashboard/home page with quick navigation.
2. Create an order creation page:
   - customer name input
   - dynamic order items list
   - each item includes productId, productName, quantity, unitPrice
   - auto-calculate subtotal and totalAmount
   - submit to POST /api/orders
3. Create an orders list page:
   - display orderId, customerName, totalAmount, orderStatus, createdAt, updatedAt
   - include action to open order detail page
4. Create an order detail page:
   - fetch GET /api/orders/:orderId
   - show order summary, items table, status badges, payment status
   - show a timeline panel that maps backend order status into a simplified event flow visualization
5. Create a payment action panel:
   - only show payment buttons when order status is PENDING_PAYMENT
   - support two actions: Pay Success and Pay Failed
   - call POST /api/payments
   - refresh order detail after action
6. Create an inventory page:
   - support POST /api/inventory/seed
   - support inventory list view (use GET /api/inventory if available, otherwise create a simple compatible implementation on frontend assumptions)
   - show productId, productName, totalQuantity, availableQuantity, updatedAt
7. Create reusable components:
   - StatusBadge
   - TimelinePanel
   - LoadingState
   - ErrorAlert
8. Add proper loading, empty, and error states.
9. Keep the UI simple, clean, and demo-friendly, not a full ecommerce product.
10. Structure the project cleanly with pages, api modules, components, types, and composables.

Timeline mapping rules:
- RESERVATION_PENDING -> order created completed, reservation pending in progress
- PENDING_PAYMENT -> inventory reserved completed, waiting payment
- OUT_OF_STOCK -> inventory reserve failed
- PAID -> payment completed and inventory confirmed completed
- PAYMENT_FAILED -> payment failed and inventory released completed

Important constraints:
- Do not overengineer.
- Keep the code modular and easy to extend for Phase 4 later.
- Use TypeScript types for API models.
- Use Vuetify components for layout and forms.
- Make the app runnable with minimal setup.
```

---

## 19. Optional Enhancement Prompt

如果 AI 一次做不完整，可拆成以下子任務逐步做：

### Prompt A
先建立 Vue 3 + TypeScript + Vuetify + Router 基本骨架，並建立 Dashboard、Orders、Create Order、Order Detail、Inventory 五個頁面。

### Prompt B
補 API client、types、axios integration、error handling。

### Prompt C
補 TimelinePanel、StatusBadge、LoadingState、ErrorAlert。

### Prompt D
補 Payment Action Panel 與 Order Detail refresh flow。

### Prompt E
補 polish：empty state、snackbar、table formatting、date formatting。

---

## 20. Future Extensions

這份前端 spec 完成後，未來可自然延伸到：

- Phase 4 order timeline API integration
- outbox monitor page
- DLQ replay page
- saga status page
- cancellation / timeout UI
- metrics dashboard

