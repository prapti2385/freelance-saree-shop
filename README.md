# SareeFlow

SareeFlow is a saree shop management app and customer website for an Indian saree business.
Everything on the website comes from your own database — your shop name, phone number, WhatsApp number,
sarees, photos, prices and stock. There is no demo data and nothing is hardcoded.

It has two connected parts that use the same inventory:

- **Shop manager** at `/admin` — dashboard, inventory, stock, sales, reports, staff and settings. Made for a phone first.
- **Customer website** at `/` — home page, saree collection, saree details, enquiry cart with WhatsApp and contact page.

---

## 1. What you need (all free, pay nothing)

| What | Free option and where to get it | What to do |
| --- | --- | --- |
| **PostgreSQL database** | 1) Local PostgreSQL on your computer: https://www.postgresql.org/download/ (free forever)<br>2) Or a free cloud database: **Neon** — https://neon.com/signup (free plan, $0, no credit card, 1 GB storage, scales to zero when idle)<br>3) Or **Supabase** — https://supabase.com (free plan, 500 MB; free projects pause after 1 week without use) | Paste the connection string into `DATABASE_URL` in `backend/.env` |
| **Saree photo storage** (optional) | **Cloudinary free plan** — https://cloudinary.com/users/register_free (sign up with email, Google or GitHub; no credit card) | In the Cloudinary dashboard, open *Programmable Media → Dashboard* and copy the **API environment variable** (`cloudinary://...`). Paste it as `CLOUDINARY_URL` in `backend/.env`. |
| **WhatsApp enquiries** | Not an API. It uses the free WhatsApp "click to chat" link (`https://wa.me/<number>`). No key, no fees, no Meta Business account. | In the admin app open **Settings** and enter your WhatsApp number with country code, for example `919829012345`. |
| **Online payments** | Not used. No payment gateway, no fees. | Customers enquire on WhatsApp; you record the sale in the shop manager. |
| **QR hang tags** | Generated inside the app. No account needed. | Optional. |
| **Setup key** (optional) | A secret word you make up yourself. | Put it in `SETUP_KEY` in `backend/.env` before the site goes online. |
| **Hosting** (optional, free) | Website: **Vercel Hobby** — https://vercel.com/signup (free for personal projects)<br>API: **Render free web service** — https://dashboard.render.com/register (free 512 MB web service)<br>Database: **Neon** — https://neon.com/signup | See [Putting it online (free)](#putting-it-online-free) below. |
| **Code storage** (for online hosting) | **GitHub** — https://github.com/signup (free) | Upload the project; Vercel and Render deploy from it. |

Good to know:

- **You can start with zero accounts and zero cost.** Local PostgreSQL + local photo storage + WhatsApp link all work on your computer with no sign-up.
- **Photos without Cloudinary:** if `CLOUDINARY_URL` is empty, photos are saved on your own computer in `backend/uploads/` and served at `/uploads/...`. This is free. Use Cloudinary when you host the site online, because files on free cloud hosts are lost on redeploy.
- **Cloudinary free plan limits:** the app accepts JPG, PNG and WebP up to 6 MB per photo, with up to 10 photos per saree.
- **Do not use Render's free PostgreSQL for real data:** it expires after 30 days. Use Neon (always-free plan) for an online database.
- **Render free web services sleep** after 15 minutes without visitors and wake in about a minute. The site still works, it is just slow on the first visit.
- **Vercel Hobby is for personal, non-commercial use** (its plan rule). If you want to avoid that, you can host the website on Render's free web service too — the steps are the same as for the API, with root directory `frontend`.

---

## 2. Quick start on your computer

Requirements: Node.js 20+, PostgreSQL 14+.

### Step 1 — Start a database

This project was set up with a private PostgreSQL 18 cluster in `.pgdata` on port **5433** (it does not touch other PostgreSQL services).

```bash
# Git Bash — start it
"/c/Program Files/PostgreSQL/18/bin/pg_ctl" -D .pgdata -l .pgdata/server.log -o "-p 5433" start

# stop it
"/c/Program Files/PostgreSQL/18/bin/pg_ctl" -D .pgdata stop
```

`backend/.env` already points to it:

```
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/sareeflow?schema=public"
```

