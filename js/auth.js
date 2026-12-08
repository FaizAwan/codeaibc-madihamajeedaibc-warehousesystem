// Authentication: sign up, log in, log out, and role checks.
// Session is stored in localStorage under "stockwise_session".
const SESSION_KEY = "stockwise_session";
const VALID_ROLES = ["admin", "user"];

// Read the whole database (defined in store.js).
function getDb() {
  return load();
}

// Write the whole database back (defined in store.js).
function saveDb(db) {
  save(db);
}

// Simple email format check.
function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// At least 8 characters with a letter and a number.
function strongPassword(pw) {
  return pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
}

// Create a new account. Public signup ALWAYS creates a "user" role.
// Admin accounts cannot be created through this function.
function signup({ bizName, name, email, password }) {
  const db = getDb();
  const clean = email.trim().toLowerCase();
  if (db.users.some((u) => u.email === clean)) {
    return { ok: false, error: "An account with this email already exists." };
  }
  db.users.push({
    id: "u_" + Math.random().toString(36).slice(2, 10),
    bizName: bizName.trim(),
    name: name.trim(),
    email: clean,
    password,
    role: "user"
  });
  saveDb(db);
  return { ok: true };
}

// Check credentials and start a session. The error message is deliberately
// the same for a wrong email or a wrong password (no account enumeration).
function login(email, password) {
  const db = getDb();
  const clean = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email === clean && u.password === password);
  if (!user) return { ok: false, error: "Email or password is incorrect." };
  const role = VALID_ROLES.includes(user.role) ? user.role : "user";
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ id: user.id, name: user.name, role, bizName: user.bizName || "" })
  );
  return { ok: true, role };
}

// Clear the session completely.
function logout() {
  localStorage.removeItem(SESSION_KEY);
}

// Return the logged-in user's session, or null when logged out.
// Corrupted or unknown role values fall back to "user"; broken data logs out.
function current() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s.id !== "string") return null;
    return {
      id: s.id,
      name: s.name || "User",
      role: VALID_ROLES.includes(s.role) ? s.role : "user",
      bizName: s.bizName || ""
    };
  } catch (err) {
    console.warn("Session data was unreadable. Logging out.", err);
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

// Single reusable role check. Use this everywhere a role matters, e.g.
// if (auth.hasRole("admin")) { ... }
// Both roles currently have identical feature access, so this is ready for future rules.
const auth = {
  current,
  hasRole(role) {
    const s = current();
    return !!s && s.role === role;
  },
  isLoggedIn() {
    return !!current();
  }
};