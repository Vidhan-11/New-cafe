require("dotenv").config();

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const session = require("express-session");
const helmet = require("helmet");
const seedData = require("./seed-data");

const app = express();
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "0.0.0.0";
const isProduction = process.env.NODE_ENV === "production";
const adminUsername = process.env.ADMIN_USERNAME || "admin";
const adminPassword = process.env.ADMIN_PASSWORD || "";
const sessionSecret = process.env.SESSION_SECRET || "";
const clientDirectory = path.join(__dirname, "..", "client-side");
const databasePath = process.env.DB_PATH || path.join(__dirname, "data", "cafe.sqlite");
const databaseDirectory = path.dirname(databasePath);

if (adminPassword.length < 12) {
  throw new Error("Set ADMIN_PASSWORD to a unique password with at least 12 characters.");
}
if (sessionSecret.length < 32) {
  throw new Error("Set SESSION_SECRET to a random value with at least 32 characters.");
}

fs.mkdirSync(databaseDirectory, { recursive: true });
const database = new Database(databasePath);
database.pragma("journal_mode = WAL");
database.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price INTEGER NOT NOT CHECK (price > 0),
    category TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1))
  );
  CREATE TABLE IF NOT EXISTS gallery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_url TEXT NOT NULL,
    alt_text TEXT NOT NULL,
    caption TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS offers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    offer_label TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
  );
  CREATE TABLE IF NOT EXISTS admin_sessions (
    sid TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const seedProducts = database.prepare(`
  INSERT INTO products (name, description, price, category, image_url, featured)
  VALUES (@name, @description, @price, @category, @image_url, @featured)
`);
const seedGallery = database.prepare(`
  INSERT INTO gallery (image_url, alt_text, caption)
  VALUES (@image_url, @alt_text, @caption)
`);
const seedContent = database.transaction(() => {
  const seeded = database.prepare("SELECT value FROM app_meta WHERE key = 'initial_content_seeded'").get();
  if (seeded) return;
  if (database.prepare("SELECT COUNT(*) AS count FROM products").get().count === 0) {
    seedData.products.forEach((product) => seedProducts.run({
      ...product,
      featured: product.featured ? 1 : 0
    }));
  }
  if (database.prepare("SELECT COUNT(*) AS count FROM gallery").get().count === 0) {
    seedData.gallery.forEach((item) => seedGallery.run(item));
  }
  database.prepare("INSERT INTO app_meta (key, value) VALUES ('initial_content_seeded', 'true')").run();
});
seedContent();

class SQLiteSessionStore extends session.Store {
  constructor(db) {
    super();
    this.database = db;
    this.readSession = db.prepare("SELECT data FROM admin_sessions WHERE sid = ? AND expires_at > ?");
    this.writeSession = db.prepare(`
      INSERT INTO admin_sessions (sid, data, expires_at) VALUES (?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at
    `);
    this.deleteSession = db.prepare("DELETE FROM admin_sessions WHERE sid = ?");
    this.expireSessions = db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?");
    this.cleanupTimer = setInterval(() => {
      try {
        this.expireSessions.run(Date.now());
      } catch (error) {
        console.error("Could not clean expired admin sessions.", error);
      }
    }, 15 * 60 * 1000);
    this.cleanupTimer.unref();
  }

  get(sessionId, callback) {
    try {
      const row = this.readSession.get(sessionId, Date.now());
      callback(null, row ? JSON.parse(row.data) : null);
    } catch (error) {
      callback(error);
    }
  }

  set(sessionId, sessionData, callback) {
    try {
      const expiresAt = sessionData.cookie && sessionData.cookie.expires
        ? new Date(sessionData.cookie.expires).getTime()
        : Date.now() + (sessionData.cookie && sessionData.cookie.maxAge || 4 * 60 * 60 * 1000);
      this.writeSession.run(sessionId, JSON.stringify(sessionData), expiresAt);
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
      else throw error;
    }
  }

  touch(sessionId, sessionData, callback) {
    this.set(sessionId, sessionData, callback);
  }

  destroy(sessionId, callback) {
    try {
      this.deleteSession.run(sessionId);
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
      else throw error;
    }
  }
}

const safeEqual = (first, second) => {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);
  return firstBuffer.length === secondBuffer.length && crypto.timingSafeEqual(firstBuffer, secondBuffer);
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please wait and try again." }
});

