import { Module } from "@nestjs/common";
import { RoomController } from "src/modules/room/room.controller";
import { RoomService } from "src/modules/room/room.service";

@Module({
    controllers: [RoomController],
    providers: [RoomService],
})
export class RoomModule {}
