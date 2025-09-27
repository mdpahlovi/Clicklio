import Canvas from "@/components/canvas";
import ShareModal from "@/components/canvas/share-modal";
import Navbar from "@/components/home/navbar";
import { useCanvas } from "@/hooks/useCanvas";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import type { ShapeEvent } from "@/types";
import { createShape, renderShape } from "@/utils/canvas";
import { delAllShapes, delShape, getAllShapes, setShape } from "@/utils/shapesDB";
import { socket, type SocketResponse } from "@/utils/socket";
import { setTransformer } from "@/utils/utils";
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

    const { setCurrentObject } = useCanvasStore();
    const { currUser, createCurrUser, deleteCurrUser, createUser, deleteUser, resetUser } = useUserStore();
    const { stageRef, controlLayerRef, contentLayerRef, isEditing, handleEdit, handleDuplicate, handleDelete, handleZoom, handleUndoRedo } =
        useCanvas({ room });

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
                console.log(shapes);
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
            let controlLayer = controlLayerRef.current;
            let contentLayer = contentLayerRef.current;
            if (controlLayer && contentLayer) {
                const nodes: Konva.Node[] = [];

                const tr = controlLayer.findOne("Transformer") as Konva.Transformer;
                const a1 = controlLayer.findOne(".Anchor_1") as Konva.Circle;
                const a2 = controlLayer.findOne(".Anchor_2") as Konva.Circle;

                if (!tr || !a1 || !a2) return;

                if (event.type === "DELETE") {
                    delShape(event.shapeId);
                } else {
                    setShape(event.shapeId, JSON.stringify(event.shapeData));
                }
                renderShape({ layer: contentLayer, event, nodes });

                if (a1.getAttr("shapeId") === event.shapeId) {
                    setTransformer(tr, a1, a2, [], setCurrentObject);
                } else if (tr.getNodes().length) {
                    let fltNodes = tr.getNodes().filter((node) => node.id() !== event.shapeId);
                    setTransformer(tr, a1, a2, fltNodes, setCurrentObject);
                }
            }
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
            <Canvas {...{ room, device, stageRef, isEditing, handleEdit, handleDuplicate, handleDelete, handleZoom, handleUndoRedo }} />

            <ShareModal {...{ layerRef: contentLayerRef, isOpen, setIsOpen }} />
        </div>
    );
}
