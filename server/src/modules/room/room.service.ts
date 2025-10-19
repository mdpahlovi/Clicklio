import { Injectable, NotFoundException } from "@nestjs/common";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { and, desc, eq, inArray } from "drizzle-orm";
import { RedisService } from "src/common/service/redis.service";
import { DatabaseService } from "src/database/database.service";
import * as schema from "src/database/schema";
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
                .insert(schema.room)
                .values({
                    name: createRoomDto.name,
                    description: createRoomDto.description,
                    ownerId: user.id,
                })
                .returning();

            await tx.insert(schema.roomUser).values({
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

        const rooms = await db.query.room.findMany({
            where: and(
                eq(schema.room.isActive, true),
                inArray(
                    schema.room.id,
                    db.select({ id: schema.roomUser.roomId }).from(schema.roomUser).where(eq(schema.roomUser.userId, user.id)),
                ),
            ),
            orderBy: [desc(schema.room.createdAt)],
            with: {
                ownerInfo: {
                    columns: {
                        id: true,
                        name: true,
                        email: true,
                        image: true,
                    },
                },
                roomUsers: {
                    with: {
                        userInfo: {
                            columns: {
                                id: true,
                                name: true,
                                email: true,
                                image: true,
                            },
                        },
                    },
                    columns: {
                        role: true,
                        joinedAt: true,
                    },
                },
            },
        });

        return {
            status: 200,
            message: "Rooms fetched successfully",
            data: {
                total: rooms.length,
                rooms,
            },
        };
    }

    async getOneRoom(id: string, user: UserSession["user"]) {
        const db = this.databaseService.database;

        const room = await db.query.room.findFirst({
            where: and(eq(schema.room.id, id), eq(schema.room.isActive, true)),
            with: {
                roomUsers: {
                    where: eq(schema.roomUser.userId, user.id),
                    with: {
                        userInfo: {
                            columns: {
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!room) {
            throw new NotFoundException(`Room ${id} not found`);
        }

        if (!room.roomUsers || room.roomUsers.length === 0) {
            throw new NotFoundException(`User not found in room ${id}`);
        }

        const currUser = {
            name: user.name,
            role: room.roomUsers[0].role,
            roomId: id,
            joinAt: room.roomUsers[0].joinedAt,
        };

        const [users, cachedShapes] = await Promise.all([
            this.redisService.client.hgetall(`room:${id}:users`),
            this.redisService.client.hgetall(`room:${id}:shapes`),
        ]);

        let shapes = cachedShapes;
        if (Object.keys(cachedShapes).length === 0) {
            const dbShapes = await db.select().from(schema.roomShape).where(eq(schema.roomShape.roomId, id));

            if (dbShapes.length > 0) {
                const pipeline = this.redisService.client.pipeline();
                for (const shape of dbShapes) {
                    pipeline.hset(`room:${id}:shapes`, shape.id, JSON.stringify(shape));
                }
                await pipeline.exec();

                shapes = dbShapes.reduce(
                    (acc, shape) => ({
                        ...acc,
                        [shape.id]: JSON.stringify(shape),
                    }),
                    {},
                );
            }
        }

        return {
            status: 200,
            message: "Room fetched successfully",
            data: { room: id, name: room.name, currUser, users, shapes },
        };
    }

    async updateRoom(id: string, updateRoomDto: UpdateRoomDto, user: UserSession["user"]) {
        const db = this.databaseService.database;

        const roomUser = await db.query.roomUser.findFirst({
            where: and(
                eq(schema.roomUser.roomId, id),
                eq(schema.roomUser.userId, user.id),
                inArray(schema.roomUser.role, ["ADMIN", "EDITOR"]),
            ),
        });

        if (!roomUser) {
            throw new NotFoundException("Room not found or insufficient permissions");
        }

        const result = await db
            .update(schema.room)
            .set({
                name: updateRoomDto.name,
                description: updateRoomDto.description,
            })
            .where(eq(schema.room.id, id))
            .returning();

        return {
            status: 200,
            message: "Room updated successfully",
            data: result[0],
        };
    }

    async deleteRoom(id: string, user: UserSession["user"]) {
        const db = this.databaseService.database;

        const room = await db.query.room.findFirst({
            where: and(eq(schema.room.id, id), eq(schema.room.ownerId, user.id)),
        });

        if (!room) {
            throw new NotFoundException("Room not found or insufficient permissions");
        }

        await Promise.all([this.redisService.client.del(`room:${id}:users`), this.redisService.client.del(`room:${id}:shapes`)]);

        await db.delete(schema.room).where(eq(schema.room.id, id));

        return {
            status: 200,
            message: "Room deleted successfully",
        };
    }
}
