# Westmere Suite — Multi-Tenant Billing, CRM & Loyalty SaaS (Frontend Demo)

Interactive presentation demo built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Zustand (persist)**, **Recharts**, **jsPDF**, **SheetJS (xlsx)**, **qrcode.react**, **react-barcode**, and **html5-qrcode**.

---

## Demo Credentials

### Tenant 1 — Royal Retail Store (120 products, 150 customers, 400 invoices)
- **Owner:** `owner@royalretail.in` / `Demo@123`
- **Admin:** `admin@royalretail.in` / `Demo@123`
- **Manager:** `manager@royalretail.in` / `Demo@123`
- **Accountant:** `accounts@royalretail.in` / `Demo@123`
- **Sales Staff:** `sales@royalretail.in` / `Demo@123`
- **Cashier:** `cashier@royalretail.in` / `Demo@123`

### Tenant 2 — Urban Threads Boutique (Isolated Multi-Tenancy Demo)
- **Owner:** `owner@urbanthreads.in` / `Demo@123`

### Super Admin Control Tower (`/super-admin/login`)
- **Email:** `superadmin@westmeresaas.in`
- **Password:** `Admin@2026`

> Tip: Use the one-click login buttons on `/login` or **Switch Login** inside **Employee Management** to test role-based permissions live. To restore seeded data at any time, go to **Settings → Reset Demo Data**.

---

## Architecture & Phase 2 Backend Swap Guide

All UI components interact exclusively with async service modules in `src/lib/services/`:

- `authService.ts` — Swap `demoHashPassword` + Zustand session for **Supabase Auth** (`supabase.auth.signInWithPassword`, `signUp`).
- `invoiceService.ts`, `customerService.ts`, `productService.ts`, `loyaltyService.ts`, `couponService.ts`, `expenseService.ts`, `reportService.ts`, `employeeService.ts`, `adminService.ts` — Replace `useDemoStore` reads/writes with `fetch()` / Supabase RPCs backed by the 29 PostgreSQL tables mirrored in `src/lib/types/index.ts`.
- `whatsappService.ts` — Replace the simulated `sendTemplate` / `sendDocument` bodies with real **Meta WhatsApp Cloud API** Graph requests (`POST /{phone-number-id}/messages`).
- Pure business math (`src/lib/utils/gst.ts`, `loyalty.ts`, `coupon.ts`, `invoiceNumber.ts`) can be shared directly with Edge Functions / API routes for authoritative server validation.

---

## Run Locally

```bash
npm install
npm run dev
```

Production build check:

```bash
npm run build
```
