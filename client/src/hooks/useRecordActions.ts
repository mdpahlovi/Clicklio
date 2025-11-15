import { useCallback, useRef } from "react";
import type { Connector } from "@/constants/konva";
import type { BuildRecord, ShapeEvent, Tool } from "@/types";
import type Konva from "konva";
import { Table } from "@/constants/konva";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { renderShape } from "@/utils/canvas";
import { syncDbShape } from "@/utils/shapesDB";
import { socket } from "@/utils/socket";
import { getOverlayNode, getReverseType, setTransformer } from "@/utils/utils";

export type RecordEntry = {
    event: Array<ShapeEvent>;
    inverseEvent: Array<ShapeEvent>;
    timestamp: number;
};

type RecordActionsProps = {
    roomRef: React.RefObject<string | null>;
    stageRef: React.RefObject<Konva.Stage | null>;
    connectorRef: React.RefObject<Connector | null>;
    selectedToolRef: React.RefObject<Tool>;
};

export function useRecordActions({ roomRef, stageRef, connectorRef, selectedToolRef }: RecordActionsProps) {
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
                    shapeData: shape.toObject(),
                    ...(prop.type === "CREATE" && shape instanceof Table ? { childData: shape.toChildren() } : {}),
                });
                inverseEvent.push({
                    type: getReverseType(prop.type),
                    shapeId: shape.id(),
                    shapeData: shape.toObject(),
                    ...(getReverseType(prop.type) === "CREATE" && shape instanceof Table ? { childData: shape.toChildren() } : {}),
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
        const stage = stageRef.current;
        const connector = connectorRef.current;
        if (!stage || !connector) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        const recordEvent = action === "undo" ? undo() : redo();

        if (!recordEvent || recordEvent.length === 0) return;

        const nodes: Array<Konva.Shape> = [];

        for (const event of recordEvent) {
            syncDbShape({ event });
            renderShape({ stage, connector, event, nodes });

            const room = roomRef.current;
            if (socket.connected && room) {
                socket.emit("create:event", { room, event });
            }
        }

        if (recordEvent[0].type === "DELETE") {
            setTransformer(tr, ar, [], setSelectedNode);
        } else if (selectedToolRef.current === "select") {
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