app.disable("x-powered-by");
if (isProduction) app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "https:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      formAction: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "64kb" }));
app.use(session({
  name: "brew-haven-admin",
  secret: sessionSecret,
  store: new SQLiteSessionStore(database),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    maxAge: 4 * 60 * 60 * 1000
  }
}));
app.use("/api", (_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

const requireAdmin = (request, response, next) => {
  if (!request.session.isAdmin) {
    return response.status(401).json({ error: "Log in to manage cafe content." });
  }

  if (request.method !== "GET") {
    const expectedToken = request.session.csrfToken || "";
    const suppliedToken = request.get("x-csrf-token") || "";
    if (!expectedToken || !suppliedToken || !safeEqual(expectedToken, suppliedToken)) {
      return response.status(403).json({ error: "Your session token is missing or expired. Log in again." });
    }
  }
  next();
};

app.post("/api/admin/login", loginLimiter, (request, response, next) => {
  const username = typeof request.body.username === "string" ? request.body.username : "";
  const password = typeof request.body.password === "string" ? request.body.password : "";
  if (!safeEqual(username, adminUsername) || !safeEqual(password, adminPassword)) {
    return response.status(401).json({ error: "The username or password is incorrect." });
  }

  request.session.regenerate((error) => {
    if (error) return next(error);
    request.session.isAdmin = true;
    request.session.csrfToken = crypto.randomBytes(32).toString("hex");
    request.session.save((saveError) => {
      if (saveError) return next(saveError);
      response.json({ authenticated: true, csrfToken: request.session.csrfToken });
    });
  });
});

app.get("/api/admin/session", (request, response) => {
  response.json({
    authenticated: Boolean(request.session.isAdmin),
    csrfToken: request.session.isAdmin ? request.session.csrfToken : ""
  });
});

app.post("/api/admin/logout", requireAdmin, (request, response) => {
  request.session.destroy((error) => {
    if (error) throw error;
    response.clearCookie("brew-haven-admin", { httpOnly: true, sameSite: "strict", secure: isProduction });
    response.status(204).end();
  });
});

app.get("/api/products", (_request, response) => {
  response.json(database.prepare("SELECT * FROM products ORDER BY id").all().map((item) => ({
    ...item,
    featured: Boolean(item.featured)
  })));
});

app.get("/api/gallery", (_request, response) => {
  response.json(database.prepare("SELECT * FROM gallery ORDER BY id").all());
});

app.get("/api/offers", (_request, response) => {
  const today = new Date().toISOString().slice(0, 10);
  response.json(database.prepare(`
    SELECT * FROM offers
    WHERE active = 1 AND (start_date IS NULL OR start_date <= ?)
      AND (end_date IS NULL OR end_date >= ?)
    ORDER BY id
  `).all(today, today).map((offer) => ({ ...offer, active: Boolean(offer.active) })));
});

class ValidationError extends Error {}

const requireObject = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("Send a valid form object.");
  }
};

const cleanText = (body, key, label, maxLength, required = true) => {
  const value = typeof body[key] === "string" ? body[key].trim() : "";
  if (required && !value) throw new ValidationError(`${label} is required.`);
  if (value.length > maxLength) throw new ValidationError(`${label} must be ${maxLength} characters or fewer.`);
  return value;
};

const cleanImageUrl = (value, label, required) => {
  if (!value && !required) return "";
  if (!value) throw new ValidationError(`${label} is required.`);
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" && parsed.hostname) return parsed.href;
  } catch (_error) {
    throw new ValidationError(`${label} must be an HTTPS image URL or a site-relative path.`);
  }
  throw new ValidationError(`${label} must be an HTTPS image URL or a site-relative path.`);
};

const cleanPrice = (value) => {
  const price = Number(value);
  if (!Number.isInteger(price) || price < 1 || price > 1000000) {
    throw new ValidationError("Price must be a whole number between ₹1 and ₹1,000,000.");
  }
  return price;
};

const cleanDate = (value, label) => {
  if (value === "" || value === null || value === undefined) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ValidationError(`${label} must be a valid date.`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new ValidationError(`${label} must be a valid date.`);
  }
  return value;
};

