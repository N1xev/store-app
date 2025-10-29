✅ **Current Status (Done):**

-  ✅ **User Auth:**
    
    - Register (API, DB, Frontend).
        
    - Login (API, DB, Frontend).
        
    - Email Verification (API, DB, Frontend).
        
    - NextAuth with Google (API, DB).
        
    - Prisma models ready (`User`, `Verification`).
        
    - Session & JWT strategy ready.
        

---

🚀 **Full TODO Plan:**

### 📦 1️⃣ **Products**

- **DB:** `Product`, `Category`, `ProductImage` already exist.
    
- **API Routes:**
    
    - `/api/products`             → GET: List all products
     
    - `/api/products/[slug]`      → GET: Single product by slug
     
    - `/api/categories`           → GET: List all categories
     
    - `/api/categories/[slug]`    → GET: Single category by slug
     
    - `/api/categories/[slug]/products` → GET: List products under this category

Additional query params supported for `/api/products`:

- `featured=true` → Filter only featured products (returns paginated response, e.g. `/api/products?featured=true&page=1&pageSize=12`).

- **Frontend:**
    
    - `app/(public)/shop` → List products.
        
    - `app/(public)/product/[slug]` → Show product details.
        
    - `app/(public)/shop`               → Show all products (+ filters if needed)
     
    - `app/(public)/product/[slug]`     → Single product details page
     
    - `app/(public)/categories`         → Categories list (optional page)
     
    - `app/(public)/categories/[slug]`  → Products of a specific category


**Example:**

```ts
// src/app/api/products/route.ts
GET: prisma.product.findMany({ include: { images: true, category: true } })
```

---

### 🛒 2️⃣ **Cart**

- **DB:** Use DB `Cart` + `CartItem` models (cross-device sync).
    
- **API Routes:**
    
    - `/api/cart` → GET: Get user cart.
        
    - `/api/cart` → POST: Add/Update item.
        
    - `/api/cart` → DELETE: Remove item.
        
- **Frontend:**
    
    - Context/Zustand store (sync with DB).
        
    - `app/(public)/cart` → Cart page.
        
- **Actions:**
    
    - Add/Remove product.
        
    - Update quantity.
        
    - Sync on login/logout.

---

### ✅ 3️⃣ **Checkout & Orders**

- **DB:** `Order`, `OrderItem`, `Payment` models ready.
    
- **API Routes:**
    
    - `/api/orders` → POST: Create new order.
        
    - `/api/payments` → POST: Dummy or real payment (Stripe).
        
- **Frontend:**
    
    - `app/(public)/checkout` → Confirm cart + payment.
        

**Example:**

```ts
// src/app/api/orders/route.ts
POST: create order + order items in Prisma.
```

---

### 👤 4️⃣ **Profile & User Data**

- **DB:** `User`, `Order`, `Review`.
    
- **API Routes:**
    
    - `/api/user/me` → GET: Current user data.
        
    - `/api/user/orders` → GET: User orders.
        
- **Frontend:**
    
    - `app/(public)/profile` → Show user info + orders.
        

---

### 📝 5️⃣ **Reviews & Comments**

- **DB:** `Review`, `Comment` models ready.
    
- **API Routes:**
    
    - `/api/products/[productId]/reviews` → POST: Add review.
        
    - `/api/products/[productId]/reviews` → GET: List reviews.
        
- **Frontend:**
    
    - Reviews section in product page.
        

---

### ⚙️ 6️⃣ **Dashboard (Admin)**

- **DB:** Use `Setting`, `Analytics`, `Order`, `Product`, etc.
    
- **API Routes:**
    
    - `/api/dashboard/analytics` → GET: Get stats.
        
    - `/api/dashboard/products` → CRUD products (Create, Read, Update, Delete).
        
    - `/api/admin/products` → POST: Create product.
        
    - `/api/admin/products/[id]` → PUT/PATCH: Update product.
        
    - `/api/admin/products/[id]` → DELETE: Delete product.
        
- **Frontend:**
    
    - `app/dashboard` + subpages for product management.
        
- **Protect:** Add `middleware.ts` to check `Role = ADMIN` for admin routes.

---

### 🔐 7️⃣ **Auth Protection**

- Add `/api/user/me` → Session check.
    
- Add `middleware.ts` → Restrict `/dashboard` to admins.
    

---

### 📊 8️⃣ **Analytics**

- **DB:** `Analytics` model.
    
- **API Routes:**
    
    - `/api/analytics` → POST: Record metric.
        
- **Frontend:**
    
    - Show in admin dashboard.
        
---


 | Header 1 | Header 2 |
 |----------|----------|
 | Cell A   | Cell B   |

