import { useAuthState } from "@/stores/auth/useAuthStore";
import { useRecordStore } from "@/stores/canvas/useRecordStore";
import { useShapesStore, type ShapeEvent } from "@/stores/canvas/useShapesStore";
import type { BuildRecord, CreateEvent } from "@/types";
import { socket } from "./socket";

export const handleCreateEvent = ({ action, object }: CreateEvent) => {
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

    if (socket.connected && room) {
        socket.emit("create:event", { room, event: shapeEvent });
    }
};

export const handleBuildRecord = ({ action, record, prevRecord }: BuildRecord) => {
    let event: ShapeEvent[] = [];
    let inverseEvent: ShapeEvent[] = [];
    switch (action) {
        case "CREATE":
            event = record.map((object) => {
                return {
                    type: action,
                    shapeId: object.id(),
                    shapeData: object.toObject(),
                };
            });
            inverseEvent = record.map((object) => {
                return {
                    type: "DELETE",
                    shapeId: object.id(),
                    shapeData: null,
                };
            });
            break;
        case "UPDATE":
            if (prevRecord) {
                event = record.map((object) => {
                    return {
                        type: action,
                        shapeId: object.id(),
                        shapeData: object.toObject(),
                    };
                });
                inverseEvent = prevRecord;
            }
            break;
        case "DELETE":
            event = record.map((object) => {
                return {
                    type: action,
                    shapeId: object.id(),
                    shapeData: null,
                };
            });
            inverseEvent = record.map((object) => {
                return {
                    type: "CREATE",
                    shapeId: object.id(),
                    shapeData: object.toObject(),
                };
            });
            break;
    }

    if (event.length > 0 && inverseEvent.length > 0) {
        useRecordStore.getState().buildRecord(event, inverseEvent);
    }
};
