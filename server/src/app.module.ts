import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { AuthGuard } from "@thallesp/nestjs-better-auth";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { CommonModule } from "./common/common.module";
import { config } from "./config/env.config";
import { DatabaseModule } from "./database/database.module";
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
