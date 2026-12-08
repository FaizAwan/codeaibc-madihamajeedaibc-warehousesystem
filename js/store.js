// Tiny localStorage "database" shared by every page.
// The whole database is one JSON object saved under a single key.
const DB_KEY = "stockwise_db";

// Default data used the first time the app runs.
// Demo accounts are seeded here so both roles can be tested immediately.
// NOTE (known limitation): passwords are stored in plain text because this
// project has no server. Never do this in a real production system.
const SEED = {
  users: [
    { id: "u_admin", name: "Demo Admin", email: "admin@demo.com", password: "Admin@123", role: "admin", bizName: "Demo Business" },
    { id: "u_user", name: "Demo User", email: "user@demo.com", password: "User@123", role: "user", bizName: "Demo Business" }
  ],
  items: [],
  warehouses: [],
  suppliers: [],
  movements: [],
  messages: []
};

// Load the database. Falls back to the seed data if storage is empty or corrupted.
function load() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return structuredClone(SEED);
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return structuredClone(SEED);
    // Make sure every collection exists even if the saved data is older.
    for (const key of Object.keys(SEED)) {
      if (!Array.isArray(data[key])) data[key] = structuredClone(SEED[key]);
    }
    // Ensure seeded demo accounts always exist and have a valid role.
    for (const demo of SEED.users) {
      if (!data.users.some((u) => u.email === demo.email)) data.users.push(structuredClone(demo));
    }
    data.users = data.users.map((u) => ({ ...u, role: u.role === "admin" ? "admin" : "user" }));
    return data;
  } catch (err) {
    console.warn("Storage could not be read, using defaults.", err);
    return structuredClone(SEED);
  }
}

// Save the whole database back to localStorage.
function save(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (err) {
    console.error("Could not save data (storage full or blocked).", err);
  }
}

// Make a simple unique id like "w_k3j9x2ab".
function uid(prefix) {
  return prefix + "_" + Math.random().toString(36).slice(2, 10);
}

// Add a record to a collection and return it.
function add(collection, record) {
  const db = load();
  const item = { id: uid(collection[0]), ...record, createdAt: new Date().toISOString() };
  db[collection].push(item);
  save(db);
  return item;
}

// Update a record by id and return it (or null if not found).
function update(collection, id, changes) {
  const db = load();
  const item = db[collection].find((x) => x.id === id);
  if (!item) return null;
  Object.assign(item, changes);
  save(db);
  return item;
}

// "Delete" marks the record inactive (soft delete) so history stays intact.
function deactivate(collection, id) {
  return update(collection, id, { active: false });
}