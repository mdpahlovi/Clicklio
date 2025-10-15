import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { RedisService } from "src/common/service/redis.service";
import { RoomShape } from "src/models/room-shape.entity";
import { RoomUser } from "src/models/room-user.entity";
import { Room, RoomUserRole } from "src/models/room.entity";
import { User } from "src/models/user.entity";
import { CreateRoomDto, UpdateRoomDto } from "src/modules/room/room.dto";
import { DeepPartial, FindOptionsWhere, In, Repository } from "typeorm";

@Injectable()
export class RoomService {
    constructor(
        @InjectRepository(Room)
        private readonly roomRepository: Repository<Room>,
        @InjectRepository(RoomUser)
        private readonly roomUserRepository: Repository<RoomUser>,
        @InjectRepository(RoomShape)
        private readonly roomShapeRepository: Repository<RoomShape>,
        private readonly redisService: RedisService,
    ) {}

    async createRoom(createRoomDto: CreateRoomDto, user: User) {
        const createRoomPayload: DeepPartial<Room> = {
            name: createRoomDto.name,
            description: createRoomDto.description,
            ownerId: user.id,
        };

        const createRoom = await this.roomRepository.save(createRoomPayload);

        const roomUserPayload: DeepPartial<RoomUser> = {
            userId: user.id,
            roomId: createRoom.id,
            role: RoomUserRole.ADMIN,
        };

        await this.roomUserRepository.save(roomUserPayload);

        return {
            status: 201,
            message: "Room created successfully",
            data: createRoom,
        };
    }

    async getRooms(query: Record<string, string>, user: User) {
        const roomWhere: FindOptionsWhere<Room> = {
            roomUsers: { userId: In([user.id]) },
        };

        const total = await this.roomRepository.countBy(roomWhere);

        const rooms = await this.roomRepository.find({
            where: roomWhere,
            order: { createdAt: "DESC" },
            relations: ["ownerInfo", "roomUsers", "roomUsers.userInfo"],
            select: {
                id: true,
                name: true,
                photo: true,
                description: true,
                ownerInfo: {
                    id: true,
                    name: true,
                    email: true,
                    photo: true,
                },
                roomUsers: {
                    role: true,
                    userInfo: {
                        id: true,
                        name: true,
                        email: true,
                        photo: true,
                    },
                },
                createdAt: true,
            },
        });

        return {
            status: 200,
            message: "Rooms fetched successfully",
            data: { total, rooms },
        };
    }

    async getOneRoom(id: string, userId: string) {
        const [room, user] = await Promise.all([
            this.roomRepository.findOne({
                where: { id },
            }),
            this.roomUserRepository.findOne({
                where: { roomId: id, userId },
                relations: { userInfo: true },
            }),
        ]);

        if (!room) {
            throw new NotFoundException(`Room ${id} not found`);
        }

        if (!user) {
            throw new NotFoundException(`User not found in room ${id}`);
        }

        const currUser = {
            name: user.userInfo.name,
            role: user.role,
            roomId: id,
            joinAt: user.joinAt,
        };

        const [users, cachedShapes] = await Promise.all([
            this.redisService.client.hgetall(`room:${id}:users`),
            this.redisService.client.hgetall(`room:${id}:shapes`),
        ]);

        let shapes = cachedShapes;
        if (Object.keys(cachedShapes).length === 0) {
            const dbShapes = await this.roomShapeRepository.find({
                where: { roomId: id },
            });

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
            data: { room: id, name: room.name, currUser, users, shapes },
        };
    }

    async updateRoom(id: string, updateRoomDto: UpdateRoomDto) {
        const room = await this.roomRepository.findOne({ where: { id } });

        if (!room) {
            throw new NotFoundException("Room not found");
        }

        room.name = updateRoomDto.name;
        room.description = updateRoomDto.description;

        await this.roomRepository.save(room);

        return {
            status: 200,
            message: "Room updated successfully",
        };
    }

    async deleteRoom(id: string) {
        const room = await this.roomRepository.findOne({ where: { id } });

        if (!room) {
            throw new NotFoundException("Room not found");
        }

        await this.roomRepository.remove(room);

        return {
            status: 200,
            message: "Room deleted successfully",
        };
    }
}
