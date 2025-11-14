import { Injectable, Logger } from "@nestjs/common";
import { Socket } from "socket.io";
import { ConnectionEvent, ShapeEvent } from "src/types/event";
import { RoomUser } from "src/types/user";
import { MediasoupService } from "./mediasoup.service";
import { RedisService } from "./redis.service";

type Shape = { shapeId: string; shapeData: string };
type Connection = { connectionId: string; connectionData: string };

@Injectable()
export class RoomService {
    private readonly logger = new Logger(RoomService.name);

    constructor(
        private readonly redisService: RedisService,
        private readonly mediasoupService: MediasoupService,
    ) {}

    private getRoomUsersKey(room: string): string {
        return `room:${room}:users`;
    }

    private getRoomShapesKey(room: string): string {
        return `room:${room}:shapes`;
    }

    private getRoomConnectionsKey(room: string): string {
        return `room:${room}:connections`;
    }

    private getClientRoomKey(clientId: string): string {
        return `client:${clientId}:room`;
    }

    private getRoomExistsKey(room: string): string {
        return `room:${room}:exist`;
    }

    private async roomExists(room: string): Promise<string | null> {
        return await this.redisService.client.get(this.getRoomExistsKey(room));
    }

    async createRoom(client: Socket, room: string, user: RoomUser, shapes: Shape[], connections: Connection[]) {
        try {
            if (await this.roomExists(room)) return { success: false, message: "Room already exists" };

            await client.join(room);

            const pipeline = this.redisService.client.pipeline();

            pipeline.set(this.getRoomExistsKey(room), client.id);
            pipeline.hset(this.getRoomUsersKey(room), client.id, JSON.stringify(user));
            pipeline.set(this.getClientRoomKey(client.id), room);

            for (const { shapeId, shapeData } of shapes) {
                pipeline.hset(this.getRoomShapesKey(room), shapeId, JSON.stringify(shapeData));
            }
            for (const { connectionId, connectionData } of connections) {
                pipeline.hset(this.getRoomConnectionsKey(room), connectionId, JSON.stringify(connectionData));
            }

            await pipeline.exec();

            return { success: true, message: "Room created successfully" };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to create room" };
        }
    }

    async joinRoom(client: Socket, room: string, user: RoomUser) {
        try {
            if (!(await this.roomExists(room))) return { success: false, message: "Room not found" };

            await client.join(room);

            const pipeline = this.redisService.client.pipeline();

            pipeline.hset(this.getRoomUsersKey(room), client.id, JSON.stringify(user));
            pipeline.set(this.getClientRoomKey(client.id), room);

            await pipeline.exec();

            const [users, shapes, connections] = await Promise.all([
                this.redisService.client.hgetall(this.getRoomUsersKey(room)),
                this.redisService.client.hgetall(this.getRoomShapesKey(room)),
                this.redisService.client.hgetall(this.getRoomConnectionsKey(room)),
            ]);

            client.to(room).emit("create:user", { key: client.id, value: user });

            delete users[client.id];
            return {
                success: true,
                message: "Room joined successfully",
                data: { users, shapes, connections },
            };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to join room" };
        }
    }

    async joinPrivateRoom(client: Socket, room: string, user: RoomUser) {
        try {
            await client.join(room);

            const pipeline = this.redisService.client.pipeline();

            pipeline.hset(this.getRoomUsersKey(room), client.id, JSON.stringify(user));
            pipeline.set(this.getClientRoomKey(client.id), room);

            await pipeline.exec();

            client.to(room).emit("create:user", { key: client.id, value: user });

            return { success: true, message: "Room joined successfully" };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to join room" };
        }
    }

    async leaveRoom(client: Socket) {
        try {
            const room = await this.redisService.client.get(this.getClientRoomKey(client.id));

            if (!room) return { success: false, message: "Client not in any room" };

            await client.leave(room);

            this.mediasoupService.disconnectClient(room, client);

            const pipeline = this.redisService.client.pipeline();

            pipeline.hdel(this.getRoomUsersKey(room), client.id);
            pipeline.del(this.getClientRoomKey(client.id));

            await pipeline.exec();

            client.to(room).emit("delete:user", { key: client.id });

            return { success: true, message: "Room left successfully" };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to leave room" };
        }
    }

    async updateUser(client: Socket, room: string, user: RoomUser) {
        try {
            const userInRoom = await this.redisService.client.hexists(this.getRoomUsersKey(room), client.id);

            if (!userInRoom)
                return {
                    success: false,
                    message: "User not in room or room not found",
                };

            await this.redisService.client.hset(this.getRoomUsersKey(room), client.id, JSON.stringify(user));

            client.to(room).emit("create:user", { key: client.id, value: user });

            return { success: true, message: "User updated successfully" };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to update user" };
        }
    }

    async createShapeEvent(client: Socket, room: string, event: ShapeEvent) {
        try {
            if (!(await this.roomExists(room))) return { success: false, message: "Room not found" };

            if (event.type === "DELETE") {
                await this.redisService.client.hdel(this.getRoomShapesKey(room), event.shapeId);

                if (Array.isArray(event.shapeData.attrs.childId)) {
                    for (const shapeId of event.shapeData.attrs.childId) {
                        await this.redisService.client.hdel(this.getRoomShapesKey(room), shapeId as string);
                    }
                }
            } else if (event.shapeData.className !== "Session") {
                await this.redisService.client.hset(this.getRoomShapesKey(room), event.shapeId, JSON.stringify(event.shapeData));

                if (Array.isArray(event.childData)) {
                    for (const shapeData of event.childData) {
                        const shapeId = shapeData.attrs.id as string;
                        await this.redisService.client.hset(this.getRoomShapesKey(room), shapeId, JSON.stringify(shapeData));
                    }
                }
            }

            client.to(room).emit("create:event", { event });

            return { success: true, message: "Event created successfully" };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to create event" };
        }
    }

    async createConnectionEvent(client: Socket, room: string, event: ConnectionEvent) {
        try {
            if (!(await this.roomExists(room))) return { success: false, message: "Room not found" };

            if (event.type === "DELETE") {
                await this.redisService.client.hdel(this.getRoomConnectionsKey(room), event.connectionId);
            } else {
                await this.redisService.client.hset(this.getRoomConnectionsKey(room), event.connectionId, JSON.stringify(event));
            }

            client.to(room).emit("create:connection", { event });

            return { success: true, message: "Connection created successfully" };
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return { success: false, message: "Failed to create connection" };
        }
    }
}
