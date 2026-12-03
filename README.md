# Brew Haven Cafe

The website is organized into a client-side app and a Node.js server with a protected content manager. The server stores products, gallery entries, and offers in SQLite and serves the client app and its API from the same origin.

## Run locally

Install Node.js 20 or later, then run these PowerShell commands from the project root:

```powershell
Set-Location server-side
Copy-Item .env.example .env
```

Edit `server-side/.env` and set a unique admin password of at least 12 characters and a random session secret of at least 32 characters. Then install and start the server:

```powershell
npm install
npm start
```

Open `http://localhost:3000` for the website and `http://localhost:3000/admin` to sign in and manage content. The username and password are the `ADMIN_USERNAME` and `ADMIN_PASSWORD` values in `server-side/.env`.

The SQLite database is created at `server-side/data/cafe.sqlite` on first start. The initial menu and gallery are seeded into an empty database. Once saved, changes are kept in SQLite across restarts.

## Content manager

- **Products:** add, edit, or delete menu items; update their description, price, category, image URL, and home-page feature status.
- **Gallery:** add, edit, or remove image URLs, accessible descriptions, and captions.
- **Offers:** add, edit, or remove promotions, set an optional date range, and show or hide each offer. Active offers appear on the home page.

Product categories are coffee, dessert, bakery, sandwiches/meals, and cold beverages. Images are entered as HTTPS URLs or site-relative paths; image files are not uploaded by the dashboard.

## Project structure

```text
.
|-- client-side/
|   |-- index.html
|   |-- menu.html
|   |-- about.html
|   |-- gallery.html
|   |-- contact.html
|   |-- cafe-project-link.html
|   |-- script.js
|   `-- style.css
|-- server-side/
|   |-- admin/
|   |-- data/              (created at runtime; SQLite database)
|   |-- .env.example
|   |-- package.json
|   |-- seed-data.js
|   `-- server.js
`-- README.md
```

## Security and deployment

Admin sign-in uses an HTTP-only, same-site session cookie, CSRF tokens for changes, and rate-limited login attempts. Keep `server-side/.env` private and do not use the example credentials as production secrets. Set `NODE_ENV=production` and serve the app over HTTPS in production; production cookies require HTTPS.

The contact form and order flow prepare WhatsApp messages for +91 93364 26624; the visitor must review and send each message in WhatsApp. The cafe guide uses the saved menu and published opening hours, not a live AI service or live crowd data.
