import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { CurrentUser } from "src/decorators/current-user.decorator";
import { User } from "src/models/user.entity";
import { CreateRoomDto, UpdateRoomDto } from "src/modules/room/room.dto";
import { RoomService } from "src/modules/room/room.service";

@Controller("room")
export class RoomController {
    constructor(private readonly roomService: RoomService) {}

    @Post()
    async createRoom(@Body() createRoomDto: CreateRoomDto, @CurrentUser() user: User) {
        return await this.roomService.createRoom(createRoomDto, user);
    }

    @Get()
    async getRooms(@Query() query: Record<string, string>, @CurrentUser() user: User) {
        return await this.roomService.getRooms(query, user);
    }

    @Get(":id")
    async getOneRoom(@Param("id") id: string, @CurrentUser() user: User) {
        return await this.roomService.getOneRoom(id, user.id);
    }

    @Patch(":id")
    async updateRoom(@Param("id") id: string, @Body() updateRoomDto: UpdateRoomDto) {
        return await this.roomService.updateRoom(id, updateRoomDto);
    }

    @Delete(":id")
    async deleteRoom(@Param("id") id: string) {
        return await this.roomService.deleteRoom(id);
    }
}
