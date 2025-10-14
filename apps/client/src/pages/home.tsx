import Canvas from "@/components/canvas";
import ShareModal from "@/components/canvas/share-modal";
import Navbar from "@/components/home/navbar";
import { Dialog } from "@/components/ui/dialog";
import { useCanvas } from "@/contexts/CanvasContext";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import { createShape, renderShape } from "@/utils/canvas";
import { delAllShapes, delShape, getAllShapes, setShape } from "@/utils/shapesDB";
import { socket, type SocketResponse } from "@/utils/socket";
import Konva from "konva";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

type JoinRoomResponse = { users: Record<string, string>; shapes: Record<string, string> };

export default function HomePage() {
    const [searchParam, setSearchParam] = useSearchParams();
    const room = searchParam.get("room");

    const currUser = useUserStore((state) => state.currUser);
    const createCurrUser = useUserStore((state) => state.createCurrUser);
    const deleteCurrUser = useUserStore((state) => state.deleteCurrUser);
    const createUser = useUserStore((state) => state.createUser);
    const deleteUser = useUserStore((state) => state.deleteUser);
    const resetUser = useUserStore((state) => state.resetUser);
    const { roomRef, contentLayerRef, trRef, arRef, startVideoChat } = useCanvas();

    useEffect(() => {
        if (room) {
            let user = currUser;
            if (!user) user = createCurrUser(room, "USER");
            socket.emit("join:room", { room, user }, (response: SocketResponse<JoinRoomResponse>) => {
                if (response.success) {
                    delAllShapes();
                    Object.entries(response.data.users).forEach(([key, value]) => createUser(key, JSON.parse(value)));
                    Object.entries(response.data.shapes).forEach(([id, value]) => {
                        let layer = contentLayerRef.current;
                        if (layer) {
                            createShape({ layer, shapeData: JSON.parse(value) });
                            setShape(id, value);
                        }
                    });
                    roomRef.current = room;
                    startVideoChat(room);
                } else {
                    deleteCurrUser();
                    setSearchParam({});

                    getAllShapes().then((shapes) => {
                        shapes.forEach((shape) => {
                            let layer = contentLayerRef.current;
                            if (layer) {
                                createShape({ layer, shapeData: JSON.parse(shape) });
                            }
                        });
                    });
                }
            });
        } else {
            deleteCurrUser();

            getAllShapes().then((shapes) => {
                shapes.forEach((shape) => {
                    let layer = contentLayerRef.current;
                    if (layer) {
                        createShape({ layer, shapeData: JSON.parse(shape) });
                    }
                });
            });
        }

        socket.on("create:user", ({ key, value }: { key: string; value: RoomUser }) => createUser(key, value));
        socket.on("delete:user", ({ key }: { key: string }) => deleteUser(key));

        socket.on("create:event", ({ event }: { event: ShapeEvent }) => {
            const layer = contentLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;

            if (!layer || !tr || !ar) return;

            const nodes: Konva.Shape[] = [];

            if (event.type === "DELETE") {
                delShape(event.shapeId);
            } else {
                setShape(event.shapeId, JSON.stringify(event.shapeData));
            }
            renderShape({ layer, event, nodes });

            if (tr.getNodes()) tr.forceUpdate();
            if (ar.getLine()) ar.updateAnchor();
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
            <Dialog>
                <Navbar {...{ room }} />
                <ShareModal {...{ roomRef, startVideoChat }} />
            </Dialog>
            <Dialog>
                <Canvas />
            </Dialog>
        </>
    );
}
