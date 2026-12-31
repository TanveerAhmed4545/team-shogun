// Access rules shared by the Next.js app and the standalone socket server (hence CommonJS).
// Server only: never import this from a client component.
const crypto = require("crypto");

/** May this user see and edit this project, including its chat? */
function isProjectMember(project, user) {
  if (!project || !user) return false;
  if (user.role === "admin") return true;
  const id = String(user.id);
  if (project.createdBy && String(project.createdBy) === id) return true;
  const developer = project.developer || {};
  // developer.id may be an ObjectId or a populated user document
  if (developer.id) return String(developer.id._id || developer.id) === id;
  // Older projects only store a name. Run scripts/link-project-developers.mjs to link them.
  return Boolean(developer.name) && developer.name === user.name;
}

// Separate keys per purpose, so the login secret itself is never sent anywhere
function deriveKey(purpose) {
  const secret = process.env.SOCKET_SECRET || process.env.NEXTAUTH_SECRET;
  return secret ? crypto.createHmac("sha256", secret).update(purpose).digest("hex") : null;
}

const sign = (body, key) => crypto.createHmac("sha256", key).update(body).digest("base64url");

const sameText = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Short-lived proof of identity that the browser hands to the socket server. */
function createSocketTicket(user, lifetimeMs = 60000) {
  const key = deriveKey("socket-ticket");
  if (!key) return null;
  const body = Buffer.from(JSON.stringify({ id: String(user.id), exp: Date.now() + lifetimeMs })).toString("base64url");
  return `${body}.${sign(body, key)}`;
}

/** Returns { id } for a genuine, unexpired ticket, otherwise null. */
function readSocketTicket(ticket) {
  const key = deriveKey("socket-ticket");
  const [body, signature] = String(ticket || "").split(".");
  if (!key || !body || !signature || !sameText(signature, sign(body, key))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString());
    return data.exp > Date.now() ? { id: data.id } : null;
  } catch {
    return null;
  }
}

/** Password the Next.js server uses to push events into the socket server. */
const emitKey = () => deriveKey("socket-emit");

module.exports = { isProjectMember, createSocketTicket, readSocketTicket, emitKey, sameText };
