import Canvas from "@/components/canvas";
import RoomNavbar from "@/components/rooms/room-navbar";
import ApiError from "@/components/ui/api-error";
import Loader from "@/components/ui/loader";
import { useCanvas } from "@/hooks/useCanvas";
import { useShapesStore, type ShapeEvent } from "@/stores/canvas/useShapesStore";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ApiResponse, Room } from "@/types/room";
import axios from "@/utils/axios";
import { renderShape } from "@/utils/canvas";
import { socket } from "@/utils/socket";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useParams } from "react-router-dom";

type RoomProps = {
    room: Room;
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

function Room({ room, currUser, users }: RoomProps) {
    const { createShape, deleteShape, resetShapes } = useShapesStore();
    const { setInitialData, createUser, deleteUser, resetUser } = useUserStore();
    const { stageRef, layerRef, handleEdit, handleDuplicate, handleDelete, handleZoom, handleUndo, handleRedo } = useCanvas({
        room: room.id,
    });

    useEffect(() => {
        setInitialData({ currUser, users });

        socket.emit("join:room_private", { room: room.id, user: currUser });

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const layer = layerRef.current;
            if (layer) {
                renderShape({ layer, event, createShape, deleteShape });
            }
        });

        return () => {
            socket.emit("leave:room");
            socket.off("create:user");
            socket.off("delete:user");
            socket.off("create:event");
            resetUser();
            resetShapes();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <RoomNavbar {...{ room }} />
            <Canvas
                {...{
                    room: room.id,
                    device: null,
                    stageRef,
                    handleEdit,
                    handleDuplicate,
                    handleDelete,
                    handleZoom,
                    handleUndo,
                    handleRedo,
                }}
            />
        </>
    );
}
