import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useRecordStore } from "@/stores/canvas/useRecordStore";
import { renderShape } from "@/utils/canvas";
import { socket } from "@/utils/socket";
import Konva from "konva";
import React, { useCallback } from "react";

type ViewActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    room: string | null;
};

export function useViewActions({ stageRef, controlLayerRef, contentLayerRef, room }: ViewActionsProps) {
    const { zoom, setZoom } = useCanvasStore();
    const { undo, redo, canUndo, canRedo } = useRecordStore();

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

    const handleUndo = useCallback(() => {
        const contentLayer = contentLayerRef.current;
        const controlLayer = controlLayerRef.current;
        if (!contentLayer || !controlLayer || !canUndo()) return;

        const undoEvent = undo();
        if (undoEvent) {
            undoEvent.forEach((event) => {
                renderShape({ controlLayer, contentLayer, event });

                if (socket.connected && room) {
                    socket.emit("create:event", { room, event });
                }
            });
        }
    }, [room]);

    const handleRedo = useCallback(() => {
        const contentLayer = contentLayerRef.current;
        const controlLayer = controlLayerRef.current;
        if (!contentLayer || !controlLayer || !canRedo()) return;

        const redoEvent = redo();
        if (redoEvent) {
            redoEvent.forEach((event) => {
                renderShape({ controlLayer, contentLayer, event });

                if (socket.connected && room) {
                    socket.emit("create:event", { room, event });
                }
            });
        }
    }, [room]);

    return {
        handleZoom,
        handleUndo,
        handleRedo,
    };
}
