import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { AuthGuard, AuthModule } from "@thallesp/nestjs-better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { CommonModule } from "./common/common.module";
import { config } from "./config/env.config";
import { DatabaseModule } from "./database/database.module";
import { DatabaseService } from "./database/database.service";
import { CanvasModule } from "./gateway/canvas/canvas.module";
import { ConferenceModule } from "./gateway/conference/conference.module";
import { UserModule } from "./gateway/user/user.module";
import { RoomModule } from "./modules/room/room.module";

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [config],
            envFilePath: ".env",
        }),
        ScheduleModule.forRoot(),
        DatabaseModule,
        AuthModule.forRootAsync({
            inject: [ConfigService, DatabaseService],
            useFactory: (configService: ConfigService, databaseService: DatabaseService) => ({
                auth: betterAuth({
                    database: drizzleAdapter(databaseService.database, {
                        provider: "pg",
                    }),
                    emailAndPassword: {
                        enabled: true,
                    },
                    socialProviders: {
                        google: {
                            clientId: configService.get<string>("google.clientId")!,
                            clientSecret: configService.get<string>("google.clientSecret")!,
                        },
                    },
                    trustedOrigins: [configService.get<string>("origin")!],
                }),
            }),
        }),
        CommonModule,
        UserModule,
        CanvasModule,
        ConferenceModule,
        RoomModule,
    ],
    controllers: [AppController],
    providers: [AppService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}
