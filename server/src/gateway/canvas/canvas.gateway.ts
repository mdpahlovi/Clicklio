import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { AllowAnonymous } from "@thallesp/nestjs-better-auth";
import { Server, Socket } from "socket.io";
import { RoomService } from "src/common/service/room.service";
import { ConnectionEvent, ShapeEvent } from "src/types/event";

type CreateShapeEvent = { room: string; event: ShapeEvent };
type CreateConnectionEvent = { room: string; event: ConnectionEvent };

@AllowAnonymous()
@WebSocketGateway({ cors: { origin: "*" } })
export class CanvasGateway {
    @WebSocketServer() server!: Server;

    constructor(private readonly roomService: RoomService) {}

    @SubscribeMessage("create:event")
    async handleSetShape(@ConnectedSocket() client: Socket, @MessageBody() { room, event }: CreateShapeEvent) {
        if (!room) return { success: false, message: "Room is required" };

        await this.roomService.createShapeEvent(client, room, event);
    }

    @SubscribeMessage("create:connection")
    async handleCreateConnection(@ConnectedSocket() client: Socket, @MessageBody() { room, event }: CreateConnectionEvent) {
        if (!room) return { success: false, message: "Room is required" };

        await this.roomService.createConnectionEvent(client, room, event);
    }
}
