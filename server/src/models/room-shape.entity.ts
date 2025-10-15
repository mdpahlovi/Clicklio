import { Room } from "src/models/room.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("room_shapes")
@Index(["roomId"])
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