To use your own PostgreSQL or Neon instead, replace `DATABASE_URL` with that connection string. Nothing else changes.

### Step 2 — Set up the API

```bash
cd backend
npm install
npm run db:generate      # Prisma client
npm run db:push          # create the tables
```

`backend/.env` (see `backend/.env.example` for the full commented file):

```
PORT=4000
HOST=0.0.0.0
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/sareeflow?schema=public"
PUBLIC_BASE_URL=http://127.0.0.1:3000
COOKIE_SECURE=false
TZ=Asia/Kolkata
UPLOAD_DIR=uploads
# CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
# SETUP_KEY=
```

### Step 3 — Set up the website

```bash
cd frontend
npm install
```

For local use, the website works without a `.env` file. To change settings, copy `frontend/.env.example` to `frontend/.env.local`: `API_URL` is the API address and `NEXT_PUBLIC_SITE_URL` is the public website address. Online, set these in Vercel (see [Putting it online](#4-putting-it-online-free--do-these-in-order)).

### Step 4 — Run both apps

```bash
# terminal 1
cd backend && npm run dev        # http://127.0.0.1:4000

# terminal 2
cd frontend && npm run dev       # http://127.0.0.1:3000
```

Or from the project root: `npm run dev:api` and `npm run dev:web`.

Open **http://127.0.0.1:3000** for the customer website and **http://127.0.0.1:3000/login** for the shop manager.

From an Android phone on the same Wi-Fi, use the computer's LAN IP with port 3000. The website only listens on `127.0.0.1` by default; start it with `npm run dev -- -H 0.0.0.0` (or `-H <your-LAN-IP>`) to allow phone access.

---

## 3. Create your shop (first-time setup)

There are no built-in accounts. You create your own shop in two minutes:

1. Start the API and website, then open **http://127.0.0.1:3000/setup**.
2. Enter your **shop name**, your name, email and a password. This creates the owner account and saves your shop name. If `SETUP_KEY` is set in `backend/.env`, enter that word too.
3. You are logged in as the owner and land on the dashboard.
4. Open **Settings** and fill in:
   - tagline (optional short line under your shop name)
   - contact phone
   - **WhatsApp number with country code** (for example `919829012345`) — this makes the WhatsApp enquiry buttons work
   - address (used for the "Open in Google Maps" link too)
   - email
   - low-stock threshold (1–2 is common; 2 by default)
5. Open **Inventory → Add saree**. Upload real photos, add name, fabric, design, category, price, purchase price (optional, for profit reports), colour, quantity, and switch **Publish to the customer website** on. Use **Feature on the home page** for your best sarees.
6. The customer website now shows your shop name, your sarees and your photos. The home page hero photo, collection photos, contact photo and footer all come from your published sarees and Settings.

**Setup works only once**, while the database has no users. After that, `/setup` sends you to `/login` and nobody can register publicly.

**Staff accounts:** the owner adds them under **Staff**, chooses the role and shares the email and password.

| Role | Can do |
| --- | --- |
| OWNER | Everything, including profit reports, staff and settings |
| INVENTORY_MANAGER | Inventory, photos, stock, stock history (no sales, reports, staff, settings) |
| SALES_STAFF | View inventory, record sales, sales history (no purchase prices, no profit) |

If you already created an owner on this computer and want to start again from setup: empty the database (`DELETE` all rows in all tables), or create a new empty database and run `npm run db:push` again.

---

## 4. Putting it online (free) — do these in order

All steps below are on free plans. No credit card is needed. You will create five free accounts: GitHub, Neon, Cloudinary, Render and Vercel. The only two real keys are `DATABASE_URL` (Neon) and `CLOUDINARY_URL` (Cloudinary). WhatsApp and SEO need no API key.

**Important about your data:** your current shop data (owner, settings, sarees) stays safe in the database on your computer. The online site uses a new, separate database. You will create your owner account and add your sarees again on the online site. For a small catalogue this is the easiest and safest way. Local `backend/uploads` photos also do not move; upload them again from the online admin app after Cloudinary is connected.

### Step 1 — Put the code on GitHub

1. Sign up at https://github.com/signup.
2. Click **New repository**, name it `sareeflow`, choose **Private**, and create it.
3. Upload this project folder to the repository (GitHub Desktop at https://desktop.github.com is the easiest way; do not upload `.pgdata`, `node_modules`, `backend/.env` or `frontend/.env.local`).

### Step 2 — Create the online database on Neon

1. Sign up at https://neon.com/signup.
2. Create a project named `sareeflow`. Choose the region closest to India (Singapore or Mumbai, if offered).
3. Open the project and copy the **connection string**. It looks like `postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require`.
4. Save it somewhere safe. This is your `DATABASE_URL`.

### Step 3 — Create the tables in the online database

On your computer, open `backend/.env`. Temporarily change `DATABASE_URL` to your Neon connection string, then run:

```bash
cd backend
npm run db:push
```

Then change `DATABASE_URL` in `backend/.env` back to your local database, so your computer keeps using local data.

### Step 4 — Set up free photo storage on Cloudinary

1. Sign up at https://cloudinary.com/users/register_free.
2. Open **Programmable Media → Dashboard**.
3. Copy the **API environment variable**. It looks like `cloudinary://123456789:abcdef@your-cloud-name`.
4. Save it. This is your `CLOUDINARY_URL`.

### Step 5 — Deploy the API on Render

1. Sign up at https://dashboard.render.com/register.
2. Click **New → Web Service** and connect your GitHub repository `sareeflow`.
3. Fill in:
   - Name: `sareeflow-api`
   - Root directory: `backend`
   - Build command: `npm install && npm run db:generate && npm run build`
   - Start command: `npm run start`
   - Instance type: **Free**
4. Add these **Environment Variables**:

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | Your Neon connection string |
   | `PUBLIC_BASE_URL` | Your website address, for example `https://sareeflow.vercel.app` (you get it in Step 6; add it now as a best guess or update it after Step 6) |
   | `COOKIE_SECURE` | `true` |
   | `TZ` | `Asia/Kolkata` |
   | `UPLOAD_DIR` | `uploads` |
   | `CLOUDINARY_URL` | Your Cloudinary URL from Step 4 |
   | `SETUP_KEY` | A secret word you make up, for example `shree-shyam-setup-2026`. You will type it once on the `/setup` page. |

   You do **not** need to set `PORT` or `HOST`. Render sets `PORT` itself, and the API listens on all network addresses by default.
5. Click **Create Web Service** and wait for **Live**. Open `https://<your-api-address>/api/health`. It should show `{"ok":true,"storage":"cloudinary"}`.
6. Copy your API address, for example `https://sareeflow-api.onrender.com`. Do not add a slash at the end.

### Step 6 — Deploy the website on Vercel

1. Sign up at https://vercel.com/signup.
2. Click **Add New → Project** and import the same GitHub repository `sareeflow`.
3. Set **Root Directory** to `frontend`.
4. Open **Environment Variables** and add:

   | Key | Value |
   | --- | --- |
   | `API_URL` | Your Render API address from Step 5, for example `https://sareeflow-api.onrender.com` |
   | `NEXT_PUBLIC_SITE_URL` | Your final website address, for example `https://sareeflow.vercel.app` (if Vercel gives you a slightly different address, update this and redeploy) |
   | `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional. Add only in Step 9 when Google Search Console gives you the code. |

5. Click **Deploy**. You get a free address like `https://sareeflow.vercel.app`.
6. If the address is different from what you typed in `NEXT_PUBLIC_SITE_URL`, edit that variable in Vercel (**Settings → Environment Variables**) and redeploy (**Deployments → ⋯ → Redeploy**) so sitemap, canonical links and sharing previews use the right address.
7. Go back to Render → your API service → **Environment**, set `PUBLIC_BASE_URL` to this final website address, and save. Render restarts the API automatically.

The website forwards `/api/*` and `/uploads/*` to the API, so login cookies work on one address.

### Step 7 — Create your shop on the online site

1. Open `https://<your-website-address>/setup`.
2. Enter your shop name, your name, email, password, and the `SETUP_KEY` value from Step 5.
3. You are logged in as owner. Open **Settings** and fill in tagline, contact phone, WhatsApp number with country code (for example `919829012345`), full address and email.
4. Open **Inventory → Add saree**, upload photos (they now go to Cloudinary), add your details and publish. Use **Feature on the home page** for your best sarees.
5. After your owner account exists, go to Render → API → **Environment**, delete `SETUP_KEY`, and save. Nobody can run setup again anyway, and this keeps the secret out of use.
6. Check the live site on your phone: home page, collection, a saree page, enquiry cart, WhatsApp button, call button and login.

### Step 8 — If you prefer to copy your local data online (optional)

For one or two sarees, do Step 7 instead. To copy the full local database, install PostgreSQL tools on your computer and run `pg_dump` from your local database (port 5433) into the Neon connection string. Online photos must still be uploaded again through the admin app so they go to Cloudinary.

### Step 9 — Tell Google about your website (free, no key)

1. Open **Google Search Console** at https://search.google.com/search-console and sign in with your Google account.
2. Click **Add property** and choose **URL prefix**. Type your full website address, for example `https://sareeflow.vercel.app`.
3. Choose **HTML tag**. Copy only the `content` value from the tag it shows. Add it in Vercel as `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, then redeploy. Go back to Search Console and click **Verify**.
4. In Search Console open **Sitemaps**, type `sitemap.xml`, and click **Submit**. Your sitemap address is `https://<your-website-address>/sitemap.xml`.
5. Open **URL Inspection**, paste your home page address, and click **Request indexing**. Do the same for your collection page and your main sarees.
6. Optional: create a free **Google Business Profile** at https://business.google.com with your shop name, address, phone, photos and opening hours. This helps people find your shop on Google Maps and local search.
7. Optional: Bing Webmaster Tools at https://www.bing.com/webmasters can import your site directly from Search Console.

SEO is already built into the code: page titles, descriptions, canonical links, Open Graph share previews, `robots.txt`, `sitemap.xml`, Store and Product structured data, and a favicon. Just set `NEXT_PUBLIC_SITE_URL` correctly. Google may take a few days to show new pages in search results.

### Notes for online hosting

- Set `COOKIE_SECURE=true` and use the real `https` addresses, otherwise login will not stick.
- Keep `SETUP_KEY` set only until your owner account exists, then clear it on Render.
- Photos uploaded on your computer (local `backend/uploads`) do not move to the cloud. Add Cloudinary and upload photos again from the online admin app.
- Free hosts may sleep or scale to zero when idle; the first visit can take up to a minute. The site still works.
- If you host the website on Render instead of Vercel (allowed by the same free plan steps), add `HOST=0.0.0.0` and `PORT=10000` or leave the port Render gives you; the start script reads both. Vercel does not need them.
- A custom domain is optional and paid; the free `*.vercel.app` and `*.onrender.com` addresses work fine. If you buy a domain, add it in Vercel, then update `NEXT_PUBLIC_SITE_URL` in Vercel and `PUBLIC_BASE_URL` in Render to the new address, and redeploy both.

---

## 5. Features

### Shop manager (`/admin`)

- **Dashboard** (owner): today's revenue and sales, monthly revenue, available and sold pieces, low-stock and out-of-stock counts, 7-day revenue chart, recent sales, low-stock alerts, recently added sarees, quick actions. All numbers come from the database.
- **Inventory**: grid and list views, search by name / SKU / colour / design / fabric / category, filters (stock status, published, fabric, colour, category, design, price range), sorting, pagination. One row per colour variant.
- **Add saree**: photos with real upload progress, cover photo, details, selling price, purchase price (optional), initial quantity, tracking type, publish and feature toggles. **SKU is generated automatically** (for example `SF-BAN-0001`).
- **Saree details**: gallery, specs, colour variants with SKU, price, cost, stock status and per-variant Add / Remove / Adjust stock, edit and delete variant, add colour variant, publish toggle, QR code, archive, recent stock movements.
- **Edit saree**: edits product information, photos (set cover, reorder, delete, add) and variant details. **Editing never changes stock quantities.**
- **Stock management**: Add stock, Remove stock (checked against available stock, never negative), Adjust stock to a counted quantity. Reason is required for removals and adjustments.
- **Stock movement history**: opening stock, additions, removals, sales and adjustments with date, saree, SKU, quantity, balance, reason, reference and staff name. Filters by search, type, period and product.
- **Record sale**: search available sarees, cart with quantity steppers and editable unit price, customer name and phone, channel (STORE / WHATSAPP), split payments (CASH / UPI / CARD / OTHER). Payment total must equal the sale total. The sale, stock deduction, unit updates and stock movements run in **one database transaction** with row locks to prevent overselling. A request id prevents duplicate sales on double submit or retry.
- **Sales history**: search by sale number, customer, phone or SKU; date presets (today, yesterday, last 7 days, this month, last month, custom), channel and payment filters. Sale details page shows items, prices, payments, customer and (for owner / inventory manager) cost and margin.
- **Reports** (owner): sales overview, profit summary with incomplete-cost warning, sales trend chart (daily / weekly / monthly), best-selling sarees, payment breakdown, stock movement summary, all for a chosen date range.
- **Staff** (owner): add staff accounts, assign roles, activate / deactivate (deactivated staff lose access immediately), reset passwords.
- **Settings** (owner): shop name, tagline, phone, WhatsApp number, address, email, low-stock threshold. Currency is INR (₹).
- **QR hang tags** (optional): generate a QR code for a saree, print a single tag or a sheet of bulk tags. Inventory works fully without QR codes.

### Customer website

- **Home**: hero, featured sarees, collections, new arrivals, WhatsApp call-to-action, shop information. All photos come from your published sarees.
- **Collection**: search and filters (colour, fabric, category, design, price), sorting, pagination. Only **published** sarees with available stock are shown.
- **Saree details**: image gallery with full-screen viewer, colour selector, price, availability, fabric, design, description and related sarees. No purchase price or exact stock count is exposed.
- **Enquiry cart**: saved on the device (localStorage), quantity stepper, optional name, then **"Enquire to order on WhatsApp"** opens WhatsApp with a prefilled message (name, colour, SKU, quantity, price, total). A call button is also provided.
- **Contact**: shop address with Google Maps link, phone, WhatsApp, email.

**Stock rule:** adding a saree to the enquiry cart or sending a WhatsApp message does **not** reserve or reduce stock. Only a recorded sale in the shop manager reduces stock.

### SEO (search engines)

All public pages have search-friendly details filled from your shop data:

- **Titles and descriptions** for home, collection, every saree page and contact. They update when you change your shop name, tagline, address or sarees in the shop manager.
- **Canonical links** so Google knows the main address of each page.
- **Sharing previews** (Open Graph and Twitter cards) using your first published saree photo as the default image.
- **`/sitemap.xml`** lists the home page, collection, contact and every published in-stock saree.
- **`/robots.txt`** allows public pages and blocks `/admin`, `/login`, `/setup`, `/enquiry` and `/api/` from search engines.
- **Structured data** (schema.org `Store` for the shop and `Product` with price and availability for each saree), so Google can show rich results.
- **Favicon** (`/icon.svg`) and a `noindex` rule on staff-only pages.
- **Google Search Console verification** is supported with the optional `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` variable.

Set `NEXT_PUBLIC_SITE_URL` to your live website address in Vercel so all these links point to the correct domain. SEO needs no paid service or API key.

---

## 6. Authentication and roles

- Only `/api/auth/setup` can create the first owner, and only while no user exists (optionally protected by `SETUP_KEY`). After that, no public registration exists.
- Staff accounts are created by the owner on the **Staff** page.
- Passwords are hashed with bcrypt. Sessions are random tokens stored hashed in the `Session` table and sent in an HTTP-only, SameSite=Lax cookie (`sf_session`).
- All internal API routes use `requireAuth` and `requireRole` on the server. Frontend navigation hides links, but the backend is the source of truth.
- Login has a simple in-memory throttle (8 failed attempts per email in 15 minutes).
- Purchase prices are removed from API responses for `SALES_STAFF`. Profit reports are `OWNER` only.

| Module | OWNER | INVENTORY_MANAGER | SALES_STAFF |
| --- | --- | --- | --- |
| Dashboard | ✓ | — | — |
| Inventory view | ✓ | ✓ | ✓ |
| Add / edit sarees, photos, variants | ✓ | ✓ | — |
| Stock add / remove / adjust, history | ✓ | ✓ | — |
| Record sale, sales history | ✓ | — | ✓ |
| Purchase prices | ✓ | ✓ | — |
| Reports / profit | ✓ | — | — |
| Staff, settings | ✓ | — | — |

---

## 7. Data model (Prisma)

`backend/prisma/schema.prisma`:

- `User`, `Session` — staff accounts, roles, sessions
- `Product` — a saree design (name, fabric, design, category, description, default selling price, published, featured, archived)
- `ProductVariant` — colour variant of a design: unique **SKU**, colour, selling price, purchase price (nullable), tracking type (`BULK` / `INDIVIDUAL`), quantity
- `ProductImage` — image URL and order (Cloudinary URL or local `/uploads/...`)
- `InventoryUnit` — one row per physical piece for `INDIVIDUAL` variants (`AVAILABLE`, `SOLD`, `REMOVED`)
- `StockMovement` — `OPENING`, `ADDITION`, `REMOVAL`, `SALE`, `ADJUSTMENT` with signed quantity, balance after, reason, reference, user
- `Sale`, `SaleItem` (snapshots of name, SKU, colour, price and purchase price), `SalePayment`
- `Counter` — atomic SKU and sale-number sequences
- `Settings` — shop details and low-stock threshold

Stock status rule: `0` pieces = Out of stock, `1..threshold` = Low stock (default 2), more = Available.

---

## 8. REST API summary

Base URL: `http://127.0.0.1:4000/api`

| Area | Endpoints |
| --- | --- |
| Auth | `GET /auth/status`, `POST /auth/setup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Inventory | `GET /products`, `GET /products/filters`, `GET /products/:id`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` (archive), `POST /products/:id/variants`, `GET /products/:id/qr`, `PATCH /variants/:id`, `DELETE /variants/:id`, `GET /variants/:id` |
| Images | `POST /uploads`, `POST /products/:id/images`, `PATCH /products/:id/images/reorder`, `DELETE /products/:id/images/:imageId` |
| Stock | `GET /stock/movements`, `POST /stock/add`, `POST /stock/remove`, `POST /stock/adjust` |
| Sales | `POST /sales`, `GET /sales`, `GET /sales/:id` |
| Reports (owner) | `GET /reports/dashboard`, `/reports/summary`, `/reports/trends`, `/reports/top-products`, `/reports/payments`, `/reports/profit`, `/reports/stock-movements` |
| Staff (owner) | `GET /staff`, `POST /staff`, `PATCH /staff/:id`, `POST /staff/:id/password` |
| Settings | `GET /settings`, `PUT /settings` (owner) |
| Public catalogue | `GET /public/shop`, `GET /public/filters`, `GET /public/products`, `GET /public/products/:id` |

---

## 9. Image storage

- If `CLOUDINARY_URL` (from https://cloudinary.com/users/register_free) is set in `backend/.env`, uploads go to Cloudinary in the `sareeflow` folder. No code change is needed. This was not tested against a live Cloudinary account in this environment.
- Without Cloudinary settings, images are saved to `backend/uploads/` and served at `/uploads/...`. This is the active mode on your computer.
- Allowed formats: JPG, PNG, WebP. Maximum 6 MB per image, up to 10 images per saree. Image binaries are never stored in PostgreSQL.

---

## 10. Scripts

Root (`package.json`):

```bash
npm run dev:api      # start API (dev)
npm run dev:web      # start website (dev)
npm run build        # build API and website
npm run typecheck    # TypeScript check for both
npm run db:push      # sync Prisma schema to PostgreSQL
npm run db:generate  # generate Prisma client
```

Backend: `npm run dev`, `npm run build`, `npm run start`, `npm run db:push`, `npm run db:generate`.
Frontend: `npm run dev`, `npm run build`, `npm run start`.

---

## 11. Known limits and notes

- The optional 360-degree image viewer is not built.
- No payment gateway, online checkout or delivery booking is included, by design. Orders are confirmed on WhatsApp and recorded as sales by staff.
- Reports cover the shop's normal volumes (hundreds of sarees, thousands of sales). Trend buckets are built in memory from sales in the selected period.
- Currency is INR (₹) only. No GST accounting is included.
- Images uploaded before Cloudinary is configured stay in `backend/uploads`; move them or re-upload if you switch to Cloudinary later.
- The login throttle is in memory, so it resets when the API restarts.
