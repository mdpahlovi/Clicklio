import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Room, RoomUser } from "src/models/room.entity";
import { User } from "src/models/user.entity";
import { RoomController } from "src/modules/room/room.controller";
import { RoomService } from "src/modules/room/room.service";

@Module({
    imports: [TypeOrmModule.forFeature([User, Room, RoomUser])],
    controllers: [RoomController],
    providers: [RoomService],
})
export class RoomModule {}
