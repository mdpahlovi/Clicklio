import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { DatabaseService } from "src/database/database.service";
import { EmailService } from "./service/email.service";
import { RedisService } from "./service/redis.service";
import { RoomService } from "./service/room.service";

@Global()
@Module({
    imports: [
        AuthModule.forRootAsync({
            inject: [ConfigService, DatabaseService, RedisService, EmailService],
            useFactory: (
                configService: ConfigService,
                databaseService: DatabaseService,
                redisService: RedisService,
                emailService: EmailService,
            ) => ({
                auth: betterAuth({
                    appName: "Clicklio",
                    baseURL: configService.get<string>("betterAuth.url")!,
                    secret: configService.get<string>("betterAuth.secret")!,
                    database: drizzleAdapter(databaseService.database, {
                        provider: "pg",
                    }),
                    secondaryStorage: {
                        get: async (key) => {
                            return await redisService.client.get(key);
                        },
                        set: async (key, value, ttl) => {
                            if (ttl) {
                                await redisService.client.set(key, value, "EX", ttl);
                            } else {
                                await redisService.client.set(key, value);
                            }
                        },
                        delete: async (key) => {
                            await redisService.client.del(key);
                        },
                        getAndDelete: async (key) => {
                            return await redisService.client.getdel(key);
                        },
                        increment: async (key, ttl) => {
                            const count = await redisService.client.incr(key);
                            if (count === 1 && ttl) {
                                await redisService.client.expire(key, ttl);
                            }
                            return count;
                        },
                    },
                    emailVerification: {
                        sendOnSignUp: true,
                        sendVerificationEmail: async (data) => {
                            await emailService.verifyEmail({
                                email: data.user.email,
                                url: data.url,
                            });
                        },
                    },
                    emailAndPassword: {
                        enabled: true,
                        requireEmailVerification: true,
                        sendResetPassword: async (data) => {
                            await emailService.resetPassword({
                                email: data.user.email,
                                url: data.url,
                            });
                        },
                    },
                    socialProviders: {
                        google: {
                            clientId: configService.get<string>("google.clientId")!,
                            clientSecret: configService.get<string>("google.clientSecret")!,
                        },
                    },
                    user: {
                        additionalFields: {
                            phone: {
                                type: "string",
                            },
                            address: {
                                type: "string",
                            },
                        },
                    },
                    trustedOrigins: [configService.get<string>("client")!],
                    advanced: {
                        defaultCookieAttributes: {
                            sameSite: "none",
                            secure: true,
                        },
                    },
                }),
            }),
        }),
    ],
    providers: [RedisService, RoomService, EmailService],
    exports: [RedisService, RoomService, EmailService],
})
export class CommonModule {}
