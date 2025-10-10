import { Anchor } from "@/constants/konva/Anchor";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { renderShape } from "@/utils/canvas";
import { delShape, setShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { round, setTransformer } from "@/utils/utils";
import Konva from "konva";
import React, { useCallback } from "react";
import { useRecord } from "./useRecord";

type ViewActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    trRef: React.RefObject<Konva.Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
    room: string | null;
};

export function useViewActions({ stageRef, contentLayerRef, trRef, arRef, room }: ViewActionsProps) {
    const { setCurrentObject } = useCanvasStore();
    const { undo, redo, canUndo, canRedo, handleBuildRecord } = useRecord();

    const handleZoom = useCallback((type: "zoomIn" | "zoomOut" | "resetZoom") => {
        const stage = stageRef.current;
        if (!stage) return;

        const oldZoom = stage.scaleX();

        switch (type) {
            case "zoomIn": {
                const newZoom = round(Math.min(oldZoom + 0.1, 10));
                stage.scale({ x: newZoom, y: newZoom });
                break;
            }
            case "zoomOut": {
                const newZoom = round(Math.max(oldZoom - 0.1, 0.1));
                stage.scale({ x: newZoom, y: newZoom });
                break;
            }
            case "resetZoom":
                stage.scale({ x: 1, y: 1 });
                stage.position({ x: 0, y: 0 });
                break;
        }
    }, []);

    const handleUndoRedo = useCallback(
        (action: "undo" | "redo") => {
            const contentLayer = contentLayerRef.current;
            const tr = trRef.current;
            const ar = arRef.current;
            const canPerformAction = action === "undo" ? canUndo() : canRedo();

            if (!contentLayer || !tr || !ar || !canPerformAction) return;

            const historyEvent = action === "undo" ? undo() : redo();

            if (historyEvent && historyEvent.length > 0) {
                const nodes: Konva.Node[] = [];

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
