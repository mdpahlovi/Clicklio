import Canvas from "@/components/canvas";
import Navbar from "@/components/home/navbar";
import { useCanvas, withCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { RoomUser } from "@/stores/room/useUserStore";
import { useUserStore } from "@/stores/room/useUserStore";
import type { ConnectionEvent, ShapeEvent } from "@/types";
import { createShape, renderConnection, renderShape } from "@/utils/canvas";
import {
    buildConnectionEvent,
    buildShapeEvent,
    getAllConnection,
    getAllShape,
    resetDatabase,
    syncDbConnection,
    syncDbShape,
} from "@/utils/shapesDB";
import type { SocketResponse } from "@/utils/socket";
import { socket } from "@/utils/socket";
import { getOverlayNode, updateTransformer } from "@/utils/utils";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type Konva from "konva";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
    validateSearch: (search: Record<string, string | undefined>) => {
        return search.room ? { room: search.room } : {};
    },
    component: withCanvas(HomePage),
});

type JoinRoomResponse = { users: Record<string, string>; shapes: Record<string, string>; connections: Record<string, string> };

export default function HomePage() {
    const navigate = useNavigate();
    const { room } = Route.useSearch();

    const currUser = useUserStore((state) => state.currUser);
    const createCurrUser = useUserStore((state) => state.createCurrUser);
    const deleteCurrUser = useUserStore((state) => state.deleteCurrUser);
    const createUser = useUserStore((state) => state.createUser);
    const deleteUser = useUserStore((state) => state.deleteUser);
    const resetUser = useUserStore((state) => state.resetUser);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const { roomRef, stageRef, connectionRef } = useCanvas();

    // Shared room links (?room=) are workspaces, so keep them out of search indexes.
    useEffect(() => {
        if (!room) return;
        document.title = "Clicklio | Shared Whiteboard Room";
        const robots = document.createElement("meta");
        robots.name = "robots";
        robots.content = "noindex, nofollow";
        document.head.appendChild(robots);
        return () => {
            document.head.removeChild(robots);
            document.title = "Clicklio — Virtual Collaborative Whiteboard";
        };
    }, [room]);

    useEffect(() => {
        const renderCurrData = async () => {
            const shapes = await getAllShape();
            for (const event of buildShapeEvent(shapes)) {
                const stage = stageRef.current;
                if (stage) createShape({ stage, event });
            }

            const connections = await getAllConnection();
            for (const event of buildConnectionEvent(connections)) {
                const connection = connectionRef.current;
                if (connection) renderConnection({ connection, event });
            }
        };

        let joined = false;
        let joinFallback: ReturnType<typeof setTimeout> | undefined;

        if (room) {
            let roomUser = currUser;
            if (!roomUser) roomUser = createCurrUser(room, "VIEWER");

            if (!navigator.onLine) {
                // Restore the local snapshot instead of joining.
                roomRef.current = room;
                renderCurrData();
            } else {
                // Fall back to the local snapshot if the join never resolves.
                joinFallback = setTimeout(() => {
                    if (!joined && !socket.connected) renderCurrData();
                }, 8000);

                socket.emit("join:room", { room, user: roomUser }, (response: SocketResponse<JoinRoomResponse>) => {
                    if (response.success) {
                        joined = true;
                        resetDatabase();
                        Object.entries(response.data.users).forEach(([key, value]) => createUser(key, JSON.parse(value)));
                        for (const event of buildShapeEvent(response.data.shapes)) {
                            const stage = stageRef.current;
                            if (stage) {
                                syncDbShape({ event });
                                createShape({ stage, event });
                            }
                        }
                        for (const event of buildConnectionEvent(response.data.connections)) {
                            const connection = connectionRef.current;
                            if (connection) {
                                syncDbConnection({ event });
                                renderConnection({ connection, event });
                            }
                        }
                        roomRef.current = room;
                    } else {
                        deleteCurrUser();
                        renderCurrData();
                        navigate({ to: "/", search: {} });
                    }
                });
            }
        } else {
            deleteCurrUser();
            renderCurrData();
        }

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const stage = stageRef.current;
            const connection = connectionRef.current;
            if (!stage || !connection) return;
            const tr = getOverlayNode(stage, "TR");
            const ar = getOverlayNode(stage, "AR");

            const nodes: Array<Konva.Shape | Konva.Group> = [];

            syncDbShape({ event });
            renderShape({ stage, connection, event, nodes });

            updateTransformer(tr, ar, nodes[0], setSelectedNode);
        });

        socket.on("create:connection", ({ event }: { event: ConnectionEvent }) => {
            const connection = connectionRef.current;
            if (!connection) return;

            syncDbConnection({ event });
            renderConnection({ connection, event });
        });

        return () => {
            clearTimeout(joinFallback);
            socket.emit("leave:room");
            socket.off("create:user");
            socket.off("delete:user");
            socket.off("create:event");
            socket.off("create:connection");
            resetUser();
            roomRef.current = null;
        };
    }, []);

    return (
        <>
            <Navbar {...{ room }} />
            <Canvas />
        </>
    );
}