const resources = {
  products: {
    table: "products",
    fields: ["name", "description", "price", "category", "image_url", "featured"],
    select: database.prepare("SELECT * FROM products WHERE id = ?"),
    validate(body) {
      requireObject(body);
      const category = cleanText(body, "category", "Category", 20);
      if (!["coffee", "dessert", "bakery", "meal", "cold"].includes(category)) {
        throw new ValidationError("Choose a valid product category.");
      }
      return {
        name: cleanText(body, "name", "Product name", 80),
        description: cleanText(body, "description", "Description", 300, false),
        price: cleanPrice(body.price),
        category,
        image_url: cleanImageUrl(cleanText(body, "image_url", "Image URL", 500, false), "Image URL", false),
        featured: body.featured === true || body.featured === "true" ? 1 : 0
      };
    },
    normalize(item) {
      return { ...item, featured: Boolean(item.featured) };
    }
  },
  gallery: {
    table: "gallery",
    fields: ["image_url", "alt_text", "caption"],
    select: database.prepare("SELECT * FROM gallery WHERE id = ?"),
    validate(body) {
      requireObject(body);
      return {
        image_url: cleanImageUrl(cleanText(body, "image_url", "Image URL", 500), "Image URL", true),
        alt_text: cleanText(body, "alt_text", "Image description", 180),
        caption: cleanText(body, "caption", "Caption", 120)
      };
    }
  },
  offers: {
    table: "offers",
    fields: ["title", "description", "offer_label", "start_date", "end_date", "active"],
    select: database.prepare("SELECT * FROM offers WHERE id = ?"),
    validate(body) {
      requireObject(body);
      const startDate = cleanDate(body.start_date, "Start date");
      const endDate = cleanDate(body.end_date, "End date");
      if (startDate && endDate && startDate > endDate) {
        throw new ValidationError("End date must be on or after the start date.");
      }
      return {
        title: cleanText(body, "title", "Offer title", 80),
        description: cleanText(body, "description", "Description", 300),
        offer_label: cleanText(body, "offer_label", "Offer label", 40),
        start_date: startDate,
        end_date: endDate,
        active: body.active === false || body.active === "false" ? 0 : 1
      };
    },
    normalize(item) {
      return { ...item, active: Boolean(item.active) };
    }
  }
};

const runResourceMutation = (resource, operation) => (request, response, next) => {
  try {
    const config = resources[resource];
    if (operation === "delete") {
      const id = Number(request.params.id);
      if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: "Invalid item ID." });
      const result = database.prepare(`DELETE FROM ${config.table} WHERE id = ?`).run(id);
      if (!result.changes) return response.status(404).json({ error: "Item not found." });
      return response.status(204).end();
    }

    const values = config.validate(request.body);
    if (operation === "create") {
      const columns = config.fields.join(", ");
      const placeholders = config.fields.map((field) => `@${field}`).join(", ");
      const result = database.prepare(`INSERT INTO ${config.table} (${columns}) VALUES (${placeholders})`).run(values);
      return response.status(201).json(config.normalize(config.select.get(result.lastInsertRowid) || {}));
    }

    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: "Invalid item ID." });
    const assignments = config.fields.map((field) => `${field} = @${field}`).join(", ");
    const result = database.prepare(`UPDATE ${config.table} SET ${assignments} WHERE id = @id`).run({ ...values, id });
    if (!result.changes) return response.status(404).json({ error: "Item not found." });
    return response.json(config.normalize(config.select.get(id)));
  } catch (error) {
    if (error instanceof ValidationError) return response.status(400).json({ error: error.message });
    next(error);
  }
};

Object.keys(resources).forEach((resource) => {
  const route = `/api/admin/${resource}`;
  app.get(route, requireAdmin, (request, response) => {
    const config = resources[resource];
    const items = database.prepare(`SELECT * FROM ${config.table} ORDER BY id`).all();
    response.json(config.normalize ? items.map((item) => config.normalize(item)) : items);
  });
  app.post(route, requireAdmin, runResourceMutation(resource, "create"));
  app.put(`${route}/:id`, requireAdmin, runResourceMutation(resource, "update"));
  app.delete(`${route}/:id`, requireAdmin, runResourceMutation(resource, "delete"));
});

app.get("/admin", (_request, response) => {
  response.sendFile(path.join(__dirname, "admin", "index.html"));
});
app.use("/admin-assets", express.static(path.join(__dirname, "admin"), { index: false }));
app.use(express.static(clientDirectory, { extensions: ["html"] }));

app.use((request, response) => {
  if (request.path.startsWith("/api/")) {
    return response.status(404).json({ error: "API endpoint not found." });
  }
  response.status(404).sendFile(path.join(clientDirectory, "index.html"));
});

app.use((error, _request, response, next) => {
  console.error("Cafe server request failed.", error);
  if (response.headersSent) return next(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  response.status(status).json({
    error: status === 500 ? "The server could not complete the request." : "The request could not be processed."
  });
});

app.listen(port, host, () => {
  console.log(`Brew Haven Cafe is running at http://${host}:${port}`);
});
