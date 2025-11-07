import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { DatabaseService } from "src/database/database.service";
import { EmailService } from "./service/email.service";
import { MediasoupService } from "./service/mediasoup.service";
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
                        requireVerification: true,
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
    providers: [RedisService, MediasoupService, RoomService, EmailService],
    exports: [RedisService, MediasoupService, RoomService, EmailService],
})
export class CommonModule {}
