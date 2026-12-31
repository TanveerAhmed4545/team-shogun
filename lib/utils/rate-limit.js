import crypto from "crypto";
import mongoose from "mongoose";
import dbConnect from "@/lib/db";

// Counters live in the database: on Vercel every server instance has its own memory,
// so counting there would let an attacker start again on the next instance.
const RateLimitSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, index: { expires: 0 } }, // MongoDB removes old counters itself
});
const RateLimit = mongoose.models.RateLimit || mongoose.model("RateLimit", RateLimitSchema);

/** Counts one attempt and tells whether it is still within `limit` per `windowMs`. */
export async function checkRateLimit(identifier, limit = 50, windowMs = 60000) {
  if (!(await dbConnect())) return true;
  const window = Math.floor(Date.now() / windowMs);
  // hashed, so no emails or IP addresses are stored
  const _id = crypto.createHash("sha256").update(`${identifier}:${windowMs}:${window}`).digest("hex");
  const count = () =>
    RateLimit.findOneAndUpdate(
      { _id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) } },
      { upsert: true, new: true }
    );
  // two first attempts at the same moment: one insert loses and simply counts again
  const entry = await count().catch((error) => (error.code === 11000 ? count() : Promise.reject(error)));
  return entry.count <= limit;
}

/** Works with both a Headers object and the plain object NextAuth passes on. */
export function clientIp(headers) {
  const get = (name) => (typeof headers?.get === "function" ? headers.get(name) : headers?.[name]);
  return get("x-forwarded-for")?.split(",")[0].trim() || get("x-real-ip") || "unknown";
}
