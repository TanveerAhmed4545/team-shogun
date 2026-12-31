// Links older projects, which only store a developer's name, to that user's ID.
//   node scripts/link-project-developers.mjs           shows what would change
//   node scripts/link-project-developers.mjs --apply   writes the changes
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ path: ".env.local" });
const apply = process.argv.includes("--apply");

await mongoose.connect(process.env.MONGODB_URI);
const users = await mongoose.connection.collection("users").find({}, { projection: { name: 1 } }).toArray();
const projects = mongoose.connection.collection("projects");
const unlinked = await projects.find({ "developer.id": null, "developer.name": { $nin: [null, ""] } }).toArray();

let linked = 0;
for (const project of unlinked) {
  const matches = users.filter((user) => user.name === project.developer.name);
  if (matches.length !== 1) {
    console.log(`SKIP ${project.orderId}: ${matches.length} users are named "${project.developer.name}"`);
    continue;
  }
  if (apply) await projects.updateOne({ _id: project._id }, { $set: { "developer.id": matches[0]._id } });
  linked++;
}
console.log(`${unlinked.length} unlinked projects, ${linked} ${apply ? "linked" : "can be linked (run with --apply)"}`);
await mongoose.disconnect();
