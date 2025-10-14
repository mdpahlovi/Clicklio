import Canvas from "@/components/canvas";
import ShareModal from "@/components/canvas/share-modal";
import Navbar from "@/components/home/navbar";
import { Dialog } from "@/components/ui/dialog";
import { useCanvas } from "@/contexts/CanvasContext";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import { createShape, renderShape } from "@/utils/canvas";
import { delAllShapes, delShape, getAllShapes, setShape } from "@/utils/shapesDB";
import { socket, type SocketResponse } from "@/utils/socket";
import { getNodes, setTransformer } from "@/utils/utils";
import Konva from "konva";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

type JoinRoomResponse = { users: Record<string, string>; shapes: Record<string, string> };

export default function HomePage() {
    const [searchParam, setSearchParam] = useSearchParams();
    const room = searchParam.get("room");

    const { setCurrentObject } = useCanvasStore();
    const { currUser, createCurrUser, deleteCurrUser, createUser, deleteUser, resetUser } = useUserStore();
    const {
        roomRef,
        stageRef,
        contentLayerRef,
        trRef,
        arRef,
        handleEdit,
        handleDuplicate,
        handleDelete,
        applyRecordAction,
        startVideoChat,
    } = useCanvas();

    useEffect(() => {
        if (room) {
            let user = currUser;
            if (!user) user = createCurrUser(room, "USER");
            socket.emit("join:room", { room, user }, (response: SocketResponse<JoinRoomResponse>) => {
                if (response.success) {
                    delAllShapes();
                    Object.entries(response.data.users).forEach(([key, value]) => createUser(key, JSON.parse(value)));
                    Object.entries(response.data.shapes).forEach(([id, value]) => {
                        let contentLayer = contentLayerRef.current;
                        if (contentLayer) {
                            setShape(id, value);
                            createShape({ layer: contentLayer, shapeData: JSON.parse(value) });
                        }
                    });
                    roomRef.current = room;
                    startVideoChat(room);
                } else {
                    deleteCurrUser();
                    setSearchParam({});

                    getAllShapes().then((shapes) => {
                        shapes.forEach((shape) => {
                            let contentLayer = contentLayerRef.current;
                            if (contentLayer) {
                                createShape({ layer: contentLayer, shapeData: JSON.parse(shape) });
                            }
                        });
                    });
                }
            });
        } else {
            deleteCurrUser();

            getAllShapes().then((shapes) => {
                shapes.forEach((shape) => {
                    let contentLayer = contentLayerRef.current;
                    if (contentLayer) {
                        createShape({ layer: contentLayer, shapeData: JSON.parse(shape) });
                    }
                });
            });
        }

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const contentLayer = contentLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;

            if (!contentLayer || !tr || !ar) return;

            const nodes: Konva.Node[] = [];

            if (event.type === "DELETE") {
                delShape(event.shapeId);
            } else {
                setShape(event.shapeId, JSON.stringify(event.shapeData));
            }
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
        };
    }, []);

    return (
        <>
            <Dialog>
                <Navbar {...{ room }} />
                <ShareModal {...{ roomRef, startVideoChat }} />
            </Dialog>
            <Dialog>
                <Canvas {...{ roomRef, stageRef, handleEdit, handleDuplicate, handleDelete, applyRecordAction }} />
            </Dialog>
        </>
    );
}
