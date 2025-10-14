import Canvas from "@/components/canvas";
import Navbar from "@/components/rooms/room-navbar";
import ApiError from "@/components/ui/api-error";
import Loader from "@/components/ui/loader";
import { useCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import type { ApiResponse, Room } from "@/types/room";
import axios from "@/utils/axios";
import { renderShape } from "@/utils/canvas";
import { socket } from "@/utils/socket";
import { getNodes } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import Konva from "konva";
import { useEffect } from "react";
import { useParams } from "react-router-dom";

type RoomProps = {
    room: string;
    name: string;
    currUser: RoomUser;
    users: Record<string, string>;
    shapes: Record<string, string>;
};
type Response = ApiResponse<RoomProps>;

export default function RoomPage() {
    const { id } = useParams();

    const { data, isLoading, isError } = useQuery<Response>({
        queryKey: ["room", id],
        queryFn: async () => await axios.get(`/room/${id}`),
    });

    if (isLoading) return <Loader />;
    if (isError) return <ApiError />;

    if (data?.data) return <Room {...data.data} />;
}

function Room({ room, name, currUser, users }: RoomProps) {
    const setInitialData = useUserStore((state) => state.setInitialData);
    const createUser = useUserStore((state) => state.createUser);
    const deleteUser = useUserStore((state) => state.deleteUser);
    const resetUser = useUserStore((state) => state.resetUser);
    const setCurrentNode = useCanvasStore((state) => state.setCurrentNode);
    const { roomRef, contentLayerRef, trRef, arRef, isEditing } = useCanvas();

    useEffect(() => {
        setInitialData({ currUser, users });
        roomRef.current = room;

        socket.emit("join:room_private", { room, user: currUser });

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const layer = contentLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;

            if (!layer || !tr || !ar) return;

            const nodes: Konva.Shape[] = [];

            renderShape({ layer, event, nodes });

            if (getNodes(tr, ar).includes(nodes[0])) {
                tr.forceUpdate();
                ar.forceUpdate();
                setCurrentNode(null);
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
            <Navbar {...{ roomRef, isEditing, name }} />
            <Canvas />
        </>
    );
}
