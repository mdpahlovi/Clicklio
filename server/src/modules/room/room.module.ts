import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { RoomShape } from "src/models/room-shape.entity";
import { RoomUser } from "src/models/room-user.entity";
import { Room } from "src/models/room.entity";
import { User } from "src/models/user.entity";
import { RoomController } from "src/modules/room/room.controller";
import { RoomService } from "src/modules/room/room.service";

@Module({
    imports: [TypeOrmModule.forFeature([User, Room, RoomUser, RoomShape])],
    controllers: [RoomController],
    providers: [RoomService],
})
export class RoomModule {}
