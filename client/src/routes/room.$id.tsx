import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import type { RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import type Konva from "konva";
import Canvas from "@/components/canvas";
import Navbar from "@/components/rooms/room-navbar";
import Loader from "@/components/ui/loader";
import { useCanvas, withCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore } from "@/stores/room/useUserStore";
import axios from "@/utils/axios";
import { renderShape } from "@/utils/canvas";
import { socket } from "@/utils/socket";
import { getNodes, setTransformer } from "@/utils/utils";

type Response = {
    room: string;
    name: string;
    currUser: RoomUser;
    users: Record<string, string>;
    shapes: Record<string, string>;
};

export const Route = createFileRoute("/room/$id")({
    beforeLoad: ({ context }) => {
        if (!context.user) {
            throw redirect({ to: "/signin" });
        } else if (!context.user.emailVerified) {
            throw redirect({ to: "/verify-email", search: { user: context.user.email, type: "signup" } });
        } else {
            return context;
        }
    },
    component: withCanvas(RoomPage),
    loader: async ({ params }): Promise<Response> => {
        const { id } = params;
        const response = await axios.get(`/room/${id}`);
        return response.data;
    },
    pendingComponent: Loader,
});

export default function RoomPage() {
    const { room, name, currUser, users } = Route.useLoaderData();
    const { user } = Route.useRouteContext();

    const setInitialData = useUserStore((state) => state.setInitialData);
    const createUser = useUserStore((state) => state.createUser);
    const deleteUser = useUserStore((state) => state.deleteUser);
    const resetUser = useUserStore((state) => state.resetUser);
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const { roomRef, contentLayerRef, sessionLayerRef, trRef, arRef } = useCanvas();

    useEffect(() => {
        setInitialData({ currUser, users });
        roomRef.current = room;

        socket.emit("join:room_private", { room, user: currUser });

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const contentLayer = contentLayerRef.current;
            const sessionLayer = sessionLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;

            if (!contentLayer || !sessionLayer || !tr || !ar) return;

            const nodes: Array<Konva.Shape> = [];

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
            <Navbar {...{ user, name }} />
            <Canvas />
        </>
    );
}
