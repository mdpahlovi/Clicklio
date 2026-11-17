import Canvas from "@/components/canvas";
import Navbar from "@/components/rooms/room-navbar";
import { PendingComp } from "@/components/ui/pending-comp";
import { useCanvas, withCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { RoomUser } from "@/stores/room/useUserStore";
import { useUserStore } from "@/stores/room/useUserStore";
import type { ConnectionEvent, ShapeEvent } from "@/types";
import { validateSession } from "@/utils/auth";
import axios from "@/utils/axios";
import { renderConnection, renderShape } from "@/utils/canvas";
import { syncDbConnection, syncDbShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getOverlayNode, updateTransformer } from "@/utils/utils";
import { createFileRoute, redirect } from "@tanstack/react-router";
import type Konva from "konva";
import { useEffect } from "react";

type Response = {
    room: string;
    name: string;
    currUser: RoomUser;
    users: Record<string, string>;
    shapes: Record<string, string>;
};

export const Route = createFileRoute("/room/$id")({
    beforeLoad: async ({ params }) => {
        try {
            return await validateSession();
        } catch (error) {
            // Offline: the sign-in page is useless — fall back to the public canvas.
            if (!navigator.onLine) {
                throw redirect({ to: "/", search: { room: params.id } });
            }
            throw error;
        }
    },
    component: withCanvas(RoomPage),
    loader: async ({ params }): Promise<Response> => {
        const { id } = params;
        try {
            const response = await axios.get(`/room/${id}`);
            return response.data;
        } catch (error) {
            // Offline: use the local snapshot instead.
            if (!navigator.onLine) {
                throw redirect({ to: "/", search: { room: id } });
            }
            throw error;
        }
    },
    pendingComponent: PendingComp,
});

export default function RoomPage() {
    const { room, name, currUser, users } = Route.useLoaderData();
    const { user } = Route.useRouteContext();

    // Room canvases are shared workspaces, so keep them out of search indexes.
    useEffect(() => {
        document.title = "Clicklio | Shared Whiteboard Room";
        const robots = document.createElement("meta");
        robots.name = "robots";
        robots.content = "noindex, nofollow";
        document.head.appendChild(robots);
        return () => {
            document.head.removeChild(robots);
            document.title = "Clicklio — Virtual Collaborative Whiteboard";
        };
    }, []);

    const setInitialData = useUserStore((state) => state.setInitialData);
    const createUser = useUserStore((state) => state.createUser);
    const deleteUser = useUserStore((state) => state.deleteUser);
    const resetUser = useUserStore((state) => state.resetUser);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const { roomRef, stageRef, connectionRef } = useCanvas();

    useEffect(() => {
        setInitialData({ currUser, users });
        roomRef.current = room;

        socket.emit("join:room_private", { room, user: currUser });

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
            <Navbar {...{ user, name }} />
            <Canvas />
        </>
    );
}
