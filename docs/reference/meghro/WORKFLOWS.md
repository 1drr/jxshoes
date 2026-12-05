# Core Business Workflows

This document details the functional workflows and business logic across customer purchasing, fulfillment, payment verification, and automated background jobs.

---

## 1. Customer Shopping & Checkout Flow

```mermaid
sequenceDiagram
    autonumber
    actor Shopper as Customer
    participant Web as Next.js Storefront
    participant Cart as LocalStorage Cart
    participant DB as Supabase PostgreSQL
    participant Email as Email Dispatcher

    Shopper->>Web: Select Size & Color on PDP
    Web->>Cart: Add Item (price, slug, quantity)
    Shopper->>Web: Proceed to /checkout
    Shopper->>Web: Enter Name, Phone, Address, Dhaka Toggle
    Web->>DB: Call RPC: place_order_with_email(payload)
    Note over DB: Server recalculates prices,<br/>validates stock & inserts order
    DB-->>Web: Returns { order_number, id, total }
    Web->>Cart: Clear active cart
    Web->>Email: Fire async trigger /api/order-email
    Web->>Shopper: Redirect to /order-success/[order_number]
```

### Steps:
1. **Browsing:** The customer navigates `/shop`, filtering by category or size.
2. **Product Page:** The customer inspects photos using hover zoom, checks the Size Chart accordion, selects a size, and clicks **"Add to Cart"** or **"Buy Now"**.
3. **Checkout:** The customer fills in shipping info. Delivery fee is adjusted instantly in state (৳60 for Dhaka, ৳120 outside Dhaka).
4. **Order Placement:** The client invokes `place_order_with_email`. If stock is insufficient, an error is returned; otherwise, the order is confirmed and stock decremented.
5. **Post-Checkout:** Customer is routed to `/order-success/[number]` displaying order breakdown, items, and delivery payment instructions.

---

## 2. bKash Delivery Charge Payment Workflow

In Bangladesh e-commerce, cash-on-delivery orders frequently require advance payment of the delivery charge to confirm serious buyer intent and prevent courier returns:

```mermaid
flowchart TD
    Placed["Order Placed (Status: Pending)"] --> Notice["Prompt customer to send delivery fee via bKash"]
    Notice --> PayPage["Customer navigates to /pay/[order_number]"]
    PayPage --> Submit["Customer enters 11-digit sender phone number"]
    Submit --> RPC["submit_delivery_payment RPC verifies order + phone"]
    RPC --> AdminQueue["Admin Dashboard: Pending Payments list"]
    AdminQueue --> Verify{"Admin checks bKash statement"}
    Verify -->|Matched| Confirm["Admin clicks 'Confirm Payment'"]
    Confirm --> SMS["System sends Order Confirmation SMS"]
    Confirm --> StatusConfirmed["Order Status -> Confirmed"]
    Verify -->|Unmatched / Fake| Reject["Admin rejects with note"]
```

---

## 3. Order Fulfillment & Dispatch Pipeline

Administrative order processing follows strict status state transitions:

```text
[ pending ] ──(Payment Verified)──> [ confirmed ]
     │                                     │
     │                                     ▼
     │                              [ shipped ] (Handed to courier)
     │                                     │
     ▼                                     ▼
[ cancelled ] (Stock restored)      [ delivered ]
```

1. **Pending Queue:** New orders waiting for address verification or advance delivery payment.
2. **Confirmed Queue:** Verified orders forwarded to the warehouse team.
3. **Dispatch Queue (`/admin/dispatch`):** Printed packaging manifests, garments checked against size/color requirements, packed, and handed to delivery couriers (e.g., Steadfast, Pathao, RedX).
4. **Cancellation & Inventory Restoration:** If an order is marked `cancelled`, order triggers automatically restore the reserved quantities back into `public.products.stock`.

---

## 4. AI Stylist Assistant (`/style-finder`)

The AI Stylist provides conversational fashion recommendations tailored to user intent:
1. **Input Parameters:** Natural language query (e.g., *"Need a soft breathable tee for university classes"*), Occasion chip (`Casual`, `Office`, `Eid / Festival`, etc.), Size (`S` - `XXL`), and Max Budget (`৳`).
2. **Server Filter Gatekeeper (`src/app/api/style-finder/route.ts`):**
   - Fetches all active products from Supabase.
   - Strictly filters items matching the requested size and within the budget limit.
   - Forwards candidate products to the LLM with a constrained JSON schema.
   - **Safety Rule:** AI models cannot invent non-existent products; picks are cross-referenced against actual database IDs before returning to the shopper.
