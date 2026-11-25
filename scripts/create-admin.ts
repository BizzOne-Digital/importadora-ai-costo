/**
 * Create or promote the initial admin.
 *   ADMIN_EMAIL=... ADMIN_INITIAL_PASSWORD=... npm run create-admin
 * Requires a strong password; never hardcodes credentials. Change the password after first login.
 */
import "dotenv/config"; // also loads .env; .env.local is loaded via tsx --env-file-if-exists
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../src/models/users";

async function main() {
  const uri = process.env.MONGODB_URI;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_INITIAL_PASSWORD;
  if (!uri || !email || !password) throw new Error("MONGODB_URI, ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD are required");
  if (password.length < 12 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("ADMIN_INITIAL_PASSWORD must be at least 12 characters with upper, lower case and a number");
  }
  await mongoose.connect(uri);
  await User.syncIndexes();
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    existing.status = "active";
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log(`Updated ${email} as admin.`);
  } else {
    await User.create({ email, name: "Administrador", passwordHash, role: "admin", emailVerified: true });
    console.log(`Created admin ${email}.`);
  }
  console.log("Remove ADMIN_INITIAL_PASSWORD from your environment now.");
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e.message);
  await mongoose.disconnect();
  process.exit(1);
});
