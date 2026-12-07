# SKRM India — Express Backend

Standalone backend for the SKRM India rice export website. It handles ALL API logic
(auth, products, categories, blogs, enquiries, sidebar, navigation, media) directly —
there are no Next.js API routes anymore.

## Stack

- Node.js + Express
- MongoDB (MongoDB Atlas — same DB used by the Next.js app)
- JWT (HS256, `jsonwebtoken`) for admin auth
- bcryptjs for password hashing
- multer for media uploads (files saved into `server/uploads`, served via `/api/uploads`)
- nodemailer for enquiry / reply emails

## Folder structure

```
server/
  server.js                 # Express entry point
  src/
    db.js                   # dotenv + mongoose connection
    auth.js                 # JWT helpers + requireAdmin middleware
    email.js                # nodemailer helpers
    utils.js                # slugify, normalize*, pagination, plain, isValidId
    models/                 # Mongoose models (one file per model + index.js barrel)
      Admin.js
      ProductCategory.js
      Product.js
      BlogCategory.js
      Blog.js
      Enquiry.js
      Media.js
      SidebarBlock.js
      index.js
    controllers/            # Request handlers (one file per domain)
      authController.js
      productsController.js
      productCategoriesController.js
      blogsController.js
      enquiriesController.js
      sidebarController.js
      navigationController.js
      mediaController.js
    routes/                 # Route wiring (thin — handlers come from controllers)
      index.js              # Aggregates all route files
      authRoutes.js
      productsRoutes.js
      productCategoriesRoutes.js
      blogsRoutes.js
      enquiriesRoutes.js
      sidebarRoutes.js
      navigationRoutes.js
      mediaRoutes.js
  scripts/
    importProducts.js       # DOCX (product data.docx) -> MongoDB importer
```

## Run

```bash
npm install
npm start        # http://localhost:5000/api/health
npm run dev      # nodemon
npm run import:products          # import / refresh products from DOCX
npm run import:products:dry      # dry-run: parse DOCX, show payload without saving
```

## Environment variables

Copy `.env.example` to `.env` and fill in:

- `PORT` (default 5000)
- `MONGODB_URI` (MongoDB Atlas connection string)
- `JWT_SECRET`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SEED_SECRET` (for admin seeding)
- `CORS_ORIGIN` (default `http://localhost:3000`)
- `EMAIL_*` / SMTP settings (enquiry emails)

`server/.env` is the **single source of truth** for the backend. It does NOT read the Next.js frontend env file — backend values live only in `server/.env` (see `server/.env.example`).

## API overview

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | /api/health | public | Health check |
| POST | /api/admin/login | public | Admin login (sets httpOnly cookie) |
| POST | /api/admin/logout | public | Logout |
| GET | /api/admin/me | admin | Current admin |
| POST | /api/admin/seed | public | Create admin (body: `{ secret }`) |
| GET | /api/products | public | Paginated products (search/category) |
| GET | /api/products/:slug | public | Single product + sub-products |
| GET | /api/categories | public | Category-wise product list |
| GET | /api/admin/products | admin | Paginated admin product list |
| POST | /api/admin/products | admin | Create product |
| GET | /api/admin/products/:id | admin | Get product by id |
| PUT | /api/admin/products/:id | admin | Update product |
| DELETE | /api/admin/products/:id | admin | Delete product |
| GET | /api/admin/product-categories | admin | List categories (with product counts) |
| POST | /api/admin/product-categories | admin | Create category |
| GET | /api/admin/product-categories/:id | admin | Get category |
| PUT | /api/admin/product-categories/:id | admin | Update category |
| DELETE | /api/admin/product-categories/:id | admin | Delete category |
| GET | /api/blogs | public | Published blogs |
| GET | /api/blogs/:slug | public | Blog by slug (+ views increment) |
| GET | /api/admin/blogs | admin | List blogs (search/publish filter) |
| POST | /api/admin/blogs | admin | Create blog |
| GET | /api/admin/blogs/:id | admin | Get blog |
| PUT | /api/admin/blogs/:id | admin | Update blog |
| DELETE | /api/admin/blogs/:id | admin | Delete blog |
| GET | /api/admin/blog-categories | admin | List blog categories |
| POST | /api/admin/blog-categories | admin | Create blog category |
| GET | /api/admin/blog-categories/:id | admin | Get blog category |
| PUT | /api/admin/blog-categories/:id | admin | Update blog category |
| DELETE | /api/admin/blog-categories/:id | admin | Delete blog category |
| POST | /api/enquiries | public | Submit enquiry (stores + emails) |
| GET | /api/enquiries | admin | List enquiries |
| GET | /api/enquiries/:id | admin | Get enquiry |
| PUT | /api/enquiries/:id | admin | Update status/reply |
| DELETE | /api/enquiries/:id | admin | Delete enquiry |
| GET | /api/sidebar | public | Public sidebar blocks |
| GET | /api/admin/sidebar | admin | List sidebar blocks |
| POST | /api/admin/sidebar | admin | Create sidebar block |
| GET | /api/admin/sidebar/:id | admin | Get sidebar block |
| PUT /api/admin/sidebar/:id | admin | Update sidebar block |
| DELETE /api/admin/sidebar/:id | admin | Delete sidebar block |
| GET | /api/navigation | public | Header mega-menu |
| GET | /api/admin/media | admin | List uploaded media |
| POST /api/admin/media | admin | Upload image (multipart `image`) |
