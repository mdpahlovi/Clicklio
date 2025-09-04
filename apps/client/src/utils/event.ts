import { useAuthState } from "@/stores/auth/useAuthStore";
import { useShapesStore, type ShapeEvent } from "@/stores/canvas/useShapesStore";
import type { StoreCreateEvent } from "@/types";
import { socket } from "./socket";

export const handleCreateEvent = ({ action, object }: StoreCreateEvent) => {
    const id = useAuthState.getState().user?.id;

    const wPathname = document.location.pathname.split("/");
    const isPrivate = !!id && wPathname.some((path) => path === "room");
    const searchParam = new URLSearchParams(document.location.search);

    const room = isPrivate ? wPathname.at(-1) : searchParam.get("room");

    const shapeEvent: ShapeEvent = {
        type: action,
        shapeId: object.id(),
        shapeData: action === "DELETE" ? null : object.toObject(),
    };

    useShapesStore.getState().createEvent(shapeEvent);

    // emit event to server
    if (socket.connected && room) {
        socket.emit("create:event", { room, event: shapeEvent });
    }
};
