import type { ShapeEvent } from "@/types";
import { useCallback, useRef } from "react";
import type { BuildRecords } from "./useCanvas";

export type RecordEntry = {
    event: ShapeEvent[];
    inverseEvent: ShapeEvent[];
    timestamp: number;
};

export type RecordApi = {
    handleBuildRecord: (event: BuildRecords) => void;
    undo: () => ShapeEvent[] | null;
    redo: () => ShapeEvent[] | null;

    canUndo: () => boolean;
    canRedo: () => boolean;
};

export function useRecord(): RecordApi {
    const recordRef = useRef<RecordEntry[]>([]);
    const indexRef = useRef(-1);

    const handleBuildRecord = useCallback(({ type, shapes, prevRecord }: BuildRecords) => {
        let event: ShapeEvent[] = [];
        let inverseEvent: ShapeEvent[] = [];
        switch (type) {
            case "CREATE":
                event = shapes.map((shape) => {
                    return {
                        type,
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    };
                });
                inverseEvent = shapes.map((shape) => {
                    return {
                        type: "DELETE",
                        shapeId: shape.id(),
                        shapeData: null,
                    };
                });
                break;
            case "UPDATE":
                event = shapes.map((shape) => {
                    return {
                        type,
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    };
                });
                if (prevRecord) {
                    inverseEvent = prevRecord;
                } else {
                    inverseEvent = shapes.map((shape) => {
                        return {
                            type: "UPDATE",
                            shapeId: shape.id(),
                            shapeData: shape.toObject(),
                        };
                    });
                }
                break;
            case "DELETE":
                event = shapes.map((shape) => {
                    return {
                        type,
                        shapeId: shape.id(),
                        shapeData: null,
                    };
                });
                inverseEvent = shapes.map((shape) => {
                    return {
                        type: "CREATE",
                        shapeId: shape.id(),
                        shapeData: shape.toObject(),
                    };
                });
                break;
        }

        if (event.length && inverseEvent.length && event.length === inverseEvent.length) {
            const record = recordRef.current;
            let idx = indexRef.current;

            if (idx < record.length - 1) {
                record.splice(idx + 1);
            }

            record.push({
                event,
                inverseEvent,
                timestamp: Date.now(),
            });

            if (record.length > 100) {
                record.shift();
            }

            indexRef.current = record.length - 1;
        }
    }, []);

    const undo = useCallback((): ShapeEvent[] | null => {
        const idx = indexRef.current;
        if (idx < 0) return null;

        const entry = recordRef.current[idx];
        indexRef.current = idx - 1;
        return entry.inverseEvent;
    }, []);

    const redo = useCallback((): ShapeEvent[] | null => {
        const record = recordRef.current;
        const idx = indexRef.current;

        if (idx >= record.length - 1) return null;

        const entry = record[idx + 1];
        indexRef.current = idx + 1;
        return entry.event;
    }, []);

    const canUndo = useCallback(() => indexRef.current >= 0, []);
    const canRedo = useCallback(() => indexRef.current < recordRef.current.length - 1, []);

    return {
        handleBuildRecord,
        undo,
        redo,
        canUndo,
        canRedo,
    };
}
