import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { CreateRoomDto, UpdateRoomDto } from "src/modules/room/room.dto";
import { RoomService } from "src/modules/room/room.service";

@Controller("room")
export class RoomController {
    constructor(private readonly roomService: RoomService) {}

    @Post()
    async createRoom(@Body() createRoomDto: CreateRoomDto, @Session() session: UserSession) {
        return await this.roomService.createRoom(createRoomDto, session.user);
    }

    @Get()
    async getRooms(@Query() query: Record<string, string>, @Session() session: UserSession) {
        return await this.roomService.getRooms(query, session.user);
    }

    @Get(":id")
    async getOneRoom(@Param("id") id: string, @Session() session: UserSession) {
        return await this.roomService.getOneRoom(id, session.user);
    }

    @Patch(":id")
    async updateRoom(@Param("id") id: string, @Body() updateRoomDto: UpdateRoomDto, @Session() session: UserSession) {
        return await this.roomService.updateRoom(id, updateRoomDto, session.user);
    }

    @Delete(":id")
    async deleteRoom(@Param("id") id: string, @Session() session: UserSession) {
        return await this.roomService.deleteRoom(id, session.user);
    }
}
