import { Global, Module } from "@nestjs/common";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { auth } from "src/lib/auth";
import { EmailService } from "./service/email.service";
import { RedisService } from "./service/redis.service";
import { RoomService } from "./service/room.service";

@Global()
@Module({
    imports: [AuthModule.forRoot({ auth })],
    providers: [RedisService, RoomService, EmailService],
    exports: [RedisService, RoomService, EmailService],
})
export class CommonModule {}
