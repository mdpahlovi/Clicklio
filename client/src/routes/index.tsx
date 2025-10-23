import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import type { RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import type { SocketResponse } from "@/utils/socket";
import type Konva from "konva";
import Canvas from "@/components/canvas";
import Navbar from "@/components/home/navbar";
import { useCanvas, withCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore } from "@/stores/room/useUserStore";
import { createShape, renderShape } from "@/utils/canvas";
import { delAllShape, delShape, getAllShape, setShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getNodes, setTransformer } from "@/utils/utils";

export const Route = createFileRoute("/")({
    validateSearch: (search: Record<string, string | undefined>) => {
        return search.room ? { room: search.room } : {};
    },
    component: withCanvas(HomePage),
});

type JoinRoomResponse = { users: Record<string, string>; shapes: Record<string, string> };

export default function HomePage() {
    const navigate = useNavigate();
    const { room } = Route.useSearch();
    const { user } = Route.useRouteContext();

    const currUser = useUserStore((state) => state.currUser);
    const createCurrUser = useUserStore((state) => state.createCurrUser);
    const deleteCurrUser = useUserStore((state) => state.deleteCurrUser);
    const createUser = useUserStore((state) => state.createUser);
    const deleteUser = useUserStore((state) => state.deleteUser);
    const resetUser = useUserStore((state) => state.resetUser);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const { roomRef, contentLayerRef, sessionLayerRef, trRef, arRef, startVideoChat } = useCanvas();

    useEffect(() => {
        if (room) {
            let roomUser = currUser;
            if (!roomUser) roomUser = createCurrUser(room, "VIEWER");
            socket.emit("join:room", { room, user: roomUser }, (response: SocketResponse<JoinRoomResponse>) => {
                if (response.success) {
                    delAllShape();
                    Object.entries(response.data.users).forEach(([key, value]) => createUser(key, JSON.parse(value)));
                    Object.entries(response.data.shapes).forEach(([id, value]) => {
                        const layer = contentLayerRef.current;
                        const shapeData = JSON.parse(value);
                        if (layer) {
                            createShape({ layer, shapeData });
                            setShape(id, shapeData);
                        }
                    });
                    roomRef.current = room;
                    startVideoChat(room);
                } else {
                    deleteCurrUser();
                    navigate({ to: "/", search: {} });

                    getAllShape().then((shapes) => {
                        shapes.forEach((shapeData) => {
                            const layer = contentLayerRef.current;
                            if (layer) {
                                createShape({ layer, shapeData });
                            }
                        });
                    });
                }
            });
        } else {
            deleteCurrUser();

            getAllShape().then((shapes) => {
                shapes.forEach((shapeData) => {
                    const layer = contentLayerRef.current;
                    if (layer) {
                        createShape({ layer, shapeData });
                    }
                });
            });
        }

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const contentLayer = contentLayerRef.current;
            const sessionLayer = sessionLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;

            if (!contentLayer || !sessionLayer || !tr || !ar) return;

            const nodes: Array<Konva.Shape> = [];

            if (event.type === "DELETE") {
                delShape(event.shapeId);
            } else {
                setShape(event.shapeId, event.shapeData);
            }
            renderShape({ contentLayer, sessionLayer, event, nodes });

            let shouldUpdateTr = false;
            const filterNodes: Array<Konva.Shape> = [];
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

        return () => {
            socket.emit("leave:room");
            socket.off("create:user");
            socket.off("delete:user");
            socket.off("create:event");
            resetUser();
            roomRef.current = null;
        };
    }, []);

    return (
        <>
            <Navbar {...{ user, room }} />
            <Canvas />
        </>
    );
}
