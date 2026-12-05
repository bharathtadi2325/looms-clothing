# LOOMS — Beyond the ordinary

Next.js 16, React 19, TypeScript, Tailwind 4, Motion, Prisma 6, Supabase (PostgreSQL), Better Auth, Razorpay, Cloudinary, Google Analytics, Fly.io behind Cloudflare.

## Run on your computer
Needs Node 22 and a Supabase project (or any PostgreSQL). Use a separate database for development.

```bash
npm install
cp .env.example .env        # fill DATABASE_URL, DIRECT_URL, BETTER_AUTH_SECRET
npm run build               # also generates the Prisma client
npm run db:deploy           # creates the tables
npm run db:seed             # SAMPLE product and placeholder stock
npm run dev                 # http://localhost:3000
```

Admin: register on the site, then `npm run make-admin -- you@example.com`, then open `/admin`.
Stock tests (development database only): `npm run test:stock`.

## Folders
```
prisma/            schema, migration, sample seed
public/brand/      logo files (replace to change the logo everywhere)
src/app/           pages, admin, API routes
src/actions/       server actions (shop, admin)
src/components/    interface components
src/lib/           database, auth, inventory and orders, payments, settings
scripts/           make-admin, stock tests
```

## Inventory rules
- Stock is held per size and colour. Database constraints block negative or excess stock.
- Online orders reserve stock for 20 minutes and become sales only after a verified payment.
- Cash on delivery deducts stock when the order is placed.
- Cancelling a paid or COD order returns stock only if the admin ticks the box. Limited pieces need explicit authorisation to restock.

## Go live
1. **Supabase:** create a project near India; copy both connection strings.
2. **Fly.io:** `fly launch --no-deploy` (keep this `fly.toml`), then `fly secrets set NAME=value ...` for every variable in `.env.example` that you use, then `fly deploy`. Keep one machine (`fly scale count 1`) while rate limiting is in memory. Set `SITE_URL` and `BETTER_AUTH_URL` to your https domain.
3. **Cloudflare:** point your domain at Fly (`fly certs add yourdomain.com`), SSL mode "Full (strict)". Do not cache HTML.
4. **Razorpay:** start with test keys. Add a webhook to `/api/webhooks/razorpay` for `payment.captured` and `payment.failed`, with your webhook secret. Remove `PAYMENT_DEMO`.
5. **Cloudinary and Resend:** add keys for image uploads and email.
6. **Google Analytics:** set `GA_ID`. In the data stream, turn OFF Enhanced measurement, so private order links are not collected automatically.
7. Replace all sample products, images and bracketed text. Never run the sample seed on the live database.

## Before taking real orders
- Test a full payment, failure and refund with Razorpay test keys. This has not been done yet.
- Have your policies reviewed, and check tax/GST obligations. The site does not calculate tax or issue invoices.
- Confirm you have rights to every graphic you sell, including car designs.

## Not built yet
- Shipping carrier integration (tracking is entered by hand).
- Email verification on sign-up, and newsletter sending (addresses are only collected).
- Editing or removing categories, collections, colours and sizes; reordering images; editing address entries.
- Multiple homepage banners or campaign slots (campaign images come from the newest product).
- Custom cursor effects, 3D and WebGL.
- Content Security Policy, pagination, error monitoring.
- Guest bags are tied to the browser and do not merge between devices.
