const express = require("express");
const crypto = require("node:crypto");
const { createClient } = require("@libsql/client");

const app = express();
app.set("trust proxy", 1); // online, visitors reach us through the host's proxy
app.use(express.json());
app.use(express.static("public"));

const categories = ["Food", "Travel", "Shopping", "Bills", "Study", "Health", "Fun", "Other"];
const SESSION_DAYS = 30;

// ---------- Database ----------

// Online, the address and key come from the host's settings.
// On your laptop those are missing, so it uses the spendsmart.db file as before
const online = Boolean(process.env.TURSO_DATABASE_URL);
const db = createClient({
  url: process.env.TURSO_DATABASE_URL || "file:spendsmart.db",
  authToken: process.env.TURSO_AUTH_TOKEN
});

// Three short helpers. An online database takes a moment to answer, so we "await" it
async function all(sql, ...args) {
  return (await db.execute({ sql, args })).rows;
}
async function one(sql, ...args) {
  return (await all(sql, ...args))[0];
}
async function run(sql, ...args) {
  return db.execute({ sql, args });
}

async function prepareDatabase() {
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY,
      note TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL DEFAULT 'Other',
      date TEXT NOT NULL DEFAULT '',
      user_id INTEGER
    )`,
    `CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      target REAL NOT NULL,
      saved REAL NOT NULL DEFAULT 0,
      user_id INTEGER
    )`,
    `CREATE TABLE IF NOT EXISTS budgets (
      user_id INTEGER,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      PRIMARY KEY (user_id, category)
    )`
  ];
  for (const table of tables) await run(table);
}

// ---------- Passwords and sessions ----------

// Turn a password into a hash. A hash cannot be turned back into the password
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Log someone in: remember them in the database and give the browser a cookie
async function startSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const length = SESSION_DAYS * 24 * 60 * 60 * 1000;
  await run("DELETE FROM sessions WHERE expires < ?", Date.now());
  await run("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)",
    hashToken(token), userId, Date.now() + length);
  res.cookie("session", token, { httpOnly: true, sameSite: "lax", secure: req.secure, maxAge: length });
}

// Find the session token inside the cookies the browser sent
function readToken(req) {
  const cookies = (req.headers.cookie || "").split("; ");
  const found = cookies.find((c) => c.startsWith("session="));
  return found ? found.slice("session=".length) : "";
}

// ---------- Sign up, log in, log out ----------

app.post("/api/signup", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
    return res.status(400).json({ error: "Use 3 to 30 letters, numbers or _ for the username" });
  }
  if (password.length < 8 || password.length > 200) {
    return res.status(400).json({ error: "Use at least 8 characters for the password" });
  }
  if (await one("SELECT id FROM users WHERE username = ?", username)) {
    return res.status(400).json({ error: "That username is taken" });
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt).toString("hex");
  const result = await run("INSERT INTO users (username, salt, password_hash) VALUES (?, ?, ?)",
    username, salt, hash);
  const userId = Number(result.lastInsertRowid);

  await startSession(req, res, userId);
  res.status(201).json({ ok: true });
});

// LIMIT: allow only 5 wrong passwords for each username, then make them wait
const MAX_TRIES = 5;
const tries = new Map();
setInterval(() => tries.clear(), 15 * 60 * 1000); // start fresh every 15 minutes

app.use("/api/login", (req, res, next) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const count = tries.get(username) || 0;

  if (count >= MAX_TRIES) {
    return res.status(429).json({ error: "Too many wrong tries. Wait 15 minutes and try again" });
  }

  tries.set(username, count + 1);
  res.on("finish", () => {
    if (res.statusCode === 200) tries.delete(username); // correct password, so reset
  });
  next();
});

app.post("/api/login", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "").slice(0, 200);
  const user = await one("SELECT * FROM users WHERE username = ?", username);

  // Hash what was typed and compare it with the saved hash
  const correct = user && crypto.timingSafeEqual(
    hashPassword(password, user.salt),
    Buffer.from(user.password_hash, "hex")
  );
  if (!correct) {
    return res.status(401).json({ error: "Wrong username or password" });
  }

  await startSession(req, res, user.id);
  res.json({ ok: true });
});

app.post("/api/logout", async (req, res) => {
  await run("DELETE FROM sessions WHERE token_hash = ?", hashToken(readToken(req)));
  res.clearCookie("session");
  res.json({ ok: true });
});

// THE GUARD: every /api address below this line needs a logged-in user
app.use("/api", async (req, res, next) => {
  const session = await one("SELECT * FROM sessions WHERE token_hash = ? AND expires > ?",
    hashToken(readToken(req)), Date.now());
  if (!session) {
    return res.status(401).json({ error: "Please log in" });
  }
  req.userId = session.user_id;
  next();
});

app.get("/api/me", async (req, res) => {
  res.json(await one("SELECT username FROM users WHERE id = ?", req.userId));
});

// ---------- Expenses ----------

app.get("/api/expenses", async (req, res) => {
  res.json(await all("SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC, id DESC", req.userId));
});

app.post("/api/expenses", async (req, res) => {
  const note = String(req.body.note || "").trim();
  const amount = Number(req.body.amount);
  const category = req.body.category;
  const date = String(req.body.date || "");

  if (!note || !(amount > 0)) {
    return res.status(400).json({ error: "Enter a note and an amount above 0" });
  }
  if (!categories.includes(category)) {
    return res.status(400).json({ error: "Choose a category" });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: "Choose a date" });
  }

  await run("INSERT INTO expenses (note, amount, category, date, user_id) VALUES (?, ?, ?, ?, ?)", note, amount, category, date, req.userId);
  res.status(201).json({ ok: true });
});

app.delete("/api/expenses/:id", async (req, res) => {
  const result = await run("DELETE FROM expenses WHERE id = ? AND user_id = ?", Number(req.params.id), req.userId);
  if (result.rowsAffected === 0) {
    return res.status(404).json({ error: "Expense not found" });
  }
  res.json({ ok: true });
});

// ---------- Budgets ----------

app.get("/api/budgets", async (req, res) => {
  res.json(await all("SELECT category, amount FROM budgets WHERE user_id = ?", req.userId));
});

app.put("/api/budgets/:category", async (req, res) => {
  const category = req.params.category;
  const amount = Number(req.body.amount);

  if (!categories.includes(category) || !(amount > 0)) {
    return res.status(400).json({ error: "Enter a budget above 0" });
  }

  await run("INSERT OR REPLACE INTO budgets (user_id, category, amount) VALUES (?, ?, ?)", req.userId, category, amount);
  res.json({ ok: true });
});

// ---------- Goals ----------

app.get("/api/goals", async (req, res) => {
  res.json(await all("SELECT * FROM goals WHERE user_id = ?", req.userId));
});

app.post("/api/goals", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const target = Number(req.body.target);

  if (!name || !(target > 0)) {
    return res.status(400).json({ error: "Enter a goal name and a target above 0" });
  }

  await run("INSERT INTO goals (name, target, user_id) VALUES (?, ?, ?)", name, target, req.userId);
  res.status(201).json({ ok: true });
});

app.put("/api/goals/:id", async (req, res) => {
  const amount = Number(req.body.amount);
  if (!(amount > 0)) {
    return res.status(400).json({ error: "Enter an amount above 0" });
  }

  const result = await run("UPDATE goals SET saved = saved + ? WHERE id = ? AND user_id = ?", amount, Number(req.params.id), req.userId);
  if (result.rowsAffected === 0) {
    return res.status(404).json({ error: "Goal not found" });
  }
  res.json({ ok: true });
});

app.delete("/api/goals/:id", async (req, res) => {
  const result = await run("DELETE FROM goals WHERE id = ? AND user_id = ?", Number(req.params.id), req.userId);
  if (result.rowsAffected === 0) {
    return res.status(404).json({ error: "Goal not found" });
  }
  res.json({ ok: true });
});

// ---------- Start ----------

// If something unexpected breaks, note it here and tell the page politely
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: "Something went wrong. Please try again" });
});

const PORT = process.env.PORT || 3000; // the host chooses the port when online

prepareDatabase().then(() => {
  app.listen(PORT, () => {
    console.log("SpendSmart is running at http://localhost:" + PORT);
    console.log("Database: " + (online ? "online" : "spendsmart.db on this computer"));
  });
});
