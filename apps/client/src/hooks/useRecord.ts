import type { BuildRecord, ShapeEvent } from "@/types";
import { useCallback, useRef } from "react";
import { getReverseType } from "../utils/utils";

export type RecordEntry = {
    event: ShapeEvent[];
    inverseEvent: ShapeEvent[];
    timestamp: number;
};

export function useRecord() {
    const recordRef = useRef<RecordEntry[]>([]);
    const indexRef = useRef(-1);

    const handleBuildRecord = useCallback((prop: BuildRecord) => {
        let event: ShapeEvent[] = [];
        let inverseEvent: ShapeEvent[] = [];

        if (prop.kind === "action") {
            for (const shape of prop.shapes) {
                event.push({
                    type: prop.type,
                    shapeId: shape.id(),
                    shapeData: prop.type === "DELETE" ? null : shape.toObject(),
                });
                inverseEvent.push({
                    type: getReverseType(prop.type),
                    shapeId: shape.id(),
                    shapeData: getReverseType(prop.type) === "DELETE" ? null : shape.toObject(),
                });
            }
        } else if (prop.kind === "record") {
            event = prop.nextRecord;
            inverseEvent = prop.prevRecord;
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
