import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { sendEmail } from "./email";

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    sendResetPassword: async ({ user, url }) => sendEmail(user.email, "Reset your LOOMS password", url),
  },
  // role can never be set from a sign-up request
  user: { additionalFields: { role: { type: "string", defaultValue: "customer", input: false } } },
  rateLimit: { enabled: true, window: 60, max: 30 },
  advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "fly-client-ip"] } },
  plugins: [nextCookies()],
});

export async function currentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/login");
  return user;
}
