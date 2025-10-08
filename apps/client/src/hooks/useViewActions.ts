import { Anchor } from "@/constants/konva/Anchor";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { renderShape } from "@/utils/canvas";
import { delShape, setShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { setTransformer } from "@/utils/utils";
import Konva from "konva";
import React, { useCallback } from "react";
import { useRecord } from "./useRecord";

type ViewActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    room: string | null;
};

export function useViewActions({ stageRef, controlLayerRef, contentLayerRef, room }: ViewActionsProps) {
    const { zoom, setZoom, setCurrentObject } = useCanvasStore();
    const { undo, redo, canUndo, canRedo, handleBuildRecord } = useRecord();

    const handleZoom = useCallback(
        (type: "zoomIn" | "zoomOut" | "resetZoom") => {
            const stage = stageRef.current;
            if (!stage) return;

            switch (type) {
                case "zoomIn": {
                    const newZoom = Math.min(zoom + 10, 1000);
                    stage.scale({ x: newZoom / 100, y: newZoom / 100 });
                    setZoom(newZoom);
                    break;
                }
                case "zoomOut": {
                    const newZoom = Math.max(zoom - 10, 10);
                    stage.scale({ x: newZoom / 100, y: newZoom / 100 });
                    setZoom(newZoom);
                    break;
                }
                case "resetZoom":
                    stage.scale({ x: 1, y: 1 });
                    stage.position({ x: 0, y: 0 });
                    setZoom(100);
                    break;
            }
        },
        [zoom],
    );

    const handleUndoRedo = useCallback(
        (action: "undo" | "redo") => {
            const contentLayer = contentLayerRef.current;
            const controlLayer = controlLayerRef.current;

            const canPerformAction = action === "undo" ? canUndo() : canRedo();
            if (!contentLayer || !controlLayer || !canPerformAction) return;

            const historyEvent = action === "undo" ? undo() : redo();

            if (historyEvent && historyEvent.length > 0) {
                const nodes: Konva.Node[] = [];

                const tr = controlLayer.findOne<Konva.Transformer>("Transformer");
                const ar = controlLayer.findOne<Anchor>("Anchor");

                if (!tr || !ar) return;

                for (const event of historyEvent) {
                    if (event.type === "DELETE") {
                        delShape(event.shapeId);
                    } else {
                        setShape(event.shapeId, JSON.stringify(event.shapeData));
                    }
                    renderShape({ layer: contentLayer, event, nodes });

                    if (socket.connected && room) {
                        socket.emit("create:event", { room, event });
                    }
                }

                if (historyEvent[0].type === "DELETE") {
                    setTransformer(tr, ar, [], setCurrentObject);
                } else {
                    setTransformer(tr, ar, nodes, setCurrentObject);
                }
            }
        },
        [room],
    );

    return {
        handleZoom,
        handleUndoRedo,
        handleBuildRecord,
    };
}
