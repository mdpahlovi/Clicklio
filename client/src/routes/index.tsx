import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import type { RoomUser } from "@/stores/room/useUserStore";
import type { ConnectionEvent, ShapeEvent } from "@/types";
import type { SocketResponse } from "@/utils/socket";
import type Konva from "konva";
import Canvas from "@/components/canvas";
import Navbar from "@/components/home/navbar";
import { useCanvas, withCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore } from "@/stores/room/useUserStore";
import { createConnection, createShape, renderConnection, renderShape } from "@/utils/canvas";
import { getAllConnection, getAllShape, resetDatabase, syncDbConnection, syncDbShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getNodes, getOverlayNode, setTransformer } from "@/utils/utils";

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
    const { roomRef, stageRef, connectorRef, startSession } = useCanvas();

    useEffect(() => {
        if (room) {
            let roomUser = currUser;
            if (!roomUser) roomUser = createCurrUser(room, "VIEWER");
            socket.emit("join:room", { room, user: roomUser }, (response: SocketResponse<JoinRoomResponse>) => {
                if (response.success) {
                    resetDatabase();
                    Object.entries(response.data.users).forEach(([key, value]) => createUser(key, JSON.parse(value)));
                    Object.entries(response.data.shapes).forEach(([shapeId, value]) => {
                        const stage = stageRef.current;
                        const shapeData = JSON.parse(value);
                        if (stage) {
                            createShape({ stage, shapeData });
                            syncDbShape({ event: { type: "CREATE", shapeId, shapeData } });
                        }
                    });
                    Object.entries(response.data.connections).forEach(([connectionId, value]) => {
                        const connector = connectorRef.current;
                        const connectionData = JSON.parse(value);
                        if (connector) {
                            createConnection({ connector, connectionData });
                            syncDbConnection({ event: { type: "CREATE", connectionId, connectionData } });
                        }
                    });
                    roomRef.current = room;
                    startSession(room);
                } else {
                    deleteCurrUser();
                    navigate({ to: "/", search: {} });

                    getAllShape().then((shapes) => {
                        shapes.forEach((shapeData) => {
                            const stage = stageRef.current;
                            if (stage) createShape({ stage, shapeData });
                        });
                    });

                    getAllConnection().then((connections) => {
                        connections.forEach((connectionData) => {
                            const connector = connectorRef.current;
                            if (connector) createConnection({ connector, connectionData });
                        });
                    });
                }
            });
        } else {
            deleteCurrUser();

            getAllShape().then((shapes) => {
                shapes.forEach((shapeData) => {
                    const stage = stageRef.current;
                    if (stage) createShape({ stage, shapeData });
                });
            });

            getAllConnection().then((connections) => {
                connections.forEach((connectionData) => {
                    const connector = connectorRef.current;
                    if (connector) createConnection({ connector, connectionData });
                });
            });
        }

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const stage = stageRef.current;
            const connector = connectorRef.current;
            if (!stage || !connector) return;
            const tr = getOverlayNode(stage, "TR");
            const ar = getOverlayNode(stage, "AR");

            const nodes: Array<Konva.Shape | Konva.Group> = [];

            syncDbShape({ event });
            renderShape({ stage, connector, event, nodes });

            let shouldUpdateTr = false;
            const filterNodes: Array<Konva.Shape | Konva.Group> = [];
            for (const node of getNodes(tr, ar)) {
                if (Object.is(node, nodes[0])) {
                    shouldUpdateTr = true;
                    continue;
                }
                filterNodes.push(node);
            }

            if (shouldUpdateTr) {
                setTransformer(tr, ar, filterNodes, setSelectedNode);
            }
        });

        socket.on("create:connection", ({ event }: { event: ConnectionEvent }) => {
            const connector = connectorRef.current;
            if (!connector) return;

            syncDbConnection({ event });
            renderConnection({ connector, event });
        });

        return () => {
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
