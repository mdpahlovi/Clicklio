import { User } from "src/models/user.entity";
import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    Unique,
    UpdateDateColumn,
} from "typeorm";

export enum RoomUserRole {
    ADMIN = "ADMIN",
    MODERATOR = "MODERATOR",
    USER = "USER",
}

@Entity("rooms")
@Index(["ownerId"])
export class Room {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "is_active", type: "boolean", default: true })
    isActive: boolean;

    @Column({ type: "text" })
    name: string;

    @Column({ type: "text", nullable: true })
    photo: string | null;

    @Column({ type: "text", nullable: true })
    description: string | null;

    @Column({ name: "owner_id", type: "uuid" })
    ownerId: string;

    @ManyToOne(() => User, (user) => user.ownedRooms, { onDelete: "CASCADE" })
    @JoinColumn({ name: "owner_id" })
    ownerInfo: User;

    @CreateDateColumn({ name: "created_at", type: "timestamp" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at", type: "timestamp" })
    updatedAt: Date;

    @OneToMany(() => RoomUser, (roomUser) => roomUser.roomInfo)
    roomUsers: RoomUser[];

    @OneToMany(() => RoomShape, (roomShape) => roomShape.roomInfo)
    roomShapes: RoomShape[];
}

@Entity("room_users")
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

@Entity("room_shapes")
@Unique(["roomId"])
export class RoomShape {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "room_id", type: "uuid" })
    roomId: string;

    @ManyToOne(() => Room, (room) => room.roomShapes, { onDelete: "CASCADE" })
    @JoinColumn({ name: "room_id" })
    roomInfo: Room;

    @Column({ type: "jsonb" })
    shapeData: any;
}
