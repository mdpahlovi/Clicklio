import { useAuthState } from "@/stores/auth/useAuthStore";
import { useEventStore, type ShapeEvent } from "@/stores/canvas/useEventStore";
import type { StoreCreateEvent } from "@/types";
import { v4 as uuid } from "uuid";
import { socket } from "./socket";

export const handleCreateEvent = ({ action, object }: StoreCreateEvent) => {
    const auth = useAuthState.getState().user?.id;

    const wPathname = document.location.pathname.split("/");
    const isPrivate = !!auth && wPathname.some((path) => path === "room");
    const searchParams = new URLSearchParams(document.location.search);

    const room = isPrivate ? wPathname.at(-1) : searchParams.get("room");

    const eventId = uuid();
    const timestamp = new Date().toISOString();

    const shapeEvent: ShapeEvent = {
        id: eventId,
        type: action,
        shapeId: object.id(),
        shapeData: action === "DELETE" ? null : object.toObject(),
        timestamp,
    };

    useEventStore.getState().createEvent(shapeEvent, isPrivate);

    // emit event to server
    if (socket.connected && room) {
        socket.emit("create:event", { room, event: shapeEvent, isPrivate });
    }
};
