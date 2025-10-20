import { useCallback, useRef } from "react";
import type { Anchor, Transformer } from "@/constants/konva";
import type { BuildRecord, ShapeEvent } from "@/types";
import type Konva from "konva";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { renderShape } from "@/utils/canvas";
import { delShape, setShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getReverseType, setTransformer } from "@/utils/utils";

export type RecordEntry = {
    event: Array<ShapeEvent>;
    inverseEvent: Array<ShapeEvent>;
    timestamp: number;
};

type RecordActionsProps = {
    roomRef: React.RefObject<string | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    trRef: React.RefObject<Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
};

export function useRecordActions({ roomRef, contentLayerRef, sessionLayerRef, trRef, arRef }: RecordActionsProps) {
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);

    const recordRef = useRef<Array<RecordEntry>>([]);
    const indexRef = useRef(-1);

    const handleBuildRecord = useCallback((prop: BuildRecord) => {
        let event: Array<ShapeEvent> = [];
        let inverseEvent: Array<ShapeEvent> = [];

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
        } else {
            event = prop.nextRecord;
            inverseEvent = prop.prevRecord;
        }

        if (event.length && inverseEvent.length && event.length === inverseEvent.length) {
            const record = recordRef.current;
            const index = indexRef.current;

            if (index < record.length - 1) {
                record.splice(index + 1);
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

    const undo = useCallback((): Array<ShapeEvent> | null => {
        const record = recordRef.current;
        const index = indexRef.current;

        if (index < 0) return null;

        const entry = record[index];
        indexRef.current = index - 1;
        return entry.inverseEvent;
    }, []);

    const redo = useCallback((): Array<ShapeEvent> | null => {
        const record = recordRef.current;
        const index = indexRef.current;

        if (index >= record.length - 1) return null;

        const entry = record[index + 1];
        indexRef.current = index + 1;
        return entry.event;
    }, []);

    const applyRecordAction = useCallback((action: "undo" | "redo") => {
        const contentLayer = contentLayerRef.current;
        const sessionLayer = sessionLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;

        if (!contentLayer || !sessionLayer || !tr || !ar) return;

        const recordEvent = action === "undo" ? undo() : redo();

        if (!recordEvent || recordEvent.length === 0) return;

        const nodes: Array<Konva.Node> = [];

        for (const event of recordEvent) {
            if (event.type === "DELETE") {
                delShape(event.shapeId);
            } else {
                setShape(event.shapeId, JSON.stringify(event.shapeData));
            }
            renderShape({ contentLayer, sessionLayer, event, nodes });

            const room = roomRef.current;
            if (socket.connected && room) {
                socket.emit("create:event", { room, event });
            }
        }

        if (recordEvent[0].type === "DELETE") {
            setTransformer(tr, ar, [], setSelectedNode);
        } else {
            setTransformer(tr, ar, nodes, setSelectedNode);
        }
    }, []);

    const resetRecord = useCallback(() => {
        recordRef.current = [];
        indexRef.current = -1;
    }, []);

    return {
        handleBuildRecord,
        applyRecordAction,
        resetRecord,
    };
}
