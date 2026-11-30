import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { nextCookies } from "better-auth/next-js";

const resolvedBaseUrl =
  process.env.BETTER_AUTH_URL?.trim() ||
  process.env.RENDER_EXTERNAL_URL?.trim() ||
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "http://localhost:3000";

const trustedOrigins = Array.from(
  new Set(
    [
      process.env.BETTER_AUTH_URL,
      process.env.RENDER_EXTERNAL_URL,
      process.env.NEXT_PUBLIC_SITE_URL,
      "http://localhost:3000",
    ]
      .map((url) => url?.trim())
      .filter((url): url is string => Boolean(url))
  )
);

export const auth = betterAuth({
  baseURL: resolvedBaseUrl,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.adminUsers,
      session: schema.adminSessions,
      account: schema.adminAccounts,
      verification: schema.adminVerifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  plugins: [nextCookies()],
});
