import { db } from "../src/lib/db";
const email = process.argv[2];
if (!email) throw new Error("Usage: npm run make-admin -- you@example.com (register on the site first)");
const r = await db.user.updateMany({ where: { email: email.toLowerCase() }, data: { role: "admin" } });
console.log(r.count ? "Admin role granted." : "No account with that email.");
await db.$disconnect();
