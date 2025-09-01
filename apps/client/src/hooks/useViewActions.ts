import { useCanvasState } from "@/stores/canvas/useCanvasState";
import { useEventStore } from "@/stores/canvas/useEventStore";
import { handleCreateEvent } from "@/utils/event";
import Konva from "konva";
import React, { useCallback } from "react";

export function useViewActions({ stageRef }: { stageRef: React.RefObject<Konva.Stage | null> }) {
    const { createEvent } = useEventStore();
    const { zoom, setZoom } = useCanvasState();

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
        handleCreateEvent({
            action: "UNDO",
            object: null,
            createEvent,
        });
    }, []);

    const handleRedo = useCallback(() => {
        handleCreateEvent({
            action: "REDO",
            object: null,
            createEvent,
        });
    }, []);

    return {
        handleZoom,
        handleUndo,
        handleRedo,
    };
}
