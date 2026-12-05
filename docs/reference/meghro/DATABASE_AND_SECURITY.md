# Database Architecture & Security Policies

This document specifies the PostgreSQL database schema, Row-Level Security (RLS) enforcement, database triggers, and RPC functions implemented in Supabase for MEGHRO.

---

## 1. Relational Schema Architecture

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : categorizes
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : ordered_as
    ORDERS ||--o{ ORDER_STATUS_HISTORY : logs
    USERS ||--o{ USER_ROLES : assigned

    CATEGORIES {
        uuid id PK
        text name
        text slug UK
        text image_url
        int sort_order
        timestamptz created_at
    }

    PRODUCTS {
        uuid id PK
        text name
        text slug UK
        text description
        uuid category_id FK
        numeric price
        numeric sale_price
        text_array sizes
        text_array colors
        text_array images
        int stock
        boolean featured
        boolean active
        timestamptz created_at
    }

    ORDERS {
        uuid id PK
        bigint order_number UK
        text customer_name
        text phone
        text email
        text address
        text area
        boolean inside_dhaka
        text note
        numeric subtotal
        numeric delivery_charge
        numeric total
        text status
        timestamptz created_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        int quantity
        numeric price
        text size
        text color
    }

    SETTINGS {
        int id PK
        numeric delivery_inside_dhaka
        numeric delivery_outside_dhaka
        text bkash_number
        text meta_pixel_id
    }
```

---

## 2. Security Definer RPCs (Server-Side Logic)

### 2.1 `place_order_with_email`
- **Purpose:** Transactional guest & customer order placement.
- **Why Security Definer?** Client-side code is completely untrusted. The client submits only:
  - Customer contact details (`name`, `phone`, `email`, `address`, `inside_dhaka`)
  - Array of items: `[{ product_id, quantity, size, color }]`
- **Execution Workflow:**
  1. Recalculates individual item prices directly from `public.products` (ignoring any client-sent price).
  2. Verifies inventory sufficiency (`stock >= quantity`).
  3. Deducts stock from `public.products`.
  4. Calculates delivery fee from `public.settings` (`delivery_inside_dhaka` or `delivery_outside_dhaka`).
  5. Computes order grand total (`subtotal + delivery_charge`).
  6. Inserts `orders` and `order_items` in a single atomic transaction.
  7. Inserts initial entry in `order_status_history`.
  8. Returns the generated unique `order_number` and `id`.

### 2.2 `track_order(_order_number bigint, _phone text)`
- **Purpose:** Public order tracking for shoppers.
- **Security Guardrail:** Direct `SELECT * FROM orders` is blocked for anonymous users. Shoppers must provide both their numeric `order_number` AND the exact matching `phone` number to read order status and line items.

### 2.3 `submit_delivery_payment(_order_number, _phone, _sender_number)`
- **Purpose:** Allows shoppers to submit their manual bKash transaction phone number for delivery fee verification.
- **Security Guardrail:** Strictly verifies `order_number` + `phone` matching before writing to payment metadata.

### 2.4 `public_store_settings()`
- **Purpose:** Serves public store settings (delivery fees, Meta Pixel ID).
- **Security Guardrail:** Admin configuration columns remain private; shoppers only receive required display properties.

### 2.5 `has_role(_user_id uuid, _role app_role)`
- **Purpose:** Evaluates whether an authenticated user possesses the `'admin'` role on `user_roles`.
- **Usage:** Embedded inside Postgres RLS policies to restrict admin operations.

---

## 3. Row-Level Security (RLS) Policy Matrix

| Table | Operation | Target Role | Policy Rule |
| :--- | :--- | :--- | :--- |
| `products` | `SELECT` | `anon`, `authenticated` | `active = true OR has_role(auth.uid(), 'admin')` |
| `products` | `INSERT / UPDATE / DELETE` | `authenticated` | `has_role(auth.uid(), 'admin')` |
| `categories` | `SELECT` | `anon`, `authenticated` | Has active products or `has_role(auth.uid(), 'admin')` |
| `categories` | `ALL` | `authenticated` | `has_role(auth.uid(), 'admin')` |
| `orders` | `SELECT` | `authenticated` | `has_role(auth.uid(), 'admin')` *(Anon uses `track_order` RPC)* |
| `orders` | `ALL` | `authenticated` | `has_role(auth.uid(), 'admin')` |
| `settings` | `SELECT` | `authenticated` | `has_role(auth.uid(), 'admin')` *(Anon uses `public_store_settings`)* |
| `user_roles` | `SELECT` | `authenticated` | `user_id = auth.uid()` |

---

## 4. Database Triggers

### 4.1 `handle_new_user_role`
- **Trigger Event:** `AFTER INSERT ON auth.users`
- **Behavior:** The very first account to sign up on the platform is automatically granted the `'admin'` role in `user_roles`. Subsequent users default to ordinary users.

### 4.2 `revoke_trigger_function_execute`
- **Security Rule:** Explicit `REVOKE EXECUTE ON FUNCTION` from `anon` and `authenticated` roles for internal trigger functions so they cannot be invoked directly via REST API.
