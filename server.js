require("dotenv").config();

const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || "local-development-secret-change-me";
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data", "store.sqlite");
const publicDir = path.join(__dirname, "public");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
);
app.use(express.static(publicDir));

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Processing',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  const count = db.prepare("SELECT COUNT(*) AS count FROM products").get().count;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO products (name, category, description, price, image, stock, featured)
      VALUES (@name, @category, @description, @price, @image, @stock, @featured)
    `);

    const products = [
      {
        name: "Aurora Wireless Headphones",
        category: "Audio",
        description: "Comfortable over-ear headphones with rich bass, crisp calls, and 32 hours of battery life.",
        price: 79.99,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
        stock: 24,
        featured: 1
      },
      {
        name: "Luma Smart Watch",
        category: "Wearables",
        description: "Track workouts, notifications, sleep, and heart rate with a bright always-on display.",
        price: 129.5,
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
        stock: 18,
        featured: 1
      },
      {
        name: "DeskGlow LED Lamp",
        category: "Home Office",
        description: "A minimal desk lamp with warm-to-cool dimming, USB-C charging, and a stable metal base.",
        price: 42.0,
        image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
        stock: 35,
        featured: 0
      },
      {
        name: "Everyday Canvas Backpack",
        category: "Bags",
        description: "Durable water-resistant backpack with a laptop sleeve, quick pocket, and soft shoulder straps.",
        price: 58.75,
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
        stock: 30,
        featured: 1
      },
      {
        name: "BrewMate Travel Mug",
        category: "Kitchen",
        description: "Leak-resistant stainless steel mug that keeps drinks hot for 8 hours or cold for 18 hours.",
        price: 24.99,
        image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80",
        stock: 50,
        featured: 0
      },
      {
        name: "Pulse Portable Speaker",
        category: "Audio",
        description: "Compact waterproof Bluetooth speaker with punchy sound and all-day battery life.",
        price: 64.25,
        image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80",
        stock: 21,
        featured: 0
      }
    ];

    const seed = db.transaction(() => products.forEach((product) => insert.run(product)));
    seed();
  }
}

initDatabase();

function getUserFromSession(req) {
  if (!req.session.userId) return null;
  return db
    .prepare("SELECT id, name, email, created_at FROM users WHERE id = ?")
    .get(req.session.userId);
}

function requireAuth(req, res, next) {
  const user = getUserFromSession(req);
  if (!user) {
    return res.status(401).json({ message: "Please log in to continue." });
  }
  req.user = user;
  return next();
}

function validateCartItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "Your cart is empty.";
  }

  for (const item of items) {
    if (!Number.isInteger(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1) {
      return "Cart contains an invalid product or quantity.";
    }
  }

  return null;
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/products", (req, res) => {
  const products = db
    .prepare("SELECT id, name, category, description, price, image, stock, featured FROM products ORDER BY featured DESC, id ASC")
    .all();
  res.json(products);
});

app.get("/api/products/:id", (req, res) => {
  const product = db
    .prepare("SELECT id, name, category, description, price, image, stock, featured FROM products WHERE id = ?")
    .get(Number(req.params.id));

  if (!product) {
    return res.status(404).json({ message: "Product not found." });
  }

  return res.json(product);
});

app.get("/api/auth/me", (req, res) => {
  res.json({ user: getUserFromSession(req) });
});

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (name.length < 2) {
    return res.status(400).json({ message: "Name must be at least 2 characters." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = db
      .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
      .run(name, email, passwordHash);
    req.session.userId = result.lastInsertRowid;
    return res.status(201).json({ user: getUserFromSession(req), message: "Account created successfully." });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    console.error(error);
    return res.status(500).json({ message: "Could not create account." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  req.session.userId = user.id;
  return res.json({
    user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
    message: "Logged in successfully."
  });
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out successfully." });
  });
});

app.post("/api/orders", requireAuth, (req, res) => {
  const items = req.body.items || [];
  const customerName = String(req.body.customerName || "").trim();
  const address = String(req.body.address || "").trim();
  const phone = String(req.body.phone || "").trim();
  const cartError = validateCartItems(items);

  if (cartError) return res.status(400).json({ message: cartError });
  if (customerName.length < 2 || address.length < 8 || phone.length < 7) {
    return res.status(400).json({ message: "Please enter a valid name, address, and phone number." });
  }

  try {
    const orderId = db.transaction(() => {
      const detailedItems = items.map((item) => {
        const product = db
          .prepare("SELECT id, name, price, stock FROM products WHERE id = ?")
          .get(item.productId);
        if (!product) throw new Error("A product in your cart no longer exists.");
        if (product.stock < item.quantity) {
          throw new Error(`${product.name} has only ${product.stock} item(s) left.`);
        }
        return { ...item, product };
      });

      const total = detailedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const order = db
        .prepare("INSERT INTO orders (user_id, customer_name, address, phone, total) VALUES (?, ?, ?, ?, ?)")
        .run(req.user.id, customerName, address, phone, total);

      const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
      const updateStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");

      for (const item of detailedItems) {
        insertItem.run(order.lastInsertRowid, item.product.id, item.quantity, item.product.price);
        updateStock.run(item.quantity, item.product.id);
      }

      return order.lastInsertRowid;
    })();

    return res.status(201).json({ orderId, message: "Order placed successfully." });
  } catch (error) {
    return res.status(400).json({ message: error.message || "Could not place order." });
  }
});

app.get("/api/orders", requireAuth, (req, res) => {
  const orders = db
    .prepare("SELECT id, total, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.user.id);

  const getItems = db.prepare(`
    SELECT p.name, oi.quantity, oi.price
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
  `);

  res.json(orders.map((order) => ({ ...order, items: getItems.all(order.id) })));
});

app.get("*", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bloom Basket store running on http://localhost:${PORT}`);
  });
}

module.exports = app;
