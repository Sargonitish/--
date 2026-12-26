import crypto from "crypto";

const [, , username, password] = process.argv;

if (!username || !password) {
  console.error("Usage: node scripts/hash-admin-password.mjs <username> <password>");
  process.exit(1);
}

const salt = crypto.randomBytes(16).toString("hex");
const derived = crypto.scryptSync(password, salt, 64).toString("hex");
const passwordHash = `scrypt$${salt}$${derived}`;

console.log("\n=== SUPABASE admin_users SQL INSERT ===\n");
console.log(`insert into public.admin_users (id, username, password_hash)
values ('super_admin', '${username.replace(/'/g, "''")}', '${passwordHash}')
on conflict (id) do update set username = excluded.username, password_hash = excluded.password_hash, updated_at = now();\n`);
