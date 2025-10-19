import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { EmailService } from "./service/email.service";
import { MediasoupService } from "./service/mediasoup.service";
import { RedisService } from "./service/redis.service";
import { RoomService } from "./service/room.service";

@Global()
@Module({
    imports: [
        JwtModule.registerAsync({
            global: true,
            useFactory: (configService: ConfigService) => ({
                secret: configService.get("jwt.secret"),
            }),
            inject: [ConfigService],
        }),
    ],
    providers: [RedisService, MediasoupService, RoomService, EmailService],
    exports: [RedisService, MediasoupService, RoomService, EmailService],
})
export class CommonModule {}
