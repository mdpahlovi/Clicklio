import "dotenv/config";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { EmailService } from "src/common/service/email.service";
import { RedisService } from "src/common/service/redis.service";
import { db } from "src/database/db";

const redis = new RedisService();
const email = new EmailService();

const clientOrigins = (process.env.CLIENT ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
const allowAll = clientOrigins.includes("*");

// Secure + SameSite=None cookies are rejected over plain http (localhost).
const isProduction = process.env.NODE_ENV === "production";

export const auth = betterAuth({
    appName: process.env.APP_NAME || "Clicklio",
    baseURL: process.env.BETTER_AUTH_URL!,
    secret: process.env.BETTER_AUTH_SECRET!,
    database: drizzleAdapter(db, {
        provider: "pg",
    }),
    secondaryStorage: {
        get: async (key) => await redis.get(key),
        set: async (key, value, ttl) => {
            if (ttl) {
                await redis.set(key, value, "EX", ttl);
            } else {
                await redis.set(key, value);
            }
        },
        delete: async (key) => {
            await redis.del(key);
        },
        getAndDelete: async (key) => {
            return await redis.getdel(key);
        },
        increment: async (key, ttl) => {
            const count = await redis.incr(key);
            if (count === 1 && ttl) {
                await redis.expire(key, ttl);
            }
            return count;
        },
    },
    emailVerification: {
        sendOnSignUp: true,
        sendVerificationEmail: async (data) => {
            await email.verifyEmail({
                email: data.user.email,
                url: data.url,
            });
        },
    },
    emailAndPassword: {
        enabled: true,
        sendResetPassword: async (data) => {
            await email.resetPassword({
                email: data.user.email,
                url: data.url,
            });
        },
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
    },
    user: {
        additionalFields: {
            phone: {
                type: "string",
                required: false,
            },
            address: {
                type: "string",
                required: false,
            },
        },
    },
    trustedOrigins: allowAll ? ["*"] : clientOrigins,
    advanced: {
        defaultCookieAttributes: {
            sameSite: isProduction ? "none" : "lax",
            secure: isProduction,
        },
    },
});
