// Makes the first admin, or a new password link for an admin who is locked out. Also turns off their phone code.
//   docker compose exec web node scripts/admin-link.mjs you@example.com "Your Name"
// Only someone who can already use the server can run this.
import { createHash, randomBytes } from "node:crypto";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const [email, name] = process.argv.slice(2).map((v) => v.trim());
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "")) {
  console.log('Use it like this: node scripts/admin-link.mjs you@example.com "Your Name"');
  process.exit(1);
}
const db = new DatabaseSync(path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "griffity.db"));
db.exec("PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
const role = db.prepare("SELECT id FROM roles WHERE admin = 1").get();
if (!role) {
  console.log("The website is still starting for the first time. Wait a minute and try again.");
  process.exit(1);
}
let user = db.prepare("SELECT id, name FROM users WHERE email = ?").get(email.toLowerCase());
if (user) db.prepare("UPDATE users SET role_id = ?, active = 1, code_on = 0, code_secret = NULL WHERE id = ?").run(role.id, user.id);
else {
  if (!name) {
    console.log("This is a new person, so add a name in quotes after the email.");
    process.exit(1);
  }
  const { lastInsertRowid } = db.prepare("INSERT INTO users (name, email, role_id, created_at) VALUES (?, ?, ?, ?)").run(name, email.toLowerCase(), role.id, Date.now());
  user = { id: Number(lastInsertRowid), name };
}
const token = randomBytes(32).toString("base64url");
db.prepare("DELETE FROM password_links WHERE user_id = ?").run(user.id);
db.prepare("INSERT INTO password_links (id, user_id, expires_at) VALUES (?, ?, ?)").run(createHash("sha256").update(token).digest("hex"), user.id, Date.now() + 3 * 86_400_000);
const site = process.env.SITE_URL?.replace(/\/$/, "") || (process.env.NEXT_PUBLIC_SITE_ENV === "test" ? "https://test.griffitystudios.com" : "https://www.griffitystudios.com");
console.log(`\n${user.name} is an admin. Open this link to choose a password. It works once, for 3 days:\n\n${site}/office/password/${token}\n`);
