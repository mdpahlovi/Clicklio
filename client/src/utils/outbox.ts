import type { ConnectionEvent, ShapeEvent } from "@/types";
import { socket } from "@/utils/socket";

/**
 * Queues canvas events emitted while the socket is disconnected (offline mode)
 * and replays them in order once the connection is restored.
 */
type OutboxItem = { kind: "shape"; room: string; event: ShapeEvent } | { kind: "connection"; room: string; event: ConnectionEvent };

const MAX_OUTBOX = 1000;

const outbox: Array<OutboxItem> = [];

export function enqueueShapeEvent(room: string, event: ShapeEvent) {
    if (outbox.length >= MAX_OUTBOX) outbox.shift();
    outbox.push({ kind: "shape", room, event });
}

export function enqueueConnectionEvent(room: string, event: ConnectionEvent) {
    if (outbox.length >= MAX_OUTBOX) outbox.shift();
    outbox.push({ kind: "connection", room, event });
}

export function flushOutbox() {
    if (!socket.connected || outbox.length === 0) return;

    for (const item of outbox.splice(0, outbox.length)) {
        if (item.kind === "shape") {
            socket.emit("create:event", { room: item.room, event: item.event });
        } else {
            socket.emit("create:connection", { room: item.room, event: item.event });
        }
    }
}

socket.on("connect", flushOutbox);
socket.io.on("reconnect", flushOutbox);
