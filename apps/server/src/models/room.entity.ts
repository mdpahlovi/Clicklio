import { RoomShape } from "src/models/room-shape.entity";
import { RoomUser } from "src/models/room-user.entity";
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
