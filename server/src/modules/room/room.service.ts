import { Injectable, NotFoundException } from "@nestjs/common";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { RedisService } from "src/common/service/redis.service";
import { DatabaseService } from "src/database/database.service";
import * as roomSchema from "src/database/schema/room.schema";
import * as authSchema from "src/database/schema/auth.schema";
import { CreateRoomDto, UpdateRoomDto } from "src/modules/room/room.dto";

@Injectable()
export class RoomService {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly redisService: RedisService,
    ) {}

    async createRoom(createRoomDto: CreateRoomDto, user: UserSession["user"]) {
        const db = this.databaseService.database;

        const createRoom = await db.transaction(async (tx) => {
            const room = await tx
                .insert(roomSchema.room)
                .values({
                    name: createRoomDto.name,
                    description: createRoomDto.description,
                    ownerId: user.id,
                })
                .returning();

            await tx.insert(roomSchema.roomUser).values({
                userId: user.id,
                roomId: room[0].id,
                role: "ADMIN",
            });

            return room[0];
        });

        return {
            status: 201,
            message: "Room created successfully",
            data: createRoom,
        };
    }

    async getRooms(query: Record<string, string>, user: UserSession["user"]) {
        const db = this.databaseService.database;

        const userRooms = await db
            .select({ roomId: roomSchema.roomUser.roomId })
            .from(roomSchema.roomUser)
            .where(eq(roomSchema.roomUser.userId, user.id))
            .then((res) => res.map((r) => r.roomId));

        const roomWhere = [eq(roomSchema.room.isActive, true)];

        if (userRooms.length > 0) {
            roomWhere.push(inArray(roomSchema.room.id, userRooms));
        }

        const total = await db
            .select({ count: count() })
            .from(roomSchema.room)
            .where(and(...roomWhere));

        const rooms = await db
            .select()
            .from(roomSchema.room)
            .where(and(...roomWhere))
            .leftJoin(roomSchema.roomUser, eq(roomSchema.room.id, roomSchema.roomUser.roomId))
            .leftJoin(authSchema.user, eq(roomSchema.roomUser.userId, authSchema.user.id))
            .orderBy(desc(roomSchema.room.createdAt));

        return {
            status: 200,
            message: "Rooms fetched successfully",
            data: {
                total: total[0]?.count || 0,
                rooms,
            },
        };
    }

    async getOneRoom(id: string, user: UserSession["user"]) {
        const db = this.databaseService.database;

        const [room, roomUser] = await Promise.all([
            db.select().from(roomSchema.room).where(eq(roomSchema.room.id, id)),
            db
                .select()
                .from(roomSchema.roomUser)
                .where(and(eq(roomSchema.roomUser.roomId, id), eq(roomSchema.roomUser.userId, user.id))),
        ]);

        if (!room?.length) {
            throw new NotFoundException(`Room ${id} not found`);
        }

        if (!roomUser?.length) {
            throw new NotFoundException(`User not found in room ${id}`);
        }

        const currUser = {
            name: user.name,
            role: roomUser[0].role,
            roomId: id,
            joinAt: roomUser[0].joinedAt,
        };

        const [users, cachedShapes] = await Promise.all([
            this.redisService.client.hgetall(`room:${id}:users`),
            this.redisService.client.hgetall(`room:${id}:shapes`),
        ]);

        let shapes = cachedShapes;
        if (Object.keys(cachedShapes).length === 0) {
            const dbShapes = await db.select().from(roomSchema.roomShape).where(eq(roomSchema.roomShape.roomId, id));

            if (dbShapes.length > 0) {
                shapes = dbShapes.reduce(
                    (acc, shape) => ({
                        ...acc,
                        [shape.id]: JSON.stringify(shape),
                    }),
                    {},
                );

                await this.redisService.client.hset(`room:${id}:shapes`, ...Object.entries(shapes).flat());
            }
        }

        return {
            status: 200,
            message: "Room fetched successfully",
            data: { room: id, name: room[0].name, currUser, users, shapes },
        };
    }

    async updateRoom(id: string, updateRoomDto: UpdateRoomDto) {
        const db = this.databaseService.database;
        const room = await db.select().from(roomSchema.room).where(eq(roomSchema.room.id, id));

        if (!room?.length) {
            throw new NotFoundException("Room not found");
        }

        await db
            .update(roomSchema.room)
            .set({ name: updateRoomDto.name, description: updateRoomDto.description })
            .where(eq(roomSchema.room.id, id));

        return {
            status: 200,
            message: "Room updated successfully",
        };
    }

    async deleteRoom(id: string) {
        const db = this.databaseService.database;
        const room = await db.select().from(roomSchema.room).where(eq(roomSchema.room.id, id));

        if (!room?.length) {
            throw new NotFoundException("Room not found");
        }

        await db.delete(roomSchema.room).where(eq(roomSchema.room.id, id));

        return {
            status: 200,
            message: "Room deleted successfully",
        };
    }
}
