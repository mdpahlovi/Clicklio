import Canvas from "@/components/canvas";
import Navbar from "@/components/rooms/room-navbar";
import ApiError from "@/components/ui/api-error";
import { Dialog } from "@/components/ui/dialog";
import Loader from "@/components/ui/loader";
import { useCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import type { ApiResponse, Room } from "@/types/room";
import axios from "@/utils/axios";
import { renderShape } from "@/utils/canvas";
import { socket } from "@/utils/socket";
import { getNodes, setTransformer } from "@/utils/utils";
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
    const { setCurrentObject } = useCanvasStore();
    const { setInitialData, createUser, deleteUser, resetUser } = useUserStore();
    const { roomRef, stageRef, contentLayerRef, trRef, arRef, isEditing, handleEdit, handleDuplicate, handleDelete, applyRecordAction } =
        useCanvas();

    useEffect(() => {
        setInitialData({ currUser, users });
        roomRef.current = room;

        socket.emit("join:room_private", { room, user: currUser });

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const contentLayer = contentLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;

            if (!contentLayer || !tr || !ar) return;

            const nodes: Konva.Node[] = [];

            renderShape({ layer: contentLayer, event, nodes });

            const fltNodes = getNodes(tr, ar).filter((node) => node.id() !== event.shapeId);
            setTransformer(tr, ar, fltNodes, setCurrentObject);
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
        <Dialog>
            <Navbar {...{ roomRef, isEditing, name }} />
            <Canvas {...{ roomRef, stageRef, handleEdit, handleDuplicate, handleDelete, applyRecordAction }} />
        </Dialog>
    );
}
