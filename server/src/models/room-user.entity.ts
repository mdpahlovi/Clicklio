import { Room } from "src/models/room.entity";
import { User } from "src/models/user.entity";
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";

export enum RoomUserRole {
    ADMIN = "ADMIN",
    MODERATOR = "MODERATOR",
    USER = "USER",
}

@Entity("room_users")
@Index(["roomId", "userId"])
@Unique(["roomId", "userId"])
export class RoomUser {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "room_id", type: "uuid" })
    roomId: string;

    @ManyToOne(() => Room, (room) => room.roomUsers, { onDelete: "CASCADE" })
    @JoinColumn({ name: "room_id" })
    roomInfo: Room;

    @Column({ name: "user_id", type: "uuid" })
    userId: string;

    @ManyToOne(() => User, (user) => user.joinedRooms, { onDelete: "CASCADE" })
    @JoinColumn({ name: "user_id" })
    userInfo: User;

    @Column({ type: "enum", enum: RoomUserRole, default: RoomUserRole.USER })
    role: RoomUserRole;

    @CreateDateColumn({ name: "joined_at", type: "timestamp" })
    joinAt: Date;
}
