import Canvas from "@/components/canvas";
import ShareModal from "@/components/canvas/share-modal";
import Navbar from "@/components/home/navbar";
import { useCanvas } from "@/hooks/useCanvas";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import { renderShape } from "@/utils/canvas";
import { socket, type SocketResponse } from "@/utils/socket";
import Konva from "konva";
import type { Device } from "mediasoup-client";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

type JoinRoomResponse = { users: Record<string, string>; shapes: Record<string, string> };

export default function HomePage() {
    const [isOpen, setIsOpen] = useState(false);
    const [device, setDevice] = useState<Device | null>(null);

    const [searchParam, setSearchParam] = useSearchParams();
    const room = searchParam.get("room");

    const { currUser, createCurrUser, deleteCurrUser, createUser, deleteUser, resetUser } = useUserStore();
    const {
        stageRef,
        controlLayerRef,
        contentLayerRef,
        isEditing,
        handleEdit,
        handleDuplicate,
        handleDelete,
        handleZoom,
        handleUndo,
        handleRedo,
    } = useCanvas({
        room,
    });

    useEffect(() => {
        if (room) {
            let user = currUser;
            if (!user) user = createCurrUser(room, "USER");
            socket.emit("join:room", { room, user }, (response: SocketResponse<JoinRoomResponse>) => {
                if (response.success) {
                    Object.entries(response.data.users).forEach(([key, value]) => createUser(key, JSON.parse(value)));
                    Object.entries(response.data.shapes).forEach(([__, value]) => {
                        let contentLayer = contentLayerRef.current;
                        if (contentLayer) {
                            contentLayer.add(Konva.Node.create(JSON.parse(value), undefined));
                        }
                    });
                } else {
                    deleteCurrUser();
                    setSearchParam({});
                }
            });
        } else {
            deleteCurrUser();
        }

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            let controlLayer = controlLayerRef.current;
            let contentLayer = contentLayerRef.current;
            if (controlLayer && contentLayer) renderShape({ controlLayer, contentLayer, event });
        });

        return () => {
            socket.emit("leave:room");
            socket.off("create:user");
            socket.off("delete:user");
            socket.off("create:event");
            resetUser();
        };
    }, []);

    return (
        <div>
            <Navbar {...{ room, device, setIsOpen, setDevice }} />
            <Canvas
                {...{
                    room,
                    device,
                    stageRef,
                    isEditing,
                    handleEdit,
                    handleDuplicate,
                    handleDelete,
                    handleZoom,
                    handleUndo,
                    handleRedo,
                }}
            />

            <ShareModal {...{ stageRef, isOpen, setIsOpen }} />
        </div>
    );
}
