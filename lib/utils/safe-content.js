// Checks for content that comes from users.

/** Images may only come from our own upload service (ImgBB), never from arbitrary sites. */
export function isUploadedImage(value) {
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === "https:" && (hostname === "ibb.co" || hostname.endsWith(".ibb.co"));
  } catch {
    return false;
  }
}

/** Refuses links such as "javascript:..."; plain text like "facebook.com/me" stays allowed. */
export function isSafeLink(value) {
  const scheme = String(value ?? "").trim().match(/^([a-z][a-z0-9+.-]*):/i)?.[1];
  return !scheme || /^https?$/i.test(scheme) || /^[\w.-]+:\d+/.test(String(value).trim());
}

/** Reads the real image type from the first bytes; the type a browser reports can be faked. */
export function detectImageType(buffer) {
  const text = (from, to) => buffer.subarray(from, to).toString("latin1");
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (/^GIF8[79]a$/.test(text(0, 6))) return "image/gif";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  if (text(4, 8) === "ftyp" && /^avi[fs]$/.test(text(8, 12))) return "image/avif";
  return null;
}

export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
